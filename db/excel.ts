import {unzipSync,strFromU8} from 'fflate'
export class Invalid extends Error {}
const clean=(s:string)=>s.replace(/&#(x[\da-f]+|\d+);/gi,(_,n)=>String.fromCodePoint(n[0]==='x'?parseInt(n.slice(1),16):+n)).replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&amp;/g,'&')
const textOf=(s:string)=>Array.from(s.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g),m=>clean(m[1])).join('')
function read(bytes:Uint8Array,fields:string[]){
 if(bytes[0]!==80||bytes[1]!==75||bytes.length>5*1024*1024)throw new Invalid('Gunakan file Excel .xlsx AuraPOS hingga 5 MB.')
 let total=0,count=0
 const files=unzipSync(bytes,{filter(e){
 if(++count>200||/vbaProject|externalLinks/i.test(e.name))throw new Invalid('Arsip tidak didukung.')
 if(!/^xl\/(sharedStrings|worksheets\/sheet1)\.xml$/.test(e.name))return false
 total+=e.originalSize
 if(total>14*1024*1024||e.originalSize>250*e.size)throw new Invalid('Ukuran data melebihi batas.')
 return true
 }})
 if(!files['xl/worksheets/sheet1.xml'])throw new Invalid('Lembar pertama tidak ditemukan.')
 const dict=files['xl/sharedStrings.xml']?Array.from(strFromU8(files['xl/sharedStrings.xml']).matchAll(/<si(?:\s[^>]*)?>([\s\S]*?)<\/si>/g),m=>textOf(m[1])):[]
 const xml=strFromU8(files['xl/worksheets/sheet1.xml'])
 if(/<!DOCTYPE|<!ENTITY|<f[ >]/.test(xml))throw new Invalid('Gunakan ekspor nilai asli tanpa formula.')
 const records:string[][]=[]
 let indices:string[]=[]
 for(const line of xml.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)){
 const vals:Record<string,string>={}
 for(const c of line[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)){
 const key=c[1].match(/\br="([A-Z]+)\d+"/)?.[1]
 if(!key||!c[2]||(indices.length&&!indices.includes(key)))continue
 const v=c[2].match(/<v>([^<]*)<\/v>/)?.[1]||''
 const value=/\bt="s"/.test(c[1])?dict[+v]:c[1].includes('inlineStr')?textOf(c[2]):clean(v)
 if(value==null||value.length>400)throw new Invalid('Nilai sel terlalu panjang atau tidak terbaca.')
 vals[key]=value
 }
 if(!indices.length){
 indices=fields.map(field=>{const cols=Object.keys(vals).filter(k=>vals[k].trim()===field);if(cols.length!==1)throw new Invalid('Periksa kolom '+field+' pada file '+(fields.includes('Jenis')?'harga':'stok')+'.');return cols[0]})
 }else if(Object.values(vals).some(Boolean))records.push(indices.map(k=>vals[k]||''))
 if(records.length>15000)throw new Invalid('Maksimal 15.000 baris per file.')
 }
 if(!records.length)throw new Invalid('Lembar tanpa data.')
 return records
}
export type Source=[string,string,number,string,string,number|null]
export function reconcile(stockFile:Uint8Array,priceFile:Uint8Array){
 const stock=read(stockFile,['Product ID','Nama Produk','Stok Saat Ini','Satuan'])
 const prices=read(priceFile,['Product ID','Nama Produk','Satuan','SKU','Jenis','Harga Jual Saat Ini'])
 const errors:string[]=[],warnings:string[]=[],data:Source[]=[],seen=new Set<string>(),map=new Map<string,string[]>()
 let alternatives=0,zero=0,negative=0,ask=0
 for(const row of prices){
 const [id,,, ,kind]=row
 if(kind==='SATUAN LAIN'){alternatives++;continue}
 if(!id||kind!=='UTAMA'){errors.push('Jenis harga / ID tidak valid '+id);continue}
 if(map.has(id))errors.push('Duplikat harga UTAMA '+id)
 map.set(id,row)
 }
 for(const [id,source,quantity,unit] of stock){
 if(seen.has(id))errors.push('Duplikat stok '+id)
 seen.add(id)
 if(!/^[\w.-]{1,80}$/.test(id)||!source.trim()||!unit.trim()||!quantity.trim()||!Number.isFinite(+quantity)){errors.push('Data stok tidak valid '+id);continue}
 const price=map.get(id)
 if(!price){errors.push('Harga UTAMA tidak ditemukan '+id);continue}
 const qty=Number(quantity)
 if(!qty)zero++
 if(qty<0)negative++
 const mismatch=unit!==price[2]||source!==price[1]
 if(mismatch)(qty>0?errors:warnings).push('Periksa nama atau satuan '+id)
 const valid=Number.isFinite(+price[5])&&+price[5]>0&&!mismatch
 if(!valid&&qty>0)ask++
 data.push([id,source,qty,unit,price[3],valid?+price[5]:null])
 }
 const extras=[...map.keys()].filter(k=>!seen.has(k)).length
 if(extras)warnings.push(extras+' harga tanpa pasangan stok diabaikan.')
 return {data,errors,warnings,stats:{total:stock.length,positive:stock.length-zero-negative,zero,negative,ask,alternatives,extras}}
}
