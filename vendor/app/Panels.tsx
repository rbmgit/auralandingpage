import {useEffect,useState,useRef,type ReactNode} from 'react'
import {X,ArrowUpDown,SlidersHorizontal,Check,ChevronLeft,ChevronRight,ChevronDown,House,LayoutGrid,Layers,Boxes,Info,MapPin,ShoppingBag} from 'lucide-react'
import {query,money,type Category,type Params,type Result} from './model'
import {Badge} from './shopping'

export function Sheet({title,close,kind,heading,children}:{title:string;close:()=>void;kind:string;heading?:ReactNode;children:ReactNode}){
  const ref=useRef<HTMLDialogElement>(null)
  const [leaving,leave]=useState(false)
  useEffect(()=>{
    const dialog=ref.current!,prev=document.body.style.overflow
    dialog.showModal()
    document.body.style.overflow='hidden'
    return ()=>{dialog.close();document.body.style.overflow=prev}
  },[])
  useEffect(()=>{
    if(leaving){
      const id=setTimeout(close,matchMedia('(prefers-reduced-motion: reduce)').matches?0:160)
      return ()=>clearTimeout(id)
    }
  },[leaving,close])
  return <dialog className={'ux '+kind+(leaving?' leaving':'')} aria-label={title} ref={ref}
    onCancel={e=>{e.preventDefault();leave(true)}} onClick={e=>{if(e.target===e.currentTarget)leave(true)}}>
    <div className="sheet"><div className="sheetTop between">{heading||<h2>{title}</h2>}
      <button className="closeBtn" aria-label="Tutup" onClick={()=>leave(true)}><X size={21}/></button></div>{children}</div>
  </dialog>
}
const url=(p:Params)=>'/katalog'+query({...p,offset:''})
export function MenuPanel({page,cat,sub,cats,n,close,openBag,children}:{
  page:string;cat?:string;sub?:string;cats:Category[];n:number;close:()=>void;openBag:()=>void;children:ReactNode
}){
  const [show,expand]=useState(page==='kategori'||!!cat),[group,setGroup]=useState(cat||'')
  return <Sheet title="Menu toko" kind="navPanel" close={close} heading={<div className="menuLogo flex"><img src="/logo.webp" alt=""/><h2>AURA PLASTIK</h2></div>}>
   <div className="scroll navBody">
    <h3>Jelajahi Toko</h3>
    <a href="/" aria-current={!page?'page':undefined}><House/>Beranda</a>
    <a href="/katalog" aria-current={page==='katalog'&&!cat?'page':undefined}><LayoutGrid/>Katalog Produk</a>
    <button aria-expanded={show} className={cat||page==='kategori'?'activeNav':''} onClick={()=>expand(!show)}><Layers/>Kategori Produk<ChevronDown/></button>
    {show&&<div className="branches">
      <a href="/kategori">Semua kategori</a>
      {cats.map(c=><div key={c.id}>
        <button aria-expanded={group===c.id} className={cat===c.id?'activeNav':''} onClick={()=>setGroup(group===c.id?'':c.id)}>{c.name}<ChevronDown/></button>
        {group===c.id&&<div>
          <a href={url({cat:c.id})} aria-current={cat===c.id&&!sub?'page':undefined}>Semua {c.name}</a>
          {c.subs.map(s=><a key={s} aria-current={cat===c.id&&s===sub?'page':undefined} href={url({cat:c.id,sub:s})}>{s}</a>)}
        </div>}
      </div>)}
    </div>}
    <a href="/#grosir" onClick={close}><Boxes/>Grosir & Retail</a>
    <button onClick={openBag} aria-current={page==='daftar-belanja'?'page':undefined}><ShoppingBag/>Daftar Belanja<Badge n={n}/></button>
    <h3>Informasi Toko</h3>
    <a href="/tentang" aria-current={page==='tentang'?'page':undefined}><Info/>Tentang Kami</a>
    <a href="/#toko" onClick={close}><MapPin/>Lokasi & Jam Buka</a>
    <div className="navContact">{children}</div>
   </div>
  </Sheet>
}

