import {base,db,getState,scope} from '@/db/core'
export async function GET(){
 const {cats}=await getState(),{sql,args}=scope(cats)
 const rows=await db().prepare('select slug from products where '+sql).bind(...args).all<{slug:string}>()
 const links=['/','/katalog','/kategori','/tentang',...cats.map(c=>'/katalog?cat='+c.id),...rows.results.map(p=>'/produk/'+p.slug)]
 return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+links.map(l=>'<url><loc>'+base+l+'</loc></url>').join('')+'</urlset>',{headers:{'Content-Type':'application/xml'}})
}
