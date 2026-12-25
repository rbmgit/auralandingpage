import {readFileSync} from 'node:fs'
import {createSnapshot,snapshotColumns,snapshotKey} from '../db/catalog-data.ts'
const {CLOUDFLARE_ACCOUNT_ID:account,CLOUDFLARE_API_TOKEN:token}=process.env
if(!account||!token||!process.argv.includes('--remote'))throw Error('Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN (D1 Edit), then explicitly pass --remote.')
const config=JSON.parse(readFileSync('wrangler.jsonc','utf8'))
const db=config.d1_databases.find(d=>d.binding==='DB').database_id
async function query(sql,params=[]){
 const r=await fetch('https://api.cloudflare.com/client/v4/accounts/'+account+'/d1/database/'+db+'/query',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({sql,params})})
 const data=await r.json()
 if(!r.ok||!data.success||!data.result?.[0]?.success)throw Error('D1 query failed: '+(data.errors?.[0]?.message||r.status))
 return data.result[0]
}
const rev=Number((await query('SELECT coalesce(max(id),0) rev FROM log')).results[0].rev)
const settings=(await query("SELECT key,value FROM settings WHERE key IN ('init','categories','store')")).results
const rows=(await query("SELECT "+snapshotColumns+" FROM products WHERE status='published' AND stock>0")).results
const snapshot=createSnapshot(Object.fromEntries(settings.map(r=>[r.key,JSON.parse(r.value)])),rows,String(rev),new Date().toISOString())
const value=JSON.stringify(snapshot)
if(Buffer.byteLength(value)>1800000)throw Error('Snapshot exceeds safe row size.')
const result=await query("INSERT INTO settings(key,value) SELECT ?,? WHERE (SELECT coalesce(max(id),0) FROM log)=? ON CONFLICT(key) DO UPDATE SET value=excluded.value",[snapshotKey,value,rev])
if(!result.meta.changes)throw Error('Concurrent edit; rerun later.')
console.log('Published',snapshot.products.length,'products, revision',rev,'; edge refresh within 5 minutes.')
