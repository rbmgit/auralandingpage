'use client'
import {useEffect,useState,useRef,useCallback} from 'react'
import {MapPin,Clock3,ChevronDown,Search,ShoppingBag,Menu,X,Grid2X2,Store as Shop,Phone,ChevronLeft,ChevronRight,PackageOpen} from 'lucide-react'
import {businesses,money,query,type Category,type PageData,type Product,type Params,type Settings} from './model'
import {useCart,message,identity,BagTitle,Quantity,Badge,Terms,Basket,Bar,Undo} from './shopping'
import {CatalogTools,Sheet,MenuPanel} from './Panels'
import './shopping.css'
import {guides,categoryCopy,guidePath} from './seo'
const link=(c:Category,s?:string)=>'/katalog'+query({cat:c.id,sub:s||''})
const rupiah=(p:Product)=><><b>{money(p.price)}</b> <span>/ {p.unit}</span></>
const urlWA=(cfg:Settings,text='')=>'https://wa.me/'+cfg.phone.replace(/\D/g,'').replace(/^0/,'62')+(text?'?text='+encodeURIComponent(text):'')
const gross='Halo AURA PLASTIK, saya ingin menanyakan harga dan ketentuan pembelian grosir.'
function WA(){return <svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.8 17.1a9.7 9.7 0 1 1 3.5 3.4L2 22z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/><path d="M7 7c.4-.55 1.5-.72 1.91-.23l1.35 2.84c.22.6-.77 1.34-1.06 1.76.56 1.28 2.27 2.85 3.72 3.32l1.25-1.5c.25-.23.55-.2.96-.02l2.42 1.19c.69.48-.04 2.12-.46 2.52-1.6 1.48-4.33.41-6.34-.94C7.18 13.45 5.23 9.3 7 7Z" fill="currentColor"/></svg>}
function Status({cfg}:{cfg:Settings}){
 const [t,set]=useState('')
 useEffect(()=>{function tick(){const now=new Date(Date.now()+7*3600000),time=now.toISOString().slice(11,16),[a,b]=(now.getUTCDay()?cfg.weekday:cfg.sunday).split('-')
 set(time>=a&&time<b?'Buka hingga '+b.replace(':','.')+' WIB':'Tutup • Buka '+(time<a?'pukul '+a.replace(':','.'):'besok '+(now.getUTCDay()===6?cfg.sunday:cfg.weekday).slice(0,5).replace(':','.'))+' WIB')}
 tick();const id=setInterval(tick,30000);return()=>clearInterval(id)},[cfg])
 return <span className="flex"><Clock3 size={16}/>{t||'Jam toko • WIB'}</span>
}
function Categories({cats}:{cats:Category[]}){return <div className="categories">{cats.map(c=><a className="tile" href={link(c)} key={c.id}><div><img src={c.image} alt="" loading="lazy"/></div><strong>{c.name}</strong></a>)}</div>}
function Finder({q}:{q:string}){
 const [val,set]=useState(q||''),[show,open]=useState(false),[found,save]=useState<Product[]>([])
 useEffect(()=>{const a=new AbortController();save([])
 if(val.trim()&&show){const id=setTimeout(()=>fetch('/api/shop'+query({q:val}),{signal:a.signal}).then(r=>r.json()).then((d:any)=>save(d.items.slice(0,4))).catch(()=>{}),230);return()=>{clearTimeout(id);a.abort()}}},[val,show])
 return <form className="finder" action="/katalog" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))open(false)}}><button aria-label="Cari"><Search size={20}/></button><input name="q" aria-label="Cari produk" value={val} placeholder="Cari produk..." autoComplete="off" onFocus={()=>open(true)} onChange={e=>set(e.target.value)} onKeyDown={e=>{if(e.key==='Escape')open(false)}}/>{show&&val.trim()&&<div className="suggest">{found.map(p=><a key={p.slug} href={'/produk/'+p.slug}>{p.name}<small>{money(p.price)}</small></a>)}<button>Lihat hasil pencarian</button></div>}</form>
}
function Contact({cfg}:{cfg:Settings}){return <section className="loc wrap" id="toko"><div><Shop size={30}/><h2>Kunjungi Toko AURA PLASTIK</h2><p>{cfg.address}</p></div><div><h3>Jam operasional</h3><p>Senin–Sabtu &nbsp; {cfg.weekday.replaceAll(':','.').replace('-','–')} WIB<br/>Minggu &nbsp; {cfg.sunday.replaceAll(':','.').replace('-','–')} WIB</p><Status cfg={cfg}/></div><div><a className="btn blue" href={cfg.maps} target="_blank" rel="noreferrer"><MapPin size={19}/>Buka Google Maps</a><a className="flex" href={urlWA(cfg)}><WA/>{cfg.phone}</a></div></section>}
export default function Store({cfg,cats,params:p,path,results,item,stale,brand,brandLinks=[]}:PageData){
 const page=path[0]||'',cat=cats.find(c=>c.id===p.cat),business=businesses[Number(p.usaha)]
 const [panel,toggle]=useState(''),[note,notify]=useState(''),[more,extend]=useState(results.items),[busy,wait]=useState(false),[photo,view]=useState(0)
 const listPage=page==='daftar-belanja'
 const cart=useCart(panel==='bag'||listPage)
 const bag=cart.bag
 const mega=useRef<HTMLDivElement>(null)
 const close=useCallback(()=>toggle(''),[])
 function openBag(){if(listPage){close();window.scrollTo(0,0)}else toggle('bag')}
 useEffect(()=>{
 const esc=(e:KeyboardEvent)=>{if(e.key==='Escape')toggle(v=>v==='mega'?'':v)}
 const outside=(e:PointerEvent)=>{if(!mega.current?.contains(e.target as Node))toggle(old=>old==='mega'?'':old)}
 document.addEventListener('keydown',esc);document.addEventListener('pointerdown',outside)
 return()=>{document.removeEventListener('keydown',esc);document.removeEventListener('pointerdown',outside)}},[])
 useEffect(()=>{if(!note)return;const id=setTimeout(()=>notify(''),3000);return()=>clearTimeout(id)},[note])
 const wa=(text='',label='WhatsApp',cls='btn blue')=><a className={cls} href={urlWA(cfg,text)} target="_blank" rel="noreferrer"><WA/>{label}</a>
 const nav=<><a className={!page?'current':''} href="/">Beranda</a><a className={page==='katalog'?'current':''} href="/katalog">Katalog</a><button aria-expanded={panel==='mega'} onClick={()=>toggle(panel==='mega'?'':'mega')}>Kategori <ChevronDown size={16}/></button><a href="/#grosir" onClick={close}>Grosir & Retail</a><a className={page==='tentang'?'current':''} href="/tentang">Tentang Kami</a></>
 const parts=cfg.headline.split('\n')
 const cards=(items:Product[])=>{const pictures=items.filter(r=>r.images),rows=items.filter(r=>!r.images)
 const row=(r:Product)=>{
   const selected=!!cart.qty(r)
   const removed=cart.removed&&identity(cart.removed.item)===identity(r)
   return <div key={identity(r)} className="productWrap">
     <article className={(r.images?'pCard':'row')+(selected?' inBag':'')}>
       <a href={'/produk/'+r.slug}>{r.images&&<img src={r.images.split(',')[0]} loading="lazy" alt={r.name}/>}
         <div><small>{r.sub} <i/> {stale?'Konfirmasi stok':'Tersedia'}</small><h3>{r.name}</h3><Terms p={r}/></div>
         {(!selected||r.images)&&<div className="price">{rupiah(r)}</div>}
       </a>
       {selected&&!r.images&&<div className="price">{rupiah(r)}</div>}
       <Quantity p={r} cart={cart}/>
     </article>
     {removed&&!panel&&<Undo cart={cart}/>}
   </div>
 }
 return <>{pictures.length>0&&<div className="photoGrid">{pictures.map(row)}</div>}<div className="rows">{rows.map(row)}</div></>}
 const crumb=(title:string)=><div className="crumb flex"><a href="/">Beranda</a><ChevronRight size={14}/>{title}</div>
 const images=item?.images.split(',').filter(Boolean)||[]
 const title=brand?'Produk '+brand.name:cat?.name||business||'Katalog Produk'
 const offset=Math.max(0,parseInt(p.offset)||0)
 const isCatalog=page==='katalog'||page==='merek'
 const listParams=brand?{brand:brand.name}:p
 const pagination=(n:number)=>(brand?'/merek/'+brand.slug:'/katalog')+query({...p,offset:n?String(n):''})
 const guide=page==='panduan'?guides.find(g=>g.slug===path[1]):undefined
 const moreLink=(text:string,url:string)=><a className="textLink" href={url}>{text}</a>
 return <>
 <div className="strip"><div className="wrap between"><a className="flex" href="/#toko"><MapPin size={15}/>{cfg.banner}</a><a href="/#toko"><Status cfg={cfg}/></a></div></div>
 <header ref={mega}><div className="wrap header">
 <button className="hamb" aria-label="Buka menu" onClick={()=>toggle('mobile')}><Menu/></button>
 <a className="logo" href="/"><img src="/logo.webp" alt="AURA PLASTIK"/></a>
 <nav>{nav}</nav><Finder q={p.q}/>
 <button className="bagBtn" aria-label={'Daftar Belanja, '+bag.length+' produk'} onClick={openBag}><ShoppingBag size={23}/><span>Daftar Belanja</span><Badge n={bag.length}/></button>
 {wa()}
 </div>{panel==='mega'&&<div className="mega"><div className="wrap"><div className="between"><h3>Belanja per kategori</h3>{moreLink('Semua Kategori','/kategori')}</div><div className="menuGrid">{cats.map(c=><div key={c.id}><a className="flex" href={link(c)}><img src={c.image} alt=""/><strong>{c.name}</strong></a>{c.subs.slice(0,3).map(s=><a key={s} href={link(c,s)}>{s}</a>)}</div>)}</div></div></div>}
 </header>
 <main>{stale&&<div className="wrap catalogNotice" role="status">Katalog terakhir tersimpan. Konfirmasi kembali stok dan harga melalui WhatsApp sebelum memesan.</div>}{!page&&<>
 <section className="hero"><div className="campaign"><picture>{cfg.hero==='/hero.webp'&&<source media="(max-width: 700px)" srcSet="/hero-sm.webp"/>}<img src={cfg.hero} alt="Kemasan kraft, kopi dingin, paper cup dan wadah buah" fetchPriority="high"/></picture><svg className="rays" viewBox="0 0 70 66" fill="none" aria-hidden="true"><path d="M12 36Q10 21 7 10M28 39L43 12M39 53L63 44" stroke="currentColor" strokeWidth="7" strokeLinecap="round"/></svg></div>
 <div className="wrap"><div className="heroText"><h1>{parts[0]}{parts.length>1&&<span>{parts.slice(1).join(' ')}<svg viewBox="0 0 170 16" preserveAspectRatio="none" aria-hidden="true"><path d="M2 12Q70 -6 165 6Q171 7 165 10Q95 6 4 16Q-1 16 2 12" fill="#ff7100"/></svg></span>}</h1>
 <p><span className="copyWide">Temukan kemasan makanan, minuman, plastik, dan perlengkapan usaha untuk pembelian grosir maupun retail.</span><span className="copyShort">Kemasan makanan, minuman, dan perlengkapan usaha untuk grosir maupun retail.</span></p>
 <div className="actions"><a className="btn orange" href="/katalog">Jelajahi Produk</a>{wa(gross,'Tanya Harga Grosir','btn outline')}</div></div></div></section>
 <section className="wrap discovery"><div className="between sectionHead"><h2>Temukan Kemasan yang Anda Butuhkan</h2><a href="/kategori" className="flex textLink"><Grid2X2 size={18}/>Semua Kategori</a></div><Categories cats={cats.filter(c=>c.home).slice(0,6)}/></section>
 <section className="wrap section"><div className="sectionHead between"><h2>Belanja Sesuai Usaha</h2><div className="flex scrollers">{[-1,1].map(n=><button key={n} aria-label={n<0?'Sebelumnya':'Berikutnya'} onClick={()=>{const el=document.getElementById('biz')!;el.scrollBy({left:n*(el.children[0].clientWidth+18),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})}}>{n<0?<ChevronLeft/>:<ChevronRight/>}</button>)}</div></div>
 <div className="biz" id="biz">{businesses.map((b,i)=><a href={'/katalog?usaha='+i} key={b}><img src={'/b'+i+'.webp'} alt="" loading="lazy"/><span>{b}</span></a>)}</div></section>
 {more.length>0&&<section className="wrap section selected"><div className="between sectionHead"><h2>Produk Pilihan</h2>{moreLink('Lihat Katalog','/katalog')}</div>{cards(more)}</section>}
 <section id="grosir" className="wrap section"><div className="wholesale"><div><h2>Belanja Lebih Banyak, Lebih Praktis.</h2><p>Pilih kebutuhan kemasan untuk usaha Anda, susun daftar belanja, dan hubungi kami untuk informasi harga pembelian grosir.</p>{wa(gross,'Minta Penawaran Grosir','btn orange')}</div><img src="/c11.webp" alt="Pilihan kemasan dalam jumlah besar" loading="lazy"/></div></section>
 </>}
 {page==='tentang'&&<section className="wrap">{crumb('Tentang Kami')}<div className="about"><div><h1>Tentang AURA PLASTIK</h1><p>Kami adalah toko plastik dan kemasan di Slawi, Kabupaten Tegal. Di sini Anda bisa memilih perlengkapan untuk dapur di rumah, pesanan katering, kedai kopi, hingga stok toko.</p><p>Belanja eceran atau grosir? Pilih produk dan satuan yang sesuai di katalog, lalu kirim daftar belanja ke tim kami lewat WhatsApp.</p><a className="btn blue" href="/katalog">Jelajahi Produk</a></div><img src="/b0.webp" alt="Paper cup untuk usaha minuman"/></div></section>}
 {page==='kategori'&&<section className="wrap inner">{crumb('Kategori')}<h1>Semua Kategori</h1><div className="allCats">{cats.map(c=><div key={c.id}><a href={link(c)}><img src={c.image} alt=""/><div><h3>{c.name}</h3><small>{c.count} produk</small></div></a><details><summary>Subkategori</summary>{c.subs.map(s=><a className="between" key={s} href={link(c,s)}>{s}<small>{c.counts[s]}</small></a>)}</details></div>)}</div></section>}
 {isCatalog&&<section className="wrap inner catalog">{crumb('Katalog')}
 <div className="cover"><div><h1>{p.q?'Hasil untuk “'+p.q+'”':title}</h1><p>{results.total.toLocaleString('id-ID')} produk ditemukan{p.q&&cat?' • '+cat.name:''}{p.sub?' • '+p.sub:''}</p></div><img src={cat?.image||(business?'/b'+p.usaha+'.webp':'/b4.webp')} alt=""/></div>
 {!brand&&<CatalogTools {...{p,cats,cat,results,panel,toggle,close}}/>}
 {cat&&!p.q&&!p.sub&&categoryCopy[cat.id]&&<p className="catalogIntro">{categoryCopy[cat.id]}</p>}{brand&&<p className="catalogIntro">Produk merek {brand.name} yang tercantum dalam katalog AURA PLASTIK Slawi. Hubungi toko untuk konfirmasi ketersediaan dan jumlah pembelian.</p>}
 {cards(more)}{!more.length&&<div className="empty"><PackageOpen/><h3>Belum ada produk yang cocok</h3><p>Coba nama lain atau hapus filter.</p>{moreLink('Lihat semua produk','/katalog')}</div>}
 {offset+more.length<results.total&&<button className="btn outline load" disabled={busy} onClick={async()=>{wait(true);try{const d:any=await (await fetch('/api/shop'+query({...listParams,offset:String(offset+more.length)}))).json();extend([...more,...d.items])}catch{notify('Gagal memuat produk. Coba lagi.')}finally{wait(false)}}}>{busy?'Memuat…':'Muat lebih banyak'}</button>}
 <div className="catalogPagination">{offset>0&&<a className="textLink" href={pagination(Math.max(0,offset-24))}>Halaman sebelumnya</a>}{offset+24<results.total&&<a className="textLink" href={pagination(offset+24)}>Halaman berikutnya</a>}</div></section>}
 {item&&<section className="wrap inner">{crumb('Detail Produk')}<div className={'detail '+(images.length?'withImage':'')}>{!!images.length&&<div className="gallery"><img src={images[photo]} alt={item.name}/><div className="flex">{images.map((src,i)=><button key={src} onClick={()=>view(i)}><img src={src} alt={'Foto '+(i+1)}/></button>)}</div></div>}
 <div><a className="textLink" href={'/katalog?cat='+item.cat}>{cats.find(c=>c.id===item.cat)?.name} / {item.sub}</a><h1>{item.name}</h1><div className="price">{rupiah(item)}</div><p><i/> {stale?'Konfirmasi stok':'Tersedia dalam katalog'} · Konfirmasi stok sebelum memesan.</p>
 {item.description&&<p>{item.description}</p>}{!item.description&&<p>{item.name} dalam satuan {item.unit}. Hubungi AURA PLASTIK Slawi untuk memastikan pilihan dan jumlah pembelian.</p>}{item.brand&&brandLinks.find(b=>b.name===item.brand)&&<p><a className="textLink" href={'/merek/'+brandLinks.find(b=>b.name===item.brand)!.slug}>Lihat produk merek {item.brand}</a></p>}{[['Ukuran',item.size],['Merek',item.brand],['Bahan',item.material],['Spesifikasi',item.spec]].map(([k,v])=>v?<p key={k}><strong>{k}</strong>　{v}</p>:null)}</div>
 <div className="purchase">
   <Terms p={item}/>
   {cart.qty(item)>0&&<div className="between"><strong>Dalam daftar</strong><Quantity cart={cart} p={item}/></div>}
   {cart.qty(item)>0?<button className="btn blue goBag" onClick={openBag}><ShoppingBag size={19}/>Lihat Daftar Belanja</button>:<Quantity p={item} cart={cart} full/>}
   {cart.removed&&identity(cart.removed.item)===identity(item)&&!panel&&<Undo cart={cart}/>}
   {wa(message([{...item,qty:cart.qty(item)||1}]),'Tanya via WhatsApp','btn outline')}
 </div></div>
 {more.length>0&&<><h2>Produk Terkait</h2>{cards(more)}</>}</section>}
 {page==='grosir'&&<section className="wrap inner seoGuide">{crumb('Grosir & Retail')}<h1>Grosir Kemasan di Slawi, Tegal, Jawa Tengah</h1><p>AURA PLASTIK adalah toko plastik dan kemasan grosir serta retail di Slawi, Kabupaten Tegal. Untuk usaha minuman, restoran, katering, bakery, toko retail dan UMKM, susun kebutuhan cup, lid, wadah makanan dan kemasan dari katalog kami.</p><h2>Mencari supplier atau distributor cup di Jawa Tengah?</h2><p>Toko kami berlokasi di Slawi. Jika Anda berasal dari Kota Tegal, Brebes, Pemalang, Pekalongan atau wilayah lain di Jawa Tengah, tanyakan opsi pengambilan atau pengiriman serta ketersediaan sebelum memesan. Tidak ada klaim cabang di kota lain.</p><h2>Cara meminta penawaran grosir</h2><p>Siapkan nama atau foto produk, ukuran, warna, merek bila diperlukan, jumlah dan lokasi tujuan. Kami akan mengonfirmasi pilihan dan ketentuan pembelian melalui WhatsApp.</p>{wa(gross,'Tanya pembelian grosir')}<h2>Jelajahi kategori</h2><Categories cats={cats}/></section>}
 {page==='panduan'&&<section className="wrap inner seoGuide">{crumb('Panduan Kemasan')}{guide?<><h1>{guide.title}</h1><p>{guide.intro}</p>{guide.sections.map(s=><div key={s.title}><h2>{s.title}</h2><p>{s.text}</p></div>)}{guide.refs&&<><h2>Referensi spesifikasi untuk inquiry</h2><p>Daftar ini adalah referensi jenis dan varian yang dapat Anda tanyakan. Bukan daftar stok, bukan jaminan merek tersedia, dan bukan penawaran resmi produsen.</p><div className="guideRefs">{guide.refs.map(g=><div key={g.label}><h3>{g.label}</h3><ul>{g.items.map(n=><li key={n}>{n}</li>)}</ul></div>)}</div></>}<div className="actions"><a className="btn blue" href={guide.cat?'/katalog?cat='+guide.cat:'/katalog'}>Lihat katalog produk</a>{wa('Halo AURA PLASTIK, saya ingin menanyakan '+guide.title+'.','Tanya ketersediaan','btn outline')}</div><p><a className="textLink" href="/panduan">Semua panduan kemasan</a></p></>:<><h1>Panduan Memilih Kemasan</h1><p>Referensi sebelum memilih jenis, ukuran, bahan dan tutup kemasan untuk kebutuhan bisnis.</p></>}<div className="guideLinks">{guides.filter(g=>g.slug!==guide?.slug).map(g=><a key={g.slug} href={guidePath(g.slug)}>{g.title}<ChevronRight size={18}/></a>)}</div></section>}
 {(!page||page==='tentang'||page==='grosir')&&<Contact cfg={cfg}/>}
 {(!page||page==='kategori')&&<section className="wrap section seoGuide"><h2>Panduan untuk kebutuhan kemasan usaha</h2><div className="guideLinks">{guides.map(g=><a href={guidePath(g.slug)} key={g.slug}>{g.title}<ChevronRight size={18}/></a>)}</div><p><a className="textLink" href="/grosir">Informasi pembelian grosir di Tegal & Jawa Tengah</a></p>{page==='kategori'&&brandLinks.length>0&&<><h2>Belanja menurut merek</h2><div className="guideLinks">{brandLinks.map(b=><a key={b.slug} href={'/merek/'+b.slug}>{b.name} ({b.count})</a>)}</div></>}</section>}
 {listPage&&<section className="listPage wrap"><h1>Daftar Belanja</h1><small>{bag.length} jenis produk</small><Basket cart={cart} wa={wa}/></section>}
 {!panel&&!listPage&&(cart.notice||note)&&<div role="status" className="cartNote wrap">{cart.notice||note}</div>}
 {(isCatalog||item)&&!panel&&<Bar cart={cart} open={openBag}/>}
 </main>
 <footer><div className="wrap"><div><a href="/"><img src="/logo.webp" alt="AURA PLASTIK"/></a><p>Pusat kemasan dan perlengkapan usaha di Slawi, Kabupaten Tegal.</p></div><div><h3>Belanja</h3><a href="/katalog">Katalog Produk</a><a href="/kategori">Semua Kategori</a><button onClick={openBag}>Daftar Belanja</button></div><div><h3>AURA PLASTIK</h3><a href="/tentang">Tentang Kami</a><a href="/#grosir">Grosir & Retail</a><a href="/grosir">Informasi grosir</a><a href="/panduan">Panduan kemasan</a><a href="/#toko">Lokasi & Jam Buka</a></div><div><h3>Butuh bantuan?</h3>{wa('','Hubungi Kami','flex')}<a href={'tel:'+cfg.phone} className="flex"><Phone size={17}/>{cfg.phone}</a></div></div><div className="wrap fine">© 2026 AURA PLASTIK <span>Gambar kampanye dan kategori merupakan ilustrasi.</span></div></footer>
 {panel==='mobile'&&<MenuPanel {...{cats,page,openBag,close}} n={bag.length} cat={p.cat||item?.cat} sub={p.sub||item?.sub}><Status cfg={cfg}/>{wa('','Hubungi via WhatsApp')}</MenuPanel>}
 {panel==='bag'&&<Sheet title="Daftar Belanja" close={close} kind="basketPanel" heading={<BagTitle n={bag.length}/>}>
   <Basket cart={cart} wa={wa} close={close}/>
 </Sheet>}
 </>
}
