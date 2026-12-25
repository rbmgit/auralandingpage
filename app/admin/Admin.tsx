'use client'
import {useState,useEffect,useRef} from 'react'
import {money,query,type Category,type Settings} from '../model'
import {X} from 'lucide-react'
import './admin.css'
const tabs=['Produk','Tinjau kategori','Tanya Harga','Kategori','Tampilan & toko','Impor Excel','Riwayat']
const labels:any={headline:'Judul utama · pisahkan baris dengan Enter',banner:'Pengumuman',phone:'WhatsApp',address:'Alamat',weekday:'Senin–Sabtu (08:00-17:00)',sunday:'Minggu (08:00-12:00)',maps:'Tautan Google Maps',title:'Judul SEO',seo:'Deskripsi SEO'}
const stateNames:any={published:'Terbit',draft:'Draf',archived:'Diarsipkan'}
async function api(body?:any,path=''){
 const form=body instanceof FormData
 const r=await fetch('/api/admin'+path,body?{method:'POST',headers:{'X-Aura':'admin',...(!form?{'Content-Type':'application/json'}:{})},body:form?body:JSON.stringify(body)}:{cache:'no-store'})
 const d=await r.json().catch(()=>({error:"Layanan pengelola sementara tidak tersedia. Coba kembali setelah D1 tersedia."})) as any
 if(!r.ok)throw Error(d.error||'Pemeriksaan gagal.')
 return d
}
export default function Admin({initial,settings,uploadsEnabled}:{initial:Category[],settings:Settings,uploadsEnabled:boolean}){
 const [cats,setCats]=useState(initial),[store,setStore]=useState(settings),[tab,go]=useState(0),[data,set]=useState<any>(null),[create,fresh]=useState(false),[rows,show]=useState<any[]>([]),[count,total]=useState(0),[q,find]=useState(''),[offset,start]=useState(0),[busy,wait]=useState(false),[msg,tell]=useState(''),[preview,inspect]=useState<any>(null),[version,reload]=useState(0)
 const form=useRef<HTMLFormElement>(null)
 useEffect(()=>{let valid=true
 if(tab<=2||tab===6){const timer=setTimeout(()=>api(null,tab===6?'?log=1':query({q,offset:String(offset),review:tab===1?'1':'',ask:tab===2?'1':''})).then(d=>{if(valid){show(tab===6?d:d.items);total(d.count)}}).catch(e=>tell(e.message)),150)
 return()=>{valid=false;clearTimeout(timer)}}
 },[q,offset,tab,version])
 const change=(k:string,v:any)=>set((d:any)=>({...d,[k]:v}))
 function screen(i:number){go(i);set(i===4?store:null);find('');start(0);show([]);total(0);inspect(null);tell('');window.scrollTo(0,0)}
 function edit(row:any,isNew=false){set(row);fresh(isNew);tell('');window.scrollTo(0,0)}
 async function run(op:()=>Promise<void>){wait(true);tell('');try{await op()}catch(e){tell(e instanceof Error?e.message:'Gagal memproses data.')}finally{wait(false)}}
 function save(){run(async()=>{
 const kind=tab===4?'store':tab===3?'category':'product'
 const d=await api({kind,data:{...data,price:data.price===''||data.price===0?null:data.price},create})
 if(d.refreshRequired){tell(d.publicationWarning);set(null);return}
 setCats(d.all);setStore(d.cfg);set(tab===4?d.cfg:null);reload(n=>n+1);tell(d.publicationWarning||'Perubahan tersimpan dan katalog dipublikasikan.');window.scrollTo(0,0)
 })}
 function field(k:string,label:string,type='text',required=false,locked=false){return <label key={k}>{label}{type==='area'?<textarea rows={3} value={data[k]||''} required={required} onChange={e=>change(k,e.target.value)}/>:<input type={type} step="any" value={data[k]??''} readOnly={locked} required={required} onChange={e=>change(k,type==='number'&&e.target.value!==''?Number(e.target.value):e.target.value)}/>}</label>}
 function check(k:string,label:string,binary=false){return <label className="flex"><input type="checkbox" checked={!!data[k]} onChange={e=>change(k,binary?+e.target.checked:e.target.checked)}/>{label}</label>}
 function photo(k:string,multi=false){
 const list=(data[k]||'').split(',').filter(Boolean)
 return <div className="upload"><div className="flex">{list.map((src:string,i:number)=><div key={src}><img src={src} alt={'Foto '+(i+1)}/>{multi&&<button type="button" onClick={()=>change(k,list.filter((s:string)=>s!==src).join(','))}>Hapus</button>}</div>)}</div>
 {!uploadsEnabled&&<p role="status">Unggah foto nonaktif karena penyimpanan belum terhubung. {multi?'Produk bisa disimpan tanpa foto.':'Pilih gambar bawaan di bawah.'}</p>}
 {!multi&&<label>Gambar bawaan<select value={data[k]||''} onChange={e=>change(k,e.target.value)} required><option value="">Pilih gambar</option>{data[k]?.startsWith('/media/')&&<option value={data[k]}>Foto saat ini</option>}{['/hero.webp',...Array.from({length:12},(_,i)=>'/c'+i+'.webp'),...Array.from({length:6},(_,i)=>'/b'+i+'.webp')].map(src=><option key={src} value={src}>{src}</option>)}</select></label>}
 {uploadsEnabled&&list.length<5&&<label>{multi?'Tambah foto SKU terverifikasi':k==='hero'?'Ubah foto kampanye':'Gambar kategori'}<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{const f=e.target.files?.[0];if(!f)return;run(async()=>{const pic=await createImageBitmap(f);if(pic.width>8000||pic.height>8000){pic.close();throw Error('Foto maksimal 8.000 piksel per sisi.')}pic.close();const fd=new FormData();fd.append('image',f)
 const r=await api(fd);change(k,multi?[...list,r.path].join(','):r.path)})}}/></label>}<small>{uploadsEnabled?'JPG, PNG atau WebP hingga 3 MB':'Tidak membutuhkan aktivasi R2'}{multi?' • Maksimal 5 foto':''}</small></div>
 }
 function submitExcel(apply=false){run(async()=>{
 const fd=new FormData(form.current!);if(apply)fd.set('apply',preview.hash)
 const d=await api(fd);inspect(d)
 if(d.applied){tell('Impor selesai. '+d.summary+(d.publicationWarning?' '+d.publicationWarning:''));form.current?.reset();const r=await api(null,'?categories=1');setCats(r.all)}
 })}
 const newRow={id:'MAN-'+crypto.randomUUID().slice(0,12),name:'',sku:'',stock:0,price:null,unit:'',cat:cats[0].id,sub:cats[0].subs[0]||'',brand:'',size:'',material:'',status:'draft',featured:0,review:0,images:'',description:'',spec:''}
 return <div className="admin"><div className="wrap">
 <div className="between adminHead"><div className="flex"><img src="/logo.webp" alt="AURA PLASTIK"/><h2>Kelola Toko</h2></div><div className="flex"><button className="btn outline" disabled={busy} onClick={()=>run(async()=>{const d=await api({kind:"publish"});tell("Katalog dipublikasikan: "+d.published.count+" produk. Pembaruan lintas lokasi maksimal sekitar 5 menit.")})}>Publikasikan katalog</button><a href="/" target="_blank" className="textLink">Lihat toko</a></div></div>
 <div className="adminTabs">{tabs.map((name,i)=><button className={tab===i?'blue':''} key={name} disabled={busy} onClick={()=>screen(i)}>{name}</button>)}</div>
 {msg&&<div className="notice" role="status">{msg}<button onClick={()=>tell('')}><X size={18}/></button></div>}
 <div className="adminContent">
 {tab<=2&&!data&&<><div className="between"><h2>{tabs[tab]} ({count})</h2><button className="btn blue" onClick={()=>edit(newRow,true)}>Tambah produk</button></div>
 {tab===1&&<p>Pilih kategori dan subkategori yang sesuai. Hapus centang “Perlu tinjauan” setelah selesai.</p>}
 <input placeholder="Cari nama produk, SKU, atau Product ID" value={q} onChange={e=>{find(e.target.value);start(0)}}/>
 {rows.map(r=><button className="adminRow" key={r.id} onClick={()=>edit(r)}><div><strong>{r.name}</strong><small>{r.id} · {r.sub}</small></div><div>{money(r.price)} / {r.unit}<small>Stok {r.stock} · {stateNames[r.status]}</small></div></button>)}
 <div className="between"><button disabled={!offset} onClick={()=>start(offset-30)}>Sebelumnya</button><span>{count?offset+1:0}–{Math.min(count,offset+30)} / {count}</span><button disabled={offset+30>=count} onClick={()=>start(offset+30)}>Berikutnya</button></div></>}
 {tab===3&&!data&&<><div className="between"><h2>Kategori</h2><button className="btn blue" onClick={()=>edit({id:'koleksi-'+crypto.randomUUID().slice(0,8),name:'',visible:true,home:false,priority:cats.length+1,image:'',subs:[],hidden:[]},true)}>Tambah kategori</button></div>{cats.map(c=><button className="adminRow" key={c.id} onClick={()=>edit(c)}><div className="flex"><img src={c.image} alt=""/><strong>{c.name}</strong></div><div>{c.count} produk<small>{c.visible?'Terlihat':'Disembunyikan'} {c.home?'· Beranda':''} · Urutan {c.priority}</small></div></button>)}</>}
 {data&&tab<=4&&<form onSubmit={e=>{e.preventDefault();save()}}><fieldset disabled={busy}><div className="between"><h2>{tab===4?'Tampilan & toko':(create?'Tambah ':'Edit ')+(tab===3?'kategori':'produk')}</h2>{tab!==4&&<button type="button" onClick={()=>set(null)}>Batal</button>}</div>
 {tab<=2&&<>{data.source&&<p>Nama sumber · {data.source}</p>}<div className="fields">
 {field('id','Product ID','text',true,true)}{field('sku','SKU')}{field('name','Nama tampilan','text',true)}{field('unit','Satuan','text',true)}{field('price','Harga jual (kosong jika perlu ditanyakan)','number')}{field('stock','Stok','number',true)}
 <label>Kategori<select value={data.cat} onChange={e=>{change('cat',e.target.value);change('sub',cats.find(c=>c.id===e.target.value)?.subs[0]||'')}}>{cats.map(c=><option value={c.id} key={c.id}>{c.name}</option>)}</select></label>
 <label>Subkategori<select value={data.sub} required onChange={e=>change('sub',e.target.value)}><option value="">Pilih subkategori</option>{cats.find(c=>c.id===data.cat)?.subs.map(s=><option key={s}>{s}</option>)}</select></label>
 {field('brand','Merek')}{field('material','Bahan')}{field('size','Ukuran / kapasitas')}
 <label>Status<select value={data.status} onChange={e=>change('status',e.target.value)}>{Object.entries(stateNames).map(([k,v])=><option value={k} key={k}>{String(v)}</option>)}</select></label>
 {field('description','Deskripsi','area')}{field('spec','Spesifikasi terverifikasi','area')}
 {check('featured','Produk pilihan',true)}{check('review','Perlu tinjauan',true)}</div>{photo('images',true)}<p>Produk hanya tampil saat berstatus terbit, stok positif dan kategori terlihat. Impor AuraPOS berikutnya memperbarui stok, harga dan satuan produk yang berasal dari AuraPOS.</p></>}
 {tab===3&&<><div className="fields">{field('name','Nama kategori','text',true)}{field('priority','Urutan','number',true)}{check('visible','Tampilkan kategori')}{check('home','Koleksi beranda')}</div>{photo('image')}<h3>Subkategori</h3>
 {data.subs.map((s:string,i:number)=><div key={i} className="between subEdit"><input aria-label="Subkategori" value={s} required onChange={e=>{
 const to=e.target.value,orig=cats.find(c=>c.id===data.id)?.subs[i],renames=(data.renames||[]).filter((r:string[])=>r[0]!==orig)
 if(orig&&orig!==to)renames.push([orig,to])
 change('renames',renames);change('subs',data.subs.map((t:string,j:number)=>j===i?to:t));change('hidden',data.hidden.map((t:string)=>t===s?to:t))
 }}/><label className="flex"><input type="checkbox" checked={!data.hidden.includes(s)} onChange={e=>change('hidden',e.target.checked?data.hidden.filter((t:string)=>t!==s):[...data.hidden,s])}/>Tampil</label></div>)}
 <button className="textLink" type="button" onClick={()=>change('subs',[...data.subs,''])}>Tambah subkategori</button></>}
 {tab===4&&<><div className="fields">{Object.keys(labels).map(k=>field(k,labels[k],['headline','seo','address'].includes(k)?'area':'text',true))}</div>{photo('hero')}<p>Kelola koleksi beranda melalui menu Kategori. Pilih produk unggulan melalui menu Produk.</p></>}
 <button className="btn blue">{busy?'Memproses…':'Simpan perubahan'}</button></fieldset></form>}
 {tab===5&&<><h2>Impor AuraPOS</h2><p>Gunakan dua ekspor asli dalam format .xlsx, maksimal 5 MB per file. Sistem memakai stok saat ini dan harga jual saat ini dalam satuan utama.</p>
 <form ref={form} onSubmit={e=>{e.preventDefault();submitExcel()}} onChange={()=>inspect(null)}><fieldset disabled={busy}>
 <div className="fields"><label>File stok<input name="stock" type="file" required accept=".xlsx"/></label><label>File harga<input name="prices" type="file" required accept=".xlsx"/></label></div>
 <label>Metode<select name="mode"><option value="inc">Inkremental · ubah hanya ID yang disertakan</option><option value="full">Snapshot penuh · sembunyikan ID AuraPOS yang hilang</option></select></label><p>Snapshot penuh mengatur stok produk AuraPOS yang hilang ke nol. Produk manual, foto, deskripsi, status dan kategori hasil kurasi dipertahankan.</p><button className="btn outline">{busy?'Memproses…':'Periksa file'}</button></fieldset></form>
 {preview&&<div className="preview"><h3>{preview.applied?'Selesai':'Pratinjau'}</h3><p>{preview.summary}</p><p>{preview.info.total} baris stok · {preview.info.positive} positif · {preview.info.zero} nol · {preview.info.negative} negatif · {preview.info.alternatives} satuan lain</p>
 {['errors','warnings','review','missing'].map((k,i)=>preview[k].length?<details key={k} open={i===0}><summary>{['Kesalahan','Peringatan','Perlu ditinjau','ID yang akan disembunyikan'][i]}</summary>{preview[k].map((v:string,j:number)=><div key={j}>{v}</div>)}</details>:null)}
 {preview.samples.length>0&&<><p>Maksimal 50 perubahan pertama</p>{preview.samples.map((r:any)=><div className="adminRow" key={r.id}><div>{r.name}<small>{r.id}</small></div><div>{r.before&&<small>Awal {r.before[0]} {r.before[2]} · {money(r.before[1])}</small>}{r.stock} {r.unit} · {money(r.price)}</div></div>)}</>}
 {!preview.applied&&!preview.errors.length&&<button className="btn blue" disabled={busy} onClick={()=>submitExcel(true)}>Konfirmasi impor{preview.info.missing?' dan sembunyikan '+preview.info.missing+' produk':''}</button>}</div>}</>}
 {tab===6&&<><h2>Riwayat aktivitas</h2><p>100 aktivitas terakhir, waktu Indonesia Barat.</p>{rows.map((e,i)=><div className="adminRow" key={i}><div><strong>{e.action}</strong><small>{new Date(e.time).toLocaleString('id-ID',{timeZone:'Asia/Jakarta'})}</small></div><div>{e.detail}</div></div>)}</>}
 </div></div></div>
}