const sorts=[['','Rekomendasi'],['az','Nama A–Z'],['za','Nama Z–A'],['murah','Harga terendah'],['mahal','Harga tertinggi']]
const attrs:Params={brand:'Merek',material:'Bahan',size:'Ukuran'}
const reset=(p:Params)=>({...p,brand:'',size:'',material:'',min:'',max:''})
const count=(p:Params)=>Object.keys(attrs).filter(k=>p[k]).length+Number(!!(p.min||p.max))
type Tools={cats:Category[];cat?:Category;p:Params;results:Result;panel:string;close:()=>void;toggle:(s:string)=>void}
function Chips({p,cats,cat}:Tools){
  const ref=useRef<HTMLDivElement>(null)
  const [edges,set]=useState('')
  const key='aura.chips.'+(cat?.id||'all')
  useEffect(()=>{
    const row=ref.current!
    function measure(){set((row.scrollLeft>1?' left':'')+(row.scrollLeft+row.clientWidth<row.scrollWidth-2?' right':''))}
    function save(){measure();try{sessionStorage.setItem(key,String(row.scrollLeft))}catch{}}
    try{row.scrollLeft=Number(sessionStorage.getItem(key))||0}catch{}
    const selected=row.querySelector<HTMLElement>('[aria-current=page]')
    if(selected){
      const el=selected.getBoundingClientRect(),box=row.getBoundingClientRect()
      if(el.left<box.left+25||el.right>box.right-25)row.scrollLeft+=el.left-box.left+(el.width-box.width)/2
    }
    measure();row.addEventListener('scroll',save,{passive:true});window.addEventListener('resize',measure)
    return ()=>{row.removeEventListener('scroll',save);window.removeEventListener('resize',measure)}
  },[key,p.sub])
  function move(n:number){
    const row=ref.current!
    row.scrollBy({left:n*row.clientWidth*.7,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
  }
  return <div className={'chipBox'+edges}>
    {edges.includes('left')&&<button aria-label="Geser kategori ke kiri" onClick={()=>move(-1)}><ChevronLeft size={18}/></button>}
    <div ref={ref} className="pills" aria-label={cat?'Subkategori':'Kategori'}>
      {cat&&<a className="parents" href={url({q:p.q,sort:p.sort})}><ChevronLeft size={16}/>Kategori</a>}
      <a aria-current={!p.sub&&!p.usaha?'page':undefined} href={url({...p,sub:'',usaha:''})}>Semua</a>
      {(cat?cat.subs:cats.map(c=>c.name)).map((s,i)=>
        <a key={s} aria-current={p.sub===s?'page':undefined} href={url({...p,cat:cat?.id||cats[i].id,sub:cat?s:'',usaha:''})}>{s}</a>)}
    </div>
    {edges.includes('right')&&<button aria-label="Geser kategori ke kanan" onClick={()=>move(1)}><ChevronRight size={18}/></button>}
  </div>
}
async function load(p:Params,signal:AbortSignal){
  const r=await fetch('/api/shop'+query({...p,offset:''}),{signal})
  if(!r.ok)throw Error()
  return r.json() as Promise<Result>
}
function Filters({cats,p,results,close}:Tools){
  const [draft,set]=useState(p),[total,show]=useState<number|null>(results.total)
  const [facets,assign]=useState(results.facets),[failure,fail]=useState(false),[attempt,retry]=useState(0)
  const cat=cats.find(c=>c.id===draft.cat)
  const invalid=!!((draft.min&&draft.max&&+draft.min>+draft.max)||['min','max'].some(k=>draft[k]&&!/^\d+$/.test(draft[k])))
  function update(next:Params){
    if(next.cat!==draft.cat||next.sub!==draft.sub)assign({})
    show(null);fail(false);set(next)
  }
  useEffect(()=>{
    if(invalid||draft===p&&!count(p))return
    const a=new AbortController()
    const id=setTimeout(async()=>{
      try{
        const [data,available]=await Promise.all([load(draft,a.signal),count(draft)?load(reset(draft),a.signal):null])
        if(a.signal.aborted)return
        show(data.total);assign((available||data).facets)
      }catch{if(!a.signal.aborted)fail(true)}
    },180)
    return ()=>{a.abort();clearTimeout(id)}
  },[draft,invalid,attempt,p])
  return <Sheet title="Filter Produk" kind="bottom filterPanel" close={close}>
    <form className="filter" onSubmit={e=>{e.preventDefault();if(!invalid&&total!==null&&!failure)location.assign(url(draft))}}>
      <div className="scroll">
        <label>Kategori<select value={draft.cat||''} onChange={e=>update({...reset(draft),cat:e.target.value,sub:'',usaha:''})}>
          <option value="">Semua kategori</option>
          {cats.map(c=><option key={c.id} value={c.id}>{c.name} ({c.count})</option>)}
        </select></label>
        {cat&&<label>Subkategori<select value={draft.sub||''} onChange={e=>update({...reset(draft),sub:e.target.value})}>
          <option value="">Semua subkategori</option>{cat.subs.map(s=><option key={s}>{s}</option>)}
        </select></label>}
        {Object.keys(attrs).map(k=>(facets[k]?.length||draft[k])?<label key={k}>{attrs[k]}
          <select value={draft[k]||''} onChange={e=>update({...draft,[k]:e.target.value})}>
            <option value="">Semua</option>
            {Array.from(new Set([...(facets[k]||[]),draft[k]])).filter(Boolean).map(s=><option key={s}>{s}</option>)}
          </select>
        </label>:null)}
        <div className="range">{['min','max'].map((k,i)=><label key={k}>Harga {i?'maks.':'min.'} (Rp)
          <input type="text" placeholder={i?'Maksimum':'Minimum'} inputMode="numeric" value={draft[k]||''} maxLength={12} onChange={e=>update({...draft,[k]:e.target.value})}/>
        </label>)}</div>
        {invalid&&<small role="alert">Harga minimum tidak boleh melebihi maksimum. Gunakan angka saja.</small>}
      </div>
      <div className="sheetEnd filterEnd">
        {count(draft)>0&&<button type="button" onClick={()=>update(reset(draft))}>Hapus Filter</button>}
        {failure?<button type="button" className="btn outline" onClick={()=>{fail(false);retry(n=>n+1)}}>Coba lagi</button>:
          <button className="btn blue" disabled={invalid||total===null} aria-live="polite">{invalid?'Periksa harga':total===null?'Menghitung…':'Tampilkan '+total.toLocaleString('id-ID')+' Produk'}</button>}
      </div>
    </form>
  </Sheet>
}
export function CatalogTools(props:Tools){
  const {p,panel,toggle,close}=props,n=count(p)
  return <div className="catalogTools">
    <Chips {...props}/>
    <div className="tools">
      <button className={'filterBtn'+(n?' enabled':'')} aria-haspopup="dialog" onClick={()=>toggle('filter')}><SlidersHorizontal size={18}/>Filter{n?' ('+n+')':''}</button>
      <div className="sortDesktop"><ArrowUpDown size={17}/><select aria-label="Urutkan" value={p.sort||''} onChange={e=>location.assign(url({...p,sort:e.target.value}))}>
        {sorts.map(([k,v])=><option key={k} value={k}>{v}</option>)}
      </select></div>
      <button className="sortMobile" aria-haspopup="dialog" onClick={()=>toggle('sort')}><ArrowUpDown size={17}/>Urutkan</button>
      {!!p.sort&&<span className="sortChoice">{sorts.find(o=>o[0]===p.sort)?.[1]}</span>}
    </div>
    {!!n&&<div className="flex tags">{[...Object.keys(attrs),'min','max'].filter(k=>p[k]).map(k=><a key={k} href={url({...p,[k]:''})}>
      {k==='min'?'Min. '+money(+p[k]):k==='max'?'Maks. '+money(+p[k]):p[k]}<X size={15}/></a>)}
      <a className="clear" href={url(reset(p))}>Hapus Filter</a></div>}
    {panel==='filter'&&<Filters {...props}/>}
    {panel==='sort'&&<Sheet title="Urutkan" kind="bottom sortSheet" close={close}>
      <div className="scroll">{sorts.map(([k,v])=>
        <a key={k} href={url({...p,sort:k})} aria-current={(p.sort||'')===k?'page':undefined}>{v}{(p.sort||'')===k&&<Check size={19}/>}</a>)}</div>
    </Sheet>}
  </div>
}
