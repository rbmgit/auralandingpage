import type {Category,Settings,Product,Params,Result} from '../app/model'
import {cfg,defaults} from './catalog-config.ts'
import {keys,normalize} from './classify.ts'
export const snapshotKey='public_catalog_v3_1'
export type SnapshotRow=Product & {sku:string;featured:number}
export type Snapshot={version:string;publishedAt:string;cfg:Settings;cats:Category[];products:SnapshotRow[]}
export const snapshotColumns='slug,name,unit,price,cat,sub,size,brand,material,images,description,spec,sku,featured'
export function createSnapshot(settings:Record<string,unknown>,rows:SnapshotRow[],version:string,publishedAt:string):Snapshot{
 if(!settings.init)throw Error('Database belum diinisialisasi')
 const all:Category[]=structuredClone((settings.categories as Category[]|undefined)||defaults)
 const byId=new Map(all.map(c=>[c.id,c]))
 const products=rows.filter(p=>{const c=byId.get(p.cat);return c?.visible&&!c.hidden.includes(p.sub)}).map(p=>({
  slug:p.slug,name:p.name,unit:p.unit,price:p.price,cat:p.cat,sub:p.sub,size:p.size,brand:p.brand,material:p.material,images:p.images,description:p.description,spec:p.spec,sku:p.sku,featured:p.featured
 }))
 for(const c of all){c.counts={};for(const p of products)if(p.cat===c.id)c.counts[p.sub]=(c.counts[p.sub]||0)+1;c.count=Object.values(c.counts).reduce((a,b)=>a+b,0);c.subs=[...new Set([...c.subs,...Object.keys(c.counts)])].filter(s=>c.counts[s]>0);c.hidden=[]}
 return {version,publishedAt,cfg:{...cfg,...(settings.store as Partial<Settings>|undefined)},cats:all.filter(c=>c.visible&&c.count).sort((a,b)=>a.priority-b.priority),products}
}
export function publicProduct(p:SnapshotRow):Product{return {slug:p.slug,name:p.name,unit:p.unit,price:p.price,cat:p.cat,sub:p.sub,size:p.size,brand:p.brand,material:p.material,images:p.images,description:p.description,spec:p.spec}}
const aliases:Record<string,string[]>={cup:['gelas','cup'],gelas:['cup','gelas'],tutup:['lid','tutup'],lid:['tutup','lid'],kresek:['kresek','kantongplastik','hdpe'],thinwall:['thinwall','thinwal'],dus:['dus','box','kotak'],kotak:['dus','box','kotak'],plastik:['plastik','pp','pe','opp','pet','hdpe'],agar:['agar','ager'],frosted:['frosted','buram'],injeksi:['injection','inject','injeksi'],injection:['injection','inject','injeksi'],aluminium:['aluminium','alumunium','alumuinum']}
export function searchTerms(q:string){return q.slice(0,120).toLowerCase().replace(/thin\s*wall/g,'thinwall').replace(/(\d)\s+(oz|ml|cm|kg|gr|mm)\b/g,'$1$2').split(/\s+/).map(normalize).filter(t=>t&&!['warna','ukuran'].includes(t)).slice(0,8)}
const indexes=new WeakMap<Snapshot,Map<string,string>>()
function index(s:Snapshot){let m=indexes.get(s);if(!m){m=new Map(s.products.map(p=>[p.slug,[p.name,p.sku,p.brand,p.size,p.material,p.sub,s.cats.find(c=>c.id===p.cat)?.name||'',p.description,p.spec,p.sub==='Gelas & cup'?'gelas plastik cup minuman':'',p.cat==='plastik-kemasan'?'plastik kemasan':''].map(normalize).join(' ')]));indexes.set(s,m)}return m}
export function findProduct(s:Snapshot,slug:string){const p=s.products.find(p=>p.slug===slug);return p?publicProduct(p):null}
const orders=new WeakMap<Snapshot,Map<string,SnapshotRow[]>>()
function ordered(s:Snapshot,sort:string|undefined){
 const key=['murah','mahal','az','za'].includes(sort||'')?sort!:'default'
 let map=orders.get(s);if(!map){map=new Map();orders.set(s,map)}
 let rows=map.get(key)
 if(!rows){
  const cmp=(a:SnapshotRow,b:SnapshotRow)=>a.name.localeCompare(b.name,'id')||a.slug.localeCompare(b.slug)
  rows=[...s.products].sort((a,b)=>{
   if(key==='murah'||key==='mahal')return (Number(a.price===null)-Number(b.price===null))||((a.price||0)-(b.price||0))*(key==='murah'?1:-1)||cmp(a,b)
   if(key==='az'||key==='za')return cmp(a,b)*(key==='az'?1:-1)
   return b.featured-a.featured||cmp(a,b)
  });map.set(key,rows)
 }
 return rows
}
export function listSnapshot(s:Snapshot,p:Params,mode='list'):Result{
 let rows=ordered(s,p.sort)
 if(mode==='home')rows=rows.filter(r=>r.featured===1)
 if(mode==='related')rows=rows.filter(r=>r.slug!==p.exclude)
 if(mode==='bag'){const slugs=new Set((p.slugs||'').split(',').slice(0,100));rows=rows.filter(r=>slugs.has(r.slug))}
 if(p.usaha&&/^[0-5]$/.test(p.usaha)){const groups=[[0],[1,5],[4],[2,3,1],[6,2],[7,5]][+p.usaha];rows=rows.filter(r=>groups.some(i=>keys[i]===r.cat))}
 for(const k of ['cat','sub','brand','size','material'] as const)if(p[k])rows=rows.filter(r=>r[k]===p[k])
 for(const k of ['min','max'])if(p[k]&&Number.isFinite(+p[k]))rows=rows.filter(r=>r.price!==null&&(k==='min'?r.price>=+p[k]:r.price<=+p[k]))
 if(p.q){const terms=searchTerms(p.q),m=index(s);rows=rows.filter(r=>terms.every(t=>(aliases[t]||[t]).some(a=>m.get(r.slug)!.includes(a))))}
 const total=rows.length,facets:Record<string,string[]>={}
 if(mode==='list')for(const k of ['brand','material','size'] as const)facets[k]=[...new Set(rows.map(r=>r[k]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'id',{numeric:true}))
 const sorted=rows
 const limit=mode==='bag'?100:mode==='home'?8:mode==='related'?5:24
 const offset=Math.max(0,Math.min(1000000,parseInt(p.offset)||0))
 const items=sorted.slice(offset,offset+limit).map(publicProduct)
 return {items,total:mode==='list'?total:items.length,facets}
}
