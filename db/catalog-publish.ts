import {db} from './core'
import {createSnapshot,snapshotColumns,snapshotKey,type SnapshotRow} from './catalog-data'
import {invalidatePublicCatalog} from './public-catalog'
export async function publishCatalog(){
 // Read a consistent D1 batch. CAS on log revision prevents an older publisher overwriting newer data.
 const [settings,products,revision]=await db().batch([
  db().prepare("SELECT key,value FROM settings WHERE key IN ('init','categories','store')"),
  db().prepare("SELECT "+snapshotColumns+" FROM products WHERE status='published' AND stock>0"),
  db().prepare("SELECT coalesce(max(id),0) rev FROM log")
 ])
 const rev=Number((revision.results[0] as {rev:number}).rev)
 const data=createSnapshot(Object.fromEntries((settings.results as {key:string;value:string}[]).map(r=>[r.key,JSON.parse(r.value)])),products.results as SnapshotRow[],String(rev),new Date().toISOString())
 const value=JSON.stringify(data)
 if(new TextEncoder().encode(value).length>1_800_000)throw Error('Snapshot exceeds safe D1 row size')
 const result=await db().prepare("INSERT INTO settings(key,value) SELECT ?,? WHERE (SELECT coalesce(max(id),0) FROM log)=? ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(snapshotKey,value,rev).run()
 if(!result.meta.changes)throw Error('Revision changed during publish')
 await invalidatePublicCatalog()
 console.info('catalog published',JSON.stringify({version:data.version,products:data.products.length,rows_read:settings.meta.rows_read+products.meta.rows_read+revision.meta.rows_read+result.meta.rows_read}))
 return {version:data.version,count:data.products.length}
}
export async function refreshIfChanged(){
 const [result]=await db().batch([db().prepare("SELECT (SELECT coalesce(max(id),0) FROM log) rev,(SELECT json_extract(value,'$.version') FROM settings WHERE key=?) published").bind(snapshotKey)])
 const row=result.results[0] as {rev:number;published:string|null}
 if(String(row.rev)!==row.published)await publishCatalog()
}
