import {EditorialService} from './editorial.service';
import {EditorialAccessService} from './access.service';
import {randomUUID} from 'node:crypto';
function serviceFor(db:any){return new EditorialService(db,new EditorialAccessService(db));}
function database(){
 const rows=new Map<string,any>();
 const db:any={
  $transaction:async(fn:any)=>fn(db),
  $queryRaw:async(parts:TemplateStringsArray,...v:any[])=>{
   const sql=parts.join('?');
   if(sql.includes('FROM "EditorialAccess"'))return [{status:'INCLUDED'}];
   if(sql.includes('FROM "Tenant"'))return [{id:v[0]}];
   const matches=[...rows.values()].filter(r=>r.tenant===v[0]);
   if(sql.includes('count(*)'))return [{count:BigInt(matches.filter(r=>r.kind===v[1]).length)}];
   return matches.filter(r=>sql.includes('AND id=')?r.id===v[1]:r.kind===v[1]).map(r=>({...r}));
  },
  $executeRaw:async(parts:TemplateStringsArray,...v:any[])=>{
   const sql=parts.join('?');
   if(sql.startsWith('INSERT')){rows.set(v[0]+v[1],{tenant:v[0],id:v[1],kind:v[2],data:JSON.parse(v[3]),revision:v[4]});return 1;}
   if(sql.startsWith('UPDATE')){const r=rows.get(v[2]+v[3]);r.data=JSON.parse(v[0]);r.revision=v[1];return 1;}
   const r=rows.get(v[0]+v[1]);if(!r||r.kind!==v[2]||r.revision!==v[3])return 0;rows.delete(v[0]+v[1]);return 1;
  }
 };return db;
}
const sample=()=>{const root=randomUUID();return{id:randomUUID(),root,title:'Tema',revision:0,nodes:[{id:root,title:'Centro',notes:'Notas',color:'blue',x:1000,y:700}],edges:[],strokes:[]};};
describe('Editorial workspace',()=>{
 it('isolates tenants and protects revisions and deletion',async()=>{const service=serviceFor(database()),map=sample();const first:any=await service.save('tenant-one','map',map);expect((await service.list('tenant-two','map')).maps).toEqual([]);await expect(service.save('tenant-one','map',map)).rejects.toMatchObject({status:409});expect(first.revision).toBe(1);await expect(service.remove('tenant-two','map',{id:map.id,revision:1})).rejects.toMatchObject({status:409});expect((await service.list('tenant-one','map')).maps).toHaveLength(1);await service.remove('tenant-one','map',{id:map.id,revision:1});expect((await service.list('tenant-one','map')).maps).toEqual([]);});
 it('rejects dangling links and keeps authored drafts on repeated preparation',async()=>{const service=serviceFor(database()),map=sample();await expect(service.save('one','map',{...map,edges:[{id:randomUUID(),from:map.root,to:randomUUID(),label:''}]})).rejects.toMatchObject({status:400});const input={id:randomUUID(),kind:'social',title:'Tema',body:'Notas',author:'Equipo'};const prepared:any=await service.save('one','draft',input,true);const saved:any=await service.save('one','draft',{...prepared,body:'Revisión del cliente'});expect((await service.save('one','draft',input,true) as any).body).toBe('Revisión del cliente');expect(saved.revision).toBe(2);expect((await service.list('two','draft')).drafts).toEqual([]);});
});
