import {env} from 'cloudflare:workers'
import {normalize,classify,display} from './classify'
import type {Category,Settings} from '../app/model'
export const db=()=>env.DB!
export {cfg} from './catalog-config'
import {cfg,defaults} from './catalog-config'
export const columns='id slug source name sku stock price unit cat sub brand size material search review featured status images description spec manual origin'.split(' ')
export const publicCols='slug,name,unit,price,cat,sub,size,brand,material,images,description,spec'
export function searchText(p:any){return [p.source,p.name,p.sku,p.brand,p.size,p.material,p.sub].map(normalize).join(' ')}
export function makeRow([id,source,stock,unit,sku,price]:any[],initial=false){
 const p:any={id,slug:source.toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,65)+'-'+crypto.randomUUID().slice(0,10),source,name:display(source),stock,unit,sku:sku||'',price:price>0?price:null,...classify(source),status:'published',images:'',description:'',spec:'',manual:0,origin:'pos',featured:initial&&['PRD-000635','PRD-003470','PRD-002586','PRD-005284','PRD-004968'].includes(id)?1:0}
 p.search=searchText(p);return p
}
export function operations(rows:any[],mode:'init'|'pos'|'edit'){
 const update=columns.filter(k=>!['id','slug','origin'].includes(k)&&(mode==='edit'||!['featured','status','images','description','spec','manual'].includes(k)))
 const sql='INSERT INTO products ('+columns.join(',')+') SELECT '+columns.map((_,i)=>"json_extract(value,'$["+i+"]')").join(',')+' FROM json_each(?) WHERE 1 ON CONFLICT(id) DO '+(mode==='init'?'NOTHING':'UPDATE SET '+update.map(k=>k+'='+(mode==='pos'&&!['stock','unit','price','source','search'].includes(k)?'CASE WHEN products.manual=1 THEN products.'+k+' ELSE excluded.'+k+' END':'excluded.'+k)).join(','))
 const chunks=[]
 for(let j=0;j<rows.length;j+=100)chunks.push(db().prepare(sql).bind(JSON.stringify(rows.slice(j,j+100).map(r=>columns.map(k=>r[k])))))
 return chunks
}
export function log(actor:string,action:string,detail:string){return db().prepare('INSERT INTO log(actor,time,action,detail) VALUES(?,?,?,?)').bind(actor,new Date().toISOString(),action,detail)}
export function put(key:string,obj:any){return db().prepare('INSERT OR REPLACE INTO settings(key,value) VALUES (?,?)').bind(key,JSON.stringify(obj))}
export async function getState(){
 const rows=(await db().prepare("SELECT key,value FROM settings WHERE key IN ('init','categories','store')").all<{key:string,value:string}>()).results
 const saved=Object.fromEntries(rows.map(r=>[r.key,JSON.parse(r.value)]))
 if(!saved.init)throw new Error('D1 belum diinisialisasi. Impor backup atau jalankan seed sesuai DEPLOYMENT.md.')
 const all:Category[]=saved.categories||structuredClone(defaults)
 const stats=(await db().prepare("SELECT cat,sub,sum(case when stock>0 and status='published' then 1 else 0 end) n FROM products GROUP BY cat,sub ORDER BY sub").all<{cat:string;sub:string;n:number}>()).results
 for(const c of all){
 const groups=stats.filter(x=>x.cat===c.id)
 c.subs=[...new Set([...c.subs,...groups.map(x=>x.sub)])]
 c.counts=Object.fromEntries(groups.filter(x=>!c.hidden.includes(x.sub)&&x.n>0).map(x=>[x.sub,x.n]))
 c.count=Object.values(c.counts).reduce((a,b)=>a+b,0)
 }
 all.sort((a,b)=>a.priority-b.priority)
 const cats=all.filter(c=>c.visible&&c.count).map(c=>({...c,subs:c.subs.filter(s=>c.counts[s]),hidden:[]}))
 return {cfg:(saved.store||cfg) as Settings,cats,all}
}
