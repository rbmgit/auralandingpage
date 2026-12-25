import {cache} from 'react'
import {notFound} from 'next/navigation'
import {getState,product,listing} from '@/db/core'
import Store from '../Store'
import {siteBase,indexPublic} from '@/db/site'
import {businesses,type Params} from '../model'
export const dynamic='force-dynamic'
const state=cache(getState),getProduct=cache(product)
type Props={params:Promise<{path?:string[]}>,searchParams:Promise<Params>}
async function context(props:Props){
 const path=(await props.params).path||[],{cats,cfg}=await state()
 const params=Object.fromEntries(Object.entries(await props.searchParams).map(([k,v])=>[k,String(v).slice(0,300)]))
 const cat=cats.find(c=>c.id===params.cat)
 const item=path[0]==='produk'?await getProduct(cats,path[1]||''):null
 const base=siteBase()
 const canonical=base+'/'+path.map(encodeURIComponent).join('/')+(cat&&path[0]==='katalog'?'?cat='+encodeURIComponent(cat.id):'')
 return {cats,cfg,cat,params,path,item,canonical,base}
}
export async function generateMetadata(props:Props){
 const {cfg,cat,params,path,item,canonical,base}=await context(props)
 const title=path.length?(item?.name||cat?.name||businesses[+params.usaha]||({tentang:'Tentang Kami','daftar-belanja':'Daftar Belanja',kategori:'Semua Kategori'} as Params)[path[0]]||'Katalog Produk')+' | AURA PLASTIK Slawi':cfg.title
 const description=item?.description||(item?item.name+' / '+item.unit+' di AURA PLASTIK Slawi. ':cat?cat.name+' di Slawi. ':'')+cfg.seo
 return {title,description,alternates:base?{canonical}:undefined,robots:!indexPublic()||path[0]==='daftar-belanja'||Object.keys(params).some(k=>k!=='cat')||Boolean(params.cat&&!cat)?{index:false,follow:true}:undefined,openGraph:{title,description,url:canonical,images:[base+(item?.images.split(',')[0]||cat?.image||cfg.hero)]}}
}
export default async function Page(props:Props){
 const {cfg,cats,params,path,item,canonical,base}=await context(props)
 if(path.length&&(!['katalog','produk','kategori','tentang','daftar-belanja'].includes(path[0])||path.length!==(path[0]==='produk'?2:1)||path[0]==='produk'&&!item))notFound()
 const results=await listing(cats,item?{cat:item.cat,exclude:item.slug}:path[0]==='katalog'?params:{},item?'related':path[0]==='katalog'?'list':'home')
 const structured=item?{'@type':'Product',name:item.name,category:cats.find(c=>c.id===item.cat)?.name,url:canonical,image:item.images?item.images.split(',').map(i=>base+i):undefined,offers:item.price?{'@type':'Offer',price:item.price,priceCurrency:'IDR',availability:'https://schema.org/InStock',url:canonical}:undefined}:{'@type':'Store',name:'Toko AURA PLASTIK',url:base,telephone:cfg.phone,address:{'@type':'PostalAddress',streetAddress:cfg.address,addressCountry:'ID'},hasMap:cfg.maps,logo:base+'/logo.webp',openingHours:['Mo-Sa '+cfg.weekday,'Su '+cfg.sunday]}
 return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify({'@context':'https://schema.org',...structured}).replace(/</g,'\\u003c')}}/><Store {...{cfg,cats,path,params,results,item}}/></>
}
