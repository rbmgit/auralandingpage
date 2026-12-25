import {db,getState,log,makeRow,operations,searchText} from './core'
import {Invalid,reconcile} from './excel'
export async function importFiles(form:FormData,actor:string){
 const file=async(k:string)=>{
 const f=form.get(k)
 if(!f||typeof f==='string'||!f.name.toLowerCase().endsWith('.xlsx')||f.size>5242880)throw new Invalid('Lampirkan kedua file .xlsx asli. Maksimal 5 MB per file.')
 return new Uint8Array(await f.arrayBuffer())
 }
 const full=form.get('mode')==='full',apply=form.get('apply')
 const s=await file('stock'),p=await file('prices')
 const rev=await db().prepare('SELECT max(id) AS rev FROM log').first('rev')
 const input=await new Blob([s,p,String(full),String(rev)]).arrayBuffer()
 const digest=await crypto.subtle.digest('SHA-256',input)
 const hash=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')
 if(apply&&hash!==apply)throw new Invalid('Data telah berubah. Jalankan pratinjau kembali.')
 let book:ReturnType<typeof reconcile>
 try{book=reconcile(s,p)}catch(e){if(e instanceof Invalid)throw e;throw new Invalid('Arsip Excel tidak terbaca. Ekspor ulang dari AuraPOS.')}
 const {data,errors,warnings,stats}=book
 if(full&&stats.extras)errors.push('Snapshot harus memuat pasangan ID stok dan harga yang sama.')
 const old=new Map((await db().prepare('SELECT id,source,name,stock,price,unit,sku,manual,sub,brand,size,material,origin,review FROM products').all<any>()).results.map(r=>[r.id,r]))
 const changes:any[]=[],review:string[]=[],samples:any[]=[]
 let added=0,updated=0,same=0,skipped=0
 for(const row of data){
 const [id,,qty]=row,prev=old.get(id);old.delete(id)
 if(prev?.origin==='manual'){errors.push('Konflik ID manual '+id);continue}
 if(!prev&&qty<=0){skipped++;continue}
 const v=makeRow(row)
 if(prev?.manual){v.search=searchText({...prev,source:v.source});v.review=prev.review}
 if(v.review||!v.price&&v.stock>0)review.push(id+' • '+v.source+' • '+(v.review?'kategori':'harga'))
 if(prev&&prev.stock===qty&&prev.price===v.price&&prev.unit===v.unit&&prev.source===v.source&&(prev.manual||prev.sku===v.sku)){same++;continue}
 prev?updated++:added++
 changes.push(v)
 if(samples.length<50)samples.push({id,name:v.source,unit:v.unit,stock:qty,price:v.price,before:prev?[prev.stock,prev.price,prev.unit]:null})
 }
 const missing=full?[...old.values()].filter(v=>v.origin==='pos'&&v.stock>0).map(v=>v.id):[]
 const info={...stats,added,updated,same,skipped,missing:missing.length}
 const summary=(full?'Snapshot penuh':'Inkremental')+' • '+added+' baru • '+updated+' diperbarui • '+same+' tetap • '+missing.length+' tidak ada di snapshot • '+stats.ask+' tanya harga'
 if(apply){
 if(errors.length)throw new Invalid('Perbaiki kesalahan sebelum mengimpor.')
 if(changes.length>7000)throw new Invalid('Maksimal 7.000 perubahan sekaligus. Pecah menjadi beberapa impor inkremental.')
 const ops=operations(changes,'pos')
 if(missing.length)ops.push(db().prepare("UPDATE products SET stock=0 WHERE origin='pos' AND id IN (SELECT value FROM json_each(?))").bind(JSON.stringify(missing)))
 await db().batch([...ops,log(actor,'Impor Excel',summary)])
 }
 return {hash,summary,info,errors:errors.slice(0,80),warnings:warnings.slice(0,50),samples,review,missing:missing.slice(0,50),applied:!!apply}
}
