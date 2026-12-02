import { EditorialAccessService } from './access.service';
import { EditorialService } from './editorial.service';
const manager = { tenantId: 'o7', userId: 'owner', email: 'owner@example.test' };
function fixture() {
  const grants = new Map<string, any>([['included', { status: 'INCLUDED' }], ['paid', { status: 'PAID', paymentReference: 'invoice-42' }]]);
  let documentsRead = false;
  const db: any = {
    user: { findFirst: jest.fn(async ({where}: any) => ({role: where.id === 'member' ? 'MEMBER' : 'OWNER'})) },
    subscription: { findFirst: jest.fn(async ({where}: any) => where.tenantId === 'o7' && where.customerTenantId !== 'other-client' ? { id: 'subscription' } : null) },
    $transaction: async (fn: any) => fn(db),
    $queryRaw: jest.fn(async (parts: TemplateStringsArray, ...v: any[]) => {
      const sql = parts.join('?');
      if (sql.includes('FROM "EditorialAccess"')) return grants.has(v[0]) ? [grants.get(v[0])] : [];
      if (sql.includes('FROM "Tenant"')) return [{id: v[0]}];
      documentsRead = true;
      return [];
    }),
    $executeRaw: jest.fn(async (_parts: any, tenant: string, status: string, paymentReference: string) => { grants.set(tenant, {status, paymentReference}); return 1; }),
  };
  const access = new EditorialAccessService(db);
  return { db, access, service: new EditorialService(db, access), documentsRead: () => documentsRead };
}
describe('Paid mind map access', () => {
  it('allows only explicitly included or paid tenants', async () => {
    const { access } = fixture();
    await expect(access.assertAccess('included')).resolves.toBeUndefined();
    await expect(access.assertAccess('paid')).resolves.toBeUndefined();
    await expect(access.assertAccess('locked')).rejects.toMatchObject({ status: 403 });
  });
  it('blocks map and draft reads, writes, preparation and deletion before accessing documents', async () => {
    const f = fixture(), id = 'b7c3f0b0-b7c3-40b0-87c3-f0b0b7c3f0b0';
    const draft = {id, revision: 0, kind: 'article', title: 'Idea', body: 'Notes', author: 'Team'};
    const map = {id, revision: 0, title: 'Ideas', root: id, nodes: [{id, title: 'Root', notes: '', color: 'blue', x: 1000, y: 700}], edges: [], strokes: []};
    for (const kind of ['map','draft'] as const) {
      await expect(f.service.list('locked', kind)).rejects.toMatchObject({ status: 403 });
      await expect(f.service.save('locked', kind, kind === 'map' ? map : draft)).rejects.toMatchObject({ status: 403 });
      await expect(f.service.remove('locked', kind, {id, revision: 1})).rejects.toMatchObject({ status: 403 });
    }
    await expect(f.service.save('locked', 'draft', draft, true)).rejects.toMatchObject({ status: 403 });
    expect(f.documentsRead()).toBe(false);
    expect(f.db.$executeRaw).not.toHaveBeenCalled();
  });
  it('requires an owner workspace administrator and an owned client', async () => {
    const { access, db } = fixture();
    const payment = {status: 'PAID', paymentReference: 'Invoice 42'};
    await expect(access.update('locked', payment, {...manager, userId: 'member'})).rejects.toMatchObject({status: 403});
    await expect(access.update('locked', payment, {...manager, tenantId: 'customer'})).rejects.toMatchObject({status: 403});
    await expect(access.update('other-client', payment, manager)).rejects.toMatchObject({status: 404});
    expect(db.$executeRaw).not.toHaveBeenCalled();
  });
  it('requires a payment reference, supports revocation and preserves included grants', async () => {
    const { access } = fixture();
    await expect(access.update('locked', {status:'PAID'}, manager)).rejects.toMatchObject({status:400});
    await expect(access.update('locked', {status:'INCLUDED'}, manager)).rejects.toMatchObject({status:400});
    await access.update('locked', {status:'PAID',paymentReference:'Invoice 42'}, manager);
    await expect(access.assertAccess('locked')).resolves.toBeUndefined();
    await access.update('locked', {status:'REVOKED'}, manager);
    await expect(access.assertAccess('locked')).rejects.toMatchObject({status:403});
    await expect(access.update('included', {status:'REVOKED'}, manager)).rejects.toMatchObject({status:400});
  });
  it('does not expose payment references in a customer offer', async () => {
    const { access } = fixture();
    expect(await access.offer({...manager, tenantId:'paid'})).toEqual({enabled:true,status:'PAID',billingMode:'quote',contactEmail:'osteineur@o7digital.com',canManage:false});
    expect(await access.offer({...manager, tenantId:'new-client'})).toMatchObject({enabled:false,status:'LOCKED'});
  });
});
