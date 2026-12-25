import fs from 'node:fs'
import {classify,display,normalize} from '../db/classify.ts'
const source=JSON.parse(fs.readFileSync(new URL('../db/seed.json',import.meta.url),'utf8'))
const featured=new Set(['PRD-000635','PRD-003470','PRD-002586','PRD-005284','PRD-004968'])
const columns='id slug source name sku stock price unit cat sub brand size material search review featured status images description spec manual origin'.split(' ')
const escape=v=>v===null?'NULL':typeof v==='number'?String(v):"'"+String(v).replaceAll("'","''")+"'"
const rows=source.map(([id,source,stock,unit,sku,price])=>{
 const p={id,slug:source.toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,65)+'-'+id.toLowerCase(),source,name:display(source),stock,unit,sku:sku||'',price:price>0?price:null,...classify(source),status:'published',images:'',description:'',spec:'',manual:0,origin:'pos',featured:featured.has(id)?1:0}
 p.search=[p.source,p.name,p.sku,p.brand,p.size,p.material,p.sub].map(normalize).join(' ')
 return p
})
if(new Set(rows.map(r=>r.id)).size!==rows.length||new Set(rows.map(r=>r.slug)).size!==rows.length)throw Error('Duplicate seed ID or slug')
const sql=['-- Initial snapshot ONLY. Do not use instead of a live database backup.']
for(let i=0;i<rows.length;i+=50)sql.push('INSERT INTO products ('+columns.join(',')+') VALUES '+rows.slice(i,i+50).map(r=>'('+columns.map(k=>escape(r[k])).join(',')+')').join(',\n')+' ON CONFLICT(id) DO NOTHING;')
sql.push("INSERT INTO log(actor,time,action,detail) SELECT 'AuraPOS',strftime('%Y-%m-%dT%H:%M:%fZ','now'),'Impor awal','"+rows.length+" produk positif dari snapshot 24 Desember 2026' WHERE NOT EXISTS (SELECT 1 FROM settings WHERE key='init');")
sql.push("INSERT INTO settings(key,value) VALUES ('init','true') ON CONFLICT(key) DO NOTHING;")
fs.mkdirSync(new URL('../migration-data/',import.meta.url),{recursive:true})
fs.writeFileSync(new URL('../migration-data/seed-products.sql',import.meta.url),sql.join('\n')+'\n')
console.log(JSON.stringify({total:rows.length,positive:rows.filter(x=>x.stock>0).length,missingPrice:rows.filter(x=>x.price===null).length}))
