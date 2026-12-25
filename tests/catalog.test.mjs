import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {createSnapshot,listSnapshot,findProduct,snapshotColumns} from '../db/catalog-data.ts'
const sql= new DatabaseSync(':memory:')
sql.exec(readFileSync('drizzle/0000_demonic_nicolaos.sql','utf8'))
sql.exec(readFileSync('migration-data/live-snapshot.sql','utf8'))
const rows=()=>sql.prepare("select "+snapshotColumns+" from products where status='published' and stock>0").all()
const settings={init:true}
const snap=createSnapshot(settings,rows(),'1','2026-12-25T00:00:00Z')
test('snapshot preserves all 1622 active slugs and only public fields',()=>{
 assert.equal(snap.products.length,1622)
 assert.equal(new Set(snap.products.map(p=>p.slug)).size,1622)
 assert.deepEqual(snap.products.map(p=>p.slug).sort(),rows().map(p=>p.slug).sort())
 const p=listSnapshot(snap,{}).items[0];for(const k of ['sku','stock','source','cost','featured','id'])assert.equal(k in p,false)
})
test('search by size, name, SKU and alias; no invented matches',()=>{
 const p=listSnapshot(snap,{q:'cup 12 oz'});assert.ok(p.total>0)
 assert.ok(listSnapshot(snap,{q:'gelas plastik'}).total>0)
 assert.ok(listSnapshot(snap,{q:'starindo'}).total>0)
 assert.equal(listSnapshot(snap,{q:'zzzznonexisting'}).total,0)
 const record=snap.products.find(p=>p.sku);assert.ok(listSnapshot(snap,{q:record.sku}).items.some(p=>p.slug===record.slug))
})
test('pagination, facets, bag and product lookup',()=>{
 const p=listSnapshot(snap,{cat:'cup-minuman'}),q=listSnapshot(snap,{cat:'cup-minuman',offset:'24'})
 assert.equal(p.total,q.total);assert.equal(p.items.length,24);assert.ok(q.items.every(r=>!p.items.some(v=>v.slug===r.slug)))
 const x=p.items[0];assert.equal(findProduct(snap,x.slug).name,x.name)
 assert.equal(findProduct(snap,'badslug'),null)
 assert.equal(listSnapshot(snap,{slugs:x.slug},'bag').items[0].slug,x.slug)
 assert.ok(p.facets.brand.length)
})
test('republish after stock edit and category visibility change',()=>{
 const first=snap.products[0]
 sql.prepare('update products set stock=0 where slug=?').run(first.slug)
 const next=createSnapshot(settings,rows(),'2','2026-12-25T01:00:00Z')
 assert.equal(next.products.length,1621);assert.equal(findProduct(next,first.slug),null)
 const config={init:true,categories:structuredClone(next.cats)};config.categories.find(c=>c.id===first.cat).visible=false
 const hidden=createSnapshot(config,rows(),'3','2026-12-25T02:00:00Z')
 assert.ok(hidden.products.every(p=>p.cat!==first.cat))
})
test('bound snapshot remains below D1 max row size',()=>assert.ok(Buffer.byteLength(JSON.stringify(snap))<1800000))
import {createCatalogReader,refreshMs} from '../db/catalog-reader.ts'
test('cold, warm, cross-isolate, expiry, invalidation, quota failure and recovery',async()=>{
 let reads=0,now=0,edge,live=snap,fail=false
 const opts={fallback:snap,clock:()=>now,read:async()=>{reads++;if(fail)throw Error('quota');return live},edgeGet:async()=>edge,edgePut:async(v)=>{edge=v},edgeDelete:async()=>{edge=undefined}}
 const a=createCatalogReader(opts)
 assert.equal((await a.get()).stale,false);assert.equal(reads,1)
 for(let i=0;i<100;i++)await a.get()
 assert.equal(reads,1)
 const b=createCatalogReader(opts);await b.get();assert.equal(reads,1)
 now+=refreshMs+1;fail=true
 assert.equal((await b.get()).stale,true);assert.equal(reads,2)
 for(let i=0;i<100;i++)await b.get()
 assert.equal(reads,2)
 fail=false;live={...snap,version:'2'}
 await b.invalidate()
 assert.equal((await b.get()).snapshot.version,'2');assert.equal(reads,3)
 const cold=createCatalogReader({...opts,edgeGet:undefined,read:async()=>{throw Error('quota')}})
 assert.equal((await cold.get()).stale,true)
})
