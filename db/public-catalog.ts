import {env} from 'cloudflare:workers'
import bootstrap from './catalog-bootstrap.json'
import {snapshotKey,type Snapshot} from './catalog-data'
import {siteBase} from './site'
import {createCatalogReader,type Cached} from './catalog-reader'
const key=()=>new Request((siteBase()||'https://aura-cache.invalid')+'/_private_catalog_cache_v31')
const edge=()=> (caches as unknown as {default?:Cache}).default
const reader=createCatalogReader({
 fallback:bootstrap as unknown as Snapshot,
 async read(){
  const r=await env.DB.prepare('SELECT value FROM settings WHERE key=?').bind(snapshotKey).all<{value:string}>()
  console.info('catalog refresh',JSON.stringify({rows_read:r.meta.rows_read,queries:1}))
  return r.results[0]?JSON.parse(r.results[0].value) as Snapshot:undefined
 },
 async edgeGet(){const r=await edge()?.match(key());return r?await r.json() as Cached:undefined},
 async edgePut(result){await edge()?.put(key(),new Response(JSON.stringify(result),{headers:{'Cache-Control':'public, max-age=604800','Content-Type':'application/json'}}))},
 async edgeDelete(){await edge()?.delete(key())},
 onError(){console.warn('catalog refresh failed; serving last-known snapshot')}
})
export const publicCatalog=reader.get
export const invalidatePublicCatalog=reader.invalidate
