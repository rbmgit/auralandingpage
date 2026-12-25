import {siteBase,indexPublic} from '@/db/site'
export const dynamic='force-dynamic'
export function GET(){
 const base=siteBase()
 const body=indexPublic()?'User-agent: *\nDisallow: /admin\nDisallow: /api/\nSitemap: '+base+'/sitemap.xml\n':'User-agent: *\nAllow: /\n'
 return new Response(body,{headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'}})
}
