import {db,getState,scope} from '@/db/core'
import {siteBase,indexPublic} from '@/db/site'
export const dynamic='force-dynamic'
const xml=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]!))
export async function GET(){
 const base=siteBase()
 if(!indexPublic())return new Response('Sitemap belum diaktifkan.',{status:503,headers:{'Cache-Control':'no-store'}})
 const {cats}=await getState(),{sql,args}=scope(cats)
 const rows=await db().prepare('select slug from products where '+sql+' order by slug').bind(...args).all<{slug:string}>()
 const links=['/','/katalog','/kategori','/tentang',...cats.map(c=>'/katalog?cat='+encodeURIComponent(c.id)),...rows.results.map(p=>'/produk/'+encodeURIComponent(p.slug))]
 return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+links.map(l=>'<url><loc>'+xml(base+l)+'</loc></url>').join('')+'</urlset>',{headers:{'Content-Type':'application/xml; charset=utf-8','Cache-Control':'no-store'}})
}
