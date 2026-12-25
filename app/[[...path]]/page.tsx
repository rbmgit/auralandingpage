import {cache} from 'react'
import {notFound} from 'next/navigation'
import {publicCatalog} from '@/db/public-catalog'
import {findProduct,listSnapshot} from '@/db/catalog-data'
import Store from '../Store'
import {siteBase,indexPublic} from '@/db/site'
import {type Params,query} from '../model'
import {brands,guides,categoryCopy,productDescription} from '../seo'
export const dynamic='force-dynamic'
const state=cache(publicCatalog)
type Props={params:Promise<{path?:string[]}>,searchParams:Promise<Params>}
async function context(props:Props){
 const path=(await props.params).path||[],page=path[0]||''
 if(path.length&&(!['katalog','produk','kategori','tentang','daftar-belanja','panduan','grosir','merek'].includes(page)||path.length!==(page==='produk'||page==='merek'?2:page==='panduan'&&path[1]?2:1)))notFound()
 const guide=page==='panduan'&&path[1]?guides.find(g=>g.slug===path[1]):undefined
 if(page==='panduan'&&path[1]&&!guide)notFound()
 const {snapshot,stale}=await state(),{cats,cfg}=snapshot
 const params=Object.fromEntries(Object.entries(await props.searchParams).map(([k,v])=>[k,String(v).slice(0,300)]))
 const cat=cats.find(c=>c.id===params.cat)
 const item=page==='produk'?findProduct(snapshot,path[1]||''):null
 const brand=page==='merek'?brands(snapshot.products).find(b=>b.slug===path[1]):undefined
 if(page==='produk'&&!item||page==='merek'&&!brand)notFound()
 const base=siteBase()
 const offset=Number(params.offset||0)
 const total=brand?.count||cat?.count||snapshot.products.length
 const offsetValid=Number.isInteger(offset)&&offset>=0&&offset%24===0&&offset<total
 const indexableParams=page==='katalog'?['cat','offset']:page==='merek'?['offset']:[]
 const validQuery=Object.keys(params).every(k=>indexableParams.includes(k))&&(!params.cat||!!cat)&&(!params.offset||offsetValid&&offset>0)
 const canonical=base+'/'+path.map(encodeURIComponent).join('/')+query({...(page==='katalog'&&cat?{cat:cat.id}:{}),...(offsetValid&&offset>0&&['katalog','merek'].includes(page)?{offset:String(offset)}:{})})
 return {cats,cfg,cat,params,path,page,item,canonical,base,snapshot,stale,guide,brand,validQuery,offset}
}
function metadata(c:Awaited<ReturnType<typeof context>>){
 const {cfg,cat,page,item,guide,brand,offset}=c
 const label=item?.name||guide?.title||(brand?'Produk '+brand.name+' di Slawi, Tegal':cat&&page==='katalog'?cat.name+' Grosir & Retail di Tegal':({katalog:'Katalog Produk Kemasan',kategori:'Kategori Kemasan',tentang:'Tentang Toko AURA PLASTIK',grosir:'Grosir & Supplier Kemasan Slawi, Tegal, Jawa Tengah',panduan:'Panduan Memilih Kemasan','daftar-belanja':'Daftar Belanja'} as Params)[page])
 const title=page?(label||'Katalog')+(offset>0&&Number.isFinite(offset)?' – Halaman '+(Math.floor(offset/24)+1):'')+' | AURA PLASTIK':(cfg.title==='AURA PLASTIK • Toko Plastik Slawi, Kabupaten Tegal'?'AURA PLASTIK | Toko Plastik & Grosir Kemasan Slawi, Tegal, Jawa Tengah':cfg.title)
 const description=item?productDescription(item,c.cats.find(v=>v.id===item.cat)):guide?guide.intro:brand?'Lihat produk merek '+brand.name+' yang tercantum di katalog AURA PLASTIK Slawi, Kabupaten Tegal. Konfirmasi kebutuhan grosir atau eceran.':cat&&page==='katalog'?(categoryCopy[cat.id]||cat.name)+' Belanja di AURA PLASTIK Slawi, Tegal.':page==='grosir'?'Grosir dan retail cup plastik, kemasan makanan dan perlengkapan usaha di Slawi, Kabupaten Tegal, Jawa Tengah. Tanyakan jumlah dan pilihan kemasan untuk usaha Anda.':cfg.seo
 return {title,description}
}
export async function generateMetadata(props:Props){
 const c=await context(props),{base,canonical,item,cat,cfg,page,validQuery}=c
 const m=metadata(c)
 const image=item?.images.split(',').filter(Boolean)[0]||cat?.image||cfg.hero
 return {...m,alternates:base?{canonical}:undefined,robots:!indexPublic()||page==='daftar-belanja'||!validQuery?{index:false,follow:true}:undefined,openGraph:{...m,url:canonical,siteName:'AURA PLASTIK',locale:'id_ID',type:'website',images:base&&image?[new URL(image,base).href]:undefined}}
}
export default async function Page(props:Props){
 const c=await context(props),{cfg,cats,params,path,page,item,canonical,base,snapshot,stale,brand}=c
 const results=listSnapshot(snapshot,item?{cat:item.cat,exclude:item.slug}:page==='katalog'?params:brand?{brand:brand.name,offset:params.offset}:{},item?'related':page==='katalog'||brand?'list':'home')
 if(['katalog','merek'].includes(page)&&params.offset&&c.validQuery&&Number(params.offset)>=results.total)notFound()
 const store={'@type':'Store','@id':base+'/#store',name:'AURA PLASTIK',url:base,telephone:cfg.phone,address:{'@type':'PostalAddress',streetAddress:cfg.address,addressCountry:'ID'},hasMap:cfg.maps,logo:base+'/logo.webp',openingHours:['Mo-Sa '+cfg.weekday,'Su '+cfg.sunday]}
 const graph:Record<string,unknown>[]=[]
 if(base){
  graph.push(store)
  if(!page)graph.push({'@type':'WebSite','@id':base+'/#website',name:'AURA PLASTIK',url:base,inLanguage:'id-ID',publisher:{'@id':base+'/#store'}})
  if(item){const images=item.images.split(',').filter(Boolean).map(i=>new URL(i,base).href);graph.push({'@type':'Product',name:item.name,description:productDescription(item,cats.find(v=>v.id===item.cat)),category:cats.find(v=>v.id===item.cat)?.name,brand:item.brand?{'@type':'Brand',name:item.brand}:undefined,material:item.material||undefined,size:item.size||undefined,url:canonical,image:images.length?images:undefined,offers:!stale&&item.price&&item.price>0?{'@type':'Offer',price:item.price,priceCurrency:'IDR',availability:'https://schema.org/InStock',url:canonical,seller:{'@id':base+'/#store'}}:undefined})}
  if(page){const crumbs=[{name:'Beranda',item:base+'/'},...(item?[{name:cats.find(v=>v.id===item.cat)?.name||'Katalog',item:base+'/katalog?cat='+encodeURIComponent(item.cat)}]:[]),{name:item?.name||c.guide?.title||brand?.name||c.cat?.name||metadata(c).title.split(' | ')[0],item:canonical}];graph.push({'@type':'BreadcrumbList',itemListElement:crumbs.map((v,i)=>({'@type':'ListItem',position:i+1,...v}))})}
 }
 return <>{graph.length>0&&<script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify({'@context':'https://schema.org','@graph':graph}).replace(/</g,'\\u003c')}}/>}<Store {...{cfg,cats,path,params,results,item,stale,brand,brandLinks:brands(snapshot.products)}}/></>
}
