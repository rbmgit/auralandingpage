import {useState,useRef,useEffect,useSyncExternalStore,type ReactNode} from 'react'
import {Plus,Minus,Trash2,ShoppingBag,ShoppingBasket,Expand,Undo2} from 'lucide-react'
import {money,query,type Product,type Result} from './model'

type Line=Product&{qty:number}
const key='aura.slawi.shopping.v1'
const empty:Line[]=[]
let current=empty
const listeners=new Set<()=>void>()
const subscribe=(fn:()=>void)=>{listeners.add(fn);return()=>{listeners.delete(fn)}}
// The public slug is unique, assigned once per Product ID, and never replaced by an upsert.
export const identity=(p:Product)=>JSON.stringify([p.slug,p.unit])
function publish(next:Line[]){
  current=next
  listeners.forEach(fn=>fn())
}
function save(next:Line[]){
  publish(next)
  try{localStorage.setItem(key,JSON.stringify(next));return true}catch{return false}
}
function restore(){
  try{
    const data=JSON.parse(localStorage.getItem(key)||'[]')
    const valid=new Map<string,Line>()
    if(Array.isArray(data))for(const l of data){
      if(l&&typeof l.name==='string'&&typeof l.unit==='string'&&typeof l.slug==='string'&&/^[a-z0-9-]+$/.test(l.slug)&&Number.isSafeInteger(l.qty)&&l.qty>0&&l.qty<=99999)valid.set(identity(l),l)
      if(valid.size===100)break
    }
    const next=[...valid.values()]
    if(JSON.stringify(current)!==JSON.stringify(next))publish(next)
  }catch{}
}
export function totals(lines:Line[]){
  const priced=lines.filter(l=>Number.isFinite(l.price)&&Number(l.price)>0)
  const sum=priced.reduce((s,l)=>s+Number(l.price)*l.qty,0)
  return {amount:money(sum),missing:lines.length-priced.length}
}
export function message(lines:Line[]){
  const {amount,missing}=totals(lines)
  const parts=lines.map((l,i)=>(i+1)+'. '+l.name+'\n   '+l.qty+' '+l.unit+
    (l.price&&l.price>0?' × '+money(l.price)+'\n   Subtotal '+money(l.qty*l.price):' · Tanya Harga'))
  const total=missing===lines.length?'Estimasi subtotal menunggu konfirmasi harga.':'Estimasi subtotal: '+amount+(missing?' (belum termasuk '+missing+' produk Tanya Harga)':'')
  return ['Halo AURA PLASTIK, saya ingin menanyakan ketersediaan dan harga produk berikut:',...parts,total,'Mohon informasi harga dan ketersediaannya. Terima kasih.'].join('\n\n')
}
export function useCart(open:boolean){
  const bag=useSyncExternalStore(subscribe,()=>current,()=>empty)
  const [removed,mark]=useState<{item:Line;index:number}|null>(null)
  const [notice,say]=useState(''),[checked,verify]=useState(''),[error,fail]=useState(false),[attempt,retry]=useState(0)
  const signature=bag.map(identity).join('|')
  useEffect(()=>{
    function sync(e:StorageEvent){if(e.key===key||!e.key){restore();mark(null)}}
    restore()
    window.addEventListener('pageshow',restore)
    window.addEventListener('storage',sync)
    return()=>{window.removeEventListener('pageshow',restore);window.removeEventListener('storage',sync)}
  },[])
  useEffect(()=>{if(removed){const id=setTimeout(()=>mark(null),5500);return()=>clearTimeout(id)}},[removed])
  useEffect(()=>{if(notice){const id=setTimeout(()=>say(''),4800);return()=>clearTimeout(id)}},[notice])
  useEffect(()=>{
    if(!open||!signature){verify('');return}
    const a=new AbortController()
    fail(false)
    fetch('/api/shop'+query({slugs:current.map(l=>l.slug).join(',')}),{signal:a.signal,cache:'no-store'})
    .then(async r=>{if(!r.ok)throw Error();return r.json() as Promise<Result>})
    .then(d=>{
      if(a.signal.aborted||current.map(identity).join('|')!==signature)return
      // Reconcile against the latest quantities, including edits made during the request.
      const found=new Map(d.items.map(p=>[identity(p),p]))
      const fresh=current.flatMap(l=>{const p=found.get(identity(l));return p?[{...p,qty:l.qty}]:[]})
      if(fresh.length!==current.length)say('Produk atau satuan yang tidak tersedia dikeluarkan dari daftar.')
      else if(fresh.some((v,i)=>v.price!==current[i].price))say('Harga diperbarui sesuai katalog.')
      if(JSON.stringify(fresh)!==JSON.stringify(current))save(fresh)
      verify(fresh.map(identity).join('|'))
    }).catch(()=>{if(!a.signal.aborted)fail(true)})
    return()=>a.abort()
  },[open,signature,attempt])
  const qty=(p:Product)=>bag.find(l=>identity(l)===identity(p))?.qty||0
  function change(p:Product,n:number,at=current.length){
    if(!Number.isSafeInteger(n)||n<0||n>99999)return
    const idx=current.findIndex(l=>identity(l)===identity(p)),next=[...current]
    if(!n){
      if(idx<0)return
      mark({item:next[idx],index:idx})
      next.splice(idx,1)
    }else if(idx<0){
      if(next.length>=100){say('Kirim daftar 100 produk ini terlebih dahulu.');return}
      next.splice(at,0,{...p,qty:n})
      if(removed&&identity(removed.item)===identity(p))mark(null)
    }else next[idx]={...next[idx],qty:n}
    if(!save(next))say('Penyimpanan perangkat tidak tersedia. Daftar hanya berlaku di halaman ini.')
  }
  function undo(){
    if(removed&&!qty(removed.item))change(removed.item,removed.item.qty,removed.index)
    mark(null)
  }
  return {bag,qty,change,removed,undo,notice,error,verified:signature===checked,retry:()=>retry(n=>n+1),...totals(bag)}
}
type Cart=ReturnType<typeof useCart>
export function Terms({p}:{p:Product}){
  return /\b(?:per\s*)?\d+\s*(?:ke\s*atas|ke\b|\+\s*(?:pcs|pak|$))|\b\d+\s*[-–]\s*\d+\s*(?:pcs|pak|slop|dus|box|\)|$)|\bper[. ]+\s*\d+|@\s*\d+|\bper\s+(?:dus|pak|slop|box)/i.test(p.name)?
    <small className="terms">Harga sesuai jumlah dikonfirmasi via WhatsApp.</small>:null
}
export function Quantity({p,cart,full=false}:{p:Product;cart:Cart;full?:boolean}){
  const n=cart.qty(p),cancel=useRef(false)
  const [draft,edit]=useState<string|null>(null),[bad,invalid]=useState(false)
  useEffect(()=>{edit(null);invalid(false)},[n])
  useEffect(()=>{if(bad){const id=setTimeout(()=>invalid(false),3000);return()=>clearTimeout(id)}},[bad])
  function commit(){
    if(!cancel.current&&draft!==null){
      if(/^\d+$/.test(draft)&&+draft<=99999)cart.change(p,+draft)
      else invalid(true)
    }
    cancel.current=false;edit(null)
  }
  if(!n)return <button type="button" className={full?'btn blue':'add'} aria-label={'Tambah '+p.name} onClick={()=>cart.change(p,1)}>
    {full?<><ShoppingBag size={19}/>Tambah ke Daftar Belanja</>:<Plus size={21}/>}</button>
  return <div className="step">
    <div className="qty flex" role="group" aria-label={'Jumlah '+p.name+' dalam '+p.unit}>
      <button aria-label={'Kurangi '+p.name} onClick={()=>cart.change(p,n-1)}><Minus size={16}/></button>
      <input aria-label={'Jumlah '+p.name+' ('+p.unit+')'} type="text" inputMode="numeric" enterKeyHint="done" autoComplete="off"
        value={draft??String(n)} aria-invalid={bad}
        onFocus={e=>{invalid(false);e.currentTarget.select()}} onChange={e=>edit(e.target.value)} onBlur={commit}
        onKeyDown={e=>{if(e.key==='Enter'||e.key==='Escape'){e.preventDefault();e.stopPropagation();cancel.current=e.key==='Escape';e.currentTarget.blur()}}}/>
      <button aria-label={'Tambah jumlah '+p.name} disabled={n>=99999} onClick={()=>cart.change(p,n+1)}><Plus size={16}/></button>
    </div>
    <small key={n} aria-live="polite">{n.toLocaleString('id-ID')} {p.unit}</small>
    {bad&&<small role="alert">Isi bilangan bulat 0–99.999.</small>}
  </div>
}
export function Undo({cart}:{cart:Cart}){
  return cart.removed?<div className="undo" role="status">Produk dihapus<button onClick={cart.undo}><Undo2 size={16}/>Urungkan</button></div>:null
}
export function Badge({n}:{n:number}){return n?<b className="count" key={n}>{n}</b>:null}
export function Bar({cart,open}:{cart:Cart;open:()=>void}){
  if(!cart.bag.length)return null
  return <div className="shopBar"><button onClick={open}>
    <span aria-live="polite"><small>{cart.bag.length} jenis produk</small><b>{cart.amount}</b></span>
    <span className="viewBag"><ShoppingBag size={18}/>Lihat Daftar Belanja</span>
    {!!cart.missing&&<small className="partial">{cart.missing===cart.bag.length?'Semua harga perlu dikonfirmasi.':'Hanya produk dengan harga yang dihitung.'}</small>}
  </button></div>
}
export function Basket({cart,wa,close}:{cart:Cart;wa:(text:string,label:string,cls:string)=>ReactNode;close?:()=>void}){
  const {bag,missing,amount}=cart
  return <>
   <Undo cart={cart}/>
   {cart.notice&&<div className="cartNote" role="status">{cart.notice}</div>}
   {bag.length?<><div className="scroll lines">
     {bag.map(l=><article className="bagLine" key={identity(l)}>
        <div className="between"><a href={'/produk/'+l.slug}><strong>{l.name}</strong></a>
          <button className="remove" aria-label={'Hapus '+l.name} onClick={()=>cart.change(l,0)}><Trash2 size={18}/></button></div>
        <small>{money(l.price)} / {l.unit}</small><Terms p={l}/>
        <div className="between costs"><Quantity cart={cart} p={l}/><div><small>Subtotal</small><b>{money(l.price&&l.qty*l.price)}</b></div></div>
     </article>)}
   </div>
   <div className="sheetEnd summary">
     <div className="between"><strong>Estimasi subtotal <small>({bag.length} jenis)</small></strong><b aria-live="polite">{amount}</b></div>
     <p>{!!missing&&<strong>{missing} produk Tanya Harga belum dihitung. </strong>}Harga akhir dan ketersediaan dikonfirmasi via WhatsApp.</p>
     {cart.verified?wa(message(bag),'Minta Penawaran','btn orange'):cart.error?<button className="btn outline" onClick={cart.retry}>Periksa ulang harga</button>:<button className="btn orange" disabled>Memeriksa harga…</button>}
     {close?<button className="continue" onClick={close}>Lanjut Belanja</button>:<a className="continue" href="/katalog">Lanjut Belanja</a>}
   </div></>:<div className="empty bagEmpty"><ShoppingBasket size={40}/><h3>Daftar belanja masih kosong</h3><p>Tekan + pada produk untuk menyusun daftar.</p><a className="btn blue" href="/katalog">Jelajahi Produk</a></div>}
  </>
}
export function BagTitle({n}:{n:number}){return <div className="bagTitle between"><div><h2>Daftar Belanja</h2><small>{n} jenis produk</small></div><a href="/daftar-belanja" aria-label="Buka halaman daftar belanja"><Expand size={19}/></a></div>}
