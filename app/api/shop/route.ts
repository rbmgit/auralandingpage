import {publicCatalog} from '@/db/public-catalog'
import {listSnapshot} from '@/db/catalog-data'
export async function GET(req:Request){
 const p=Object.fromEntries(new URL(req.url).searchParams)
 const {snapshot,stale}=await publicCatalog()
 return Response.json({...listSnapshot(snapshot,p,p.slugs?'bag':'list'),stale},{headers:{'Cache-Control':'no-store','X-Aura-Catalog':stale?'fallback':'published'}})
}
