import fs from 'node:fs'
const c=JSON.parse(fs.readFileSync(new URL('../wrangler.jsonc',import.meta.url),'utf8'))
const db=c.d1_databases?.find(d=>d.binding==='DB')
const errors=[]
if(!db||!(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(db.database_id))||db.database_id==='00000000-0000-4000-8000-000000000000')errors.push('Set the real D1 database_id')
const v=c.vars||{}
if(!['true','false'].includes(v.INDEX_PUBLIC))errors.push('INDEX_PUBLIC must be true or false as a string')
if(v.SITE_URL||v.INDEX_PUBLIC==='true'){
 try{const u=new URL(v.SITE_URL);if(u.protocol!=='https:'||u.origin!==v.SITE_URL||u.username||u.password)throw Error()}catch{errors.push('Set SITE_URL to the final https origin without trailing slash')}
}
if([v.ACCESS_TEAM_DOMAIN,v.ACCESS_AUD,v.ADMIN_EMAIL].some(Boolean)){
 if(!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(v.ACCESS_TEAM_DOMAIN||''))errors.push('Set ACCESS_TEAM_DOMAIN')
 if(!/^[a-f0-9]{64}$/i.test(v.ACCESS_AUD||''))errors.push('Set application ACCESS_AUD')
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.ADMIN_EMAIL||''))errors.push('Set ADMIN_EMAIL')
}else console.log('Admin locked until Cloudflare Access credentials are configured.')
const bucket=c.r2_buckets?.find(b=>b.binding==='BUCKET')
if(!bucket)console.log('R2 not configured: image uploads disabled, public catalog works normally.')
else if(!bucket.bucket_name)errors.push('Set optional R2 bucket name or remove binding.')
if(errors.length){console.error(errors.join('\n'));process.exit(1)}
console.log('Configuration check passed. Runtime, backups and indexability still require verification.')
