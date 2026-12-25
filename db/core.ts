import {env} from 'cloudflare:workers'
import {keys,titles,normalize,classify,display} from './classify'
import seed from './seed.json'
import type {Category,Settings,Params,Result,Product} from '../app/model'
export const db=()=>env.DB!
export const base='https://aura-plastik-slawi-studio.quick-dell-4917.chatgpt.site'
export const cfg:Settings={headline:'Kemasan Tepat.\nBisnis Lebih Hebat.',hero:'/hero.webp',banner:'Grosir & Retail • Slawi, Kabupaten Tegal',phone:'0823-2736-4075',address:'Jl. Kartini Gg. I No. RT 01 08, Slawi Kulon, Kecamatan Slawi, Kabupaten Tegal, Jawa Tengah 52419, Indonesia.',weekday:'08:00-17:00',sunday:'08:00-12:00',maps:'https://www.google.com/maps/search/?api=1&query=Toko+Aura+Plastik+Slawi',title:'AURA PLASTIK • Toko Plastik Slawi, Kabupaten Tegal',seo:'Belanja grosir dan retail di toko kemasan Tegal. Temukan cup plastik, thinwall, kemasan makanan dan perlengkapan usaha di AURA PLASTIK Slawi.'}
const defaults:Category[]=keys.map((id,i)=>({id,name:titles[i],image:'/c'+i+'.webp',visible:true,priority:i+1,home:i<6,subs:[],hidden:[],count:0,counts:{}}))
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
 if(!saved.init){
 const ops=operations(seed.map(r=>makeRow(r,true)),'init')
 await db().batch([...ops,db().prepare("INSERT INTO log(actor,time,action,detail) SELECT 'AuraPOS',?,'Impor awal','5.410 ID • 1.622 aktif • 3.690 nol • 98 negatif • 16 tanpa harga valid' WHERE NOT EXISTS (SELECT 1 FROM settings WHERE key='init')").bind(new Date().toISOString()),put('init',true)])
 }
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
export function scope(cats:Category[]){
 const pairs=cats.flatMap(c=>c.subs.map(s=>c.id+'|'+s))
 return {sql:"stock>0 AND status='published' AND cat||'|'||sub IN (SELECT value FROM json_each(?))",args:[JSON.stringify(pairs)] as any[]}
}
export async function product(cats:Category[],slug:string){const {sql,args}=scope(cats);return db().prepare('SELECT '+publicCols+' FROM products WHERE '+sql+' AND slug=?').bind(...args,slug).first<Product>()}
export async function listing(cats:Category[],p:Params,mode='list'):Promise<Result>{
 const {sql,args}=scope(cats),where=[sql]
 if(mode==='home')where.push('featured=1')
 if(mode==='related'){where.push('slug<>?');args.push(p.exclude)}
 if(mode==='bag'){where.push('slug IN (SELECT value FROM json_each(?))');args.push(JSON.stringify(p.slugs.split(',').slice(0,100)))}
 if(p.usaha && /^[0-5]$/.test(p.usaha)){
 const groups=[[0],[1,5],[4],[2,3,1],[6,2],[7,5]][+p.usaha]
 where.push('cat in (select value from json_each(?))');args.push(JSON.stringify(groups.map(i=>keys[i])))
 }
 for(const key of ['cat','sub','brand','size','material'])if(p[key]){where.push(key+'=?');args.push(p[key])}
 for(const k of ['min','max'])if(p[k]&&Number.isFinite(+p[k])){where.push('price'+(k==='min'?'>=':'<=')+'?');args.push(+p[k])}
 if(p.q){
 const terms=p.q.slice(0,120).toLowerCase().replace(/thin\s*wall/g,'thinwall').replace(/(\d)\s+(oz|ml|cm|kg|gr|mm)/g,'$1$2').split(/\s+/).map(normalize).filter(Boolean).slice(0,8)
 for(const term of terms){
 where.push('(instr(search,?)>0 OR cat IN (select value from json_each(?)))')
 args.push(term,JSON.stringify(cats.filter(c=>normalize(c.name).includes(term)).map(c=>c.id)))
 }
 }
 const from=' FROM products WHERE '+where.join(' AND ')
 const order=({murah:'price is null,price',mahal:'price is null,price DESC',az:'name COLLATE NOCASE',za:'name COLLATE NOCASE DESC'} as Params)[p.sort]
 const limit=mode==='bag'?100:mode==='list'?24:mode==='home'?8:5
 const offset=Math.max(0,Math.min(1e6,parseInt(p.offset)||0))
 const stmt=db().prepare('SELECT '+publicCols+from+' ORDER BY '+(typeof order==='string'?order:'featured DESC')+',name,slug LIMIT ? OFFSET ?').bind(...args,limit,offset)
 if(mode!=='list'){const items=(await stmt.all<Product>()).results;return {items,total:items.length,facets:{}}}
 const fields=['brand','material','size']
 const [items,summary]=await db().batch([stmt,db().prepare('SELECT count(*) total,'+fields.map(k=>'json_group_array(distinct '+k+') '+k).join(',')+from).bind(...args)])
 const meta=summary.results[0] as any
 return {items:items.results as Product[],total:meta.total,facets:Object.fromEntries(fields.map(k=>[k,JSON.parse(meta[k]||'[]').filter(Boolean).sort((a:string,b:string)=>a.localeCompare(b,'id',{numeric:true}))]))}
}
