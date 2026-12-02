import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { RequestUser } from '../common/user.decorator';
import { z } from 'zod';

const activation = z.discriminatedUnion('status', [
  z.object({ status: z.literal('PAID'), paymentReference: z.string().trim().min(3).max(180) }).strict(),
  z.object({ status: z.literal('REVOKED') }).strict(),
]);
type Access = { status: 'INCLUDED' | 'PAID' | 'REVOKED'; paymentReference: string | null };
type Reader = Pick<PrismaService, '$queryRaw'>;

@Injectable()
export class EditorialAccessService {
  constructor(private readonly db: PrismaService) {}

  async access(tenantId: string, db: Reader = this.db) {
    const rows = await db.$queryRaw<Access[]>`SELECT status,"paymentReference" FROM "EditorialAccess" WHERE "tenantId"=${tenantId}`;
    return rows[0];
  }

  async assertAccess(tenantId: string, db: Reader = this.db) {
    const access = await this.access(tenantId, db);
    if (!access || !['INCLUDED', 'PAID'].includes(access.status)) {
      throw new ForbiddenException({ code: 'MINDMAP_PAYMENT_REQUIRED', message: 'El mapa mental es una opción de pago. Solicita su activación a O7 Digital.' });
    }
  }

  private async canManage(user: RequestUser) {
    const account = await this.db.user.findFirst({ where: { id: user.userId, tenantId: user.tenantId }, select: { role: true } });
    if (!account || !['OWNER', 'ADMIN'].includes(account.role)) return false;
    return Boolean(await this.db.subscription.findFirst({ where: { tenantId: user.tenantId }, select: { id: true } }));
  }

  async offer(user: RequestUser) {
    const [access, canManage] = await Promise.all([this.access(user.tenantId), this.canManage(user)]);
    return { enabled: access?.status === 'INCLUDED' || access?.status === 'PAID', status: access?.status || 'LOCKED', billingMode: 'quote', contactEmail: 'osteineur@o7digital.com', canManage };
  }

  async administration(user: RequestUser) {
    if (!await this.canManage(user)) throw new ForbiddenException('Subscription management required');
    return { clients: await this.db.$queryRaw<Array<{tenantId: string; name: string; status: string; paymentReference: string | null}>>`
      SELECT s."customerTenantId" AS "tenantId",s."customerName" AS name,
        COALESCE(a.status,'LOCKED') AS status,a."paymentReference"
      FROM "Subscription" s LEFT JOIN "EditorialAccess" a ON a."tenantId"=s."customerTenantId"
      WHERE s."tenantId"=${user.tenantId} ORDER BY s."customerName"` };
  }

  async update(tenantId: string, input: unknown, user: RequestUser) {
    if (!await this.canManage(user)) throw new ForbiddenException('Subscription management required');
    const value = activation.safeParse(input);
    if (!value.success) throw new BadRequestException('Indica la referencia del pago recibido antes de activar la opción.');
    const subscription = await this.db.subscription.findFirst({ where: { tenantId: user.tenantId, customerTenantId: tenantId }, select: { id: true } });
    if (!subscription) throw new NotFoundException('Client not found');
    await this.db.$transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM "Tenant" WHERE id=${tenantId} FOR UPDATE`;
      const previous = await this.access(tenantId, tx);
      if (previous?.status === 'INCLUDED') throw new BadRequestException('Esta opción ya está incluida para este espacio.');
      const reference = value.data.status === 'PAID' ? value.data.paymentReference : previous?.paymentReference || null;
      await tx.$executeRaw`INSERT INTO "EditorialAccess" ("tenantId",status,"paymentReference","updatedBy")
        VALUES (${tenantId},${value.data.status},${reference},${user.userId})
        ON CONFLICT ("tenantId") DO UPDATE SET status=EXCLUDED.status,"paymentReference"=EXCLUDED."paymentReference","updatedBy"=EXCLUDED."updatedBy","updatedAt"=CURRENT_TIMESTAMP`;
    });
    return { ok: true };
  }
}
