import {BadRequestException,ConflictException,Injectable,NotFoundException} from '@nestjs/common';
import {PrismaService} from '../prisma/prisma.service';
import {z} from 'zod';
import {mapSchema} from './schema';
import {EditorialAccessService} from './access.service';
const draftSchema=z.object({id:z.string().uuid(),revision:z.number().int().min(0).default(0),kind:z.enum(['article','social']),title:z.string().trim().min(1).max(150),body:z.string().trim().min(1).max(30000),author:z.string().trim().min(1).max(150)});
const deletion=z.object({id:z.string().uuid(),revision:z.number().int().positive()});
type Row={id:string;kind:string;revision:number;data:Record<string,unknown>};
@Injectable()
export class EditorialService {
 constructor(private readonly db:PrismaService,private readonly access:EditorialAccessService){}
 private validate(input:unknown,kind:'map'|'draft'){
  const result=(kind==='map'?mapSchema:draftSchema).safeParse(input);
  if(!result.success||Buffer.byteLength(JSON.stringify(result.data))>512000)throw new BadRequestException('Revisa las ideas, las conexiones y el tamaño del documento.');
  return result.data;
 }
 async list(tenant:string,kind:'map'|'draft'){
  await this.access.assertAccess(tenant);
  const rows=await this.db.$queryRaw<Row[]>`SELECT id,kind,revision,data FROM "EditorialDocument" WHERE "tenantId"=${tenant} AND kind=${kind} ORDER BY "updatedAt" DESC`;
  return {[kind==='map'?'maps':'drafts']:rows.map(row=>({...row.data,id:row.id,revision:row.revision}))};
 }
 async save(tenant:string,kind:'map'|'draft',input:unknown,prepare=false){
  const value=this.validate(input,kind);
  return this.db.$transaction(async tx=>{
   const owner=await tx.$queryRaw<{id:string}[]>`SELECT id FROM "Tenant" WHERE id=${tenant} FOR UPDATE`;
   if(!owner.length)throw new NotFoundException('Espacio no disponible.');
   await this.access.assertAccess(tenant,tx);
   const rows=await tx.$queryRaw<Row[]>`SELECT id,kind,revision,data FROM "EditorialDocument" WHERE "tenantId"=${tenant} AND id=${value.id}`;
   const old=rows[0];
   if(old&&old.kind!==kind)throw new ConflictException('El identificador ya está en uso.');
   if(prepare&&old)return {...old.data,id:old.id,revision:old.revision};
   if((old?.revision||0)!==value.revision)throw new ConflictException('El documento cambió en otra sesión. Conserva una copia o recarga antes de guardar.');
   if(!old){const total=await tx.$queryRaw<{count:bigint}[]>`SELECT count(*) FROM "EditorialDocument" WHERE "tenantId"=${tenant} AND kind=${kind}`;if(Number(total[0].count)>=(kind==='map'?50:200))throw new BadRequestException('Elimina documentos que ya no utilices antes de crear otros.');}
   const revision=value.revision+1,{revision:unused,...data}=value;
   const json=JSON.stringify(data);
   if(old)await tx.$executeRaw`UPDATE "EditorialDocument" SET data=${json}::jsonb,revision=${revision},"updatedAt"=CURRENT_TIMESTAMP WHERE "tenantId"=${tenant} AND id=${value.id}`;
   else await tx.$executeRaw`INSERT INTO "EditorialDocument" ("tenantId",id,kind,data,revision) VALUES (${tenant},${value.id},${kind},${json}::jsonb,${revision})`;
   return {...data,revision};
  });
 }
 async remove(tenant:string,kind:'map'|'draft',input:unknown){
  const parsed=deletion.safeParse(input);if(!parsed.success)throw new BadRequestException('Documento no válido.');
  const {id,revision}=parsed.data;
  return this.db.$transaction(async tx=>{
   await tx.$queryRaw`SELECT id FROM "Tenant" WHERE id=${tenant} FOR UPDATE`;
   await this.access.assertAccess(tenant,tx);
   const count=await tx.$executeRaw`DELETE FROM "EditorialDocument" WHERE "tenantId"=${tenant} AND id=${id} AND kind=${kind} AND revision=${revision}`;
   if(!count)throw new ConflictException('El documento cambió o ya no está disponible.');return {ok:true};
  });
 }
}
