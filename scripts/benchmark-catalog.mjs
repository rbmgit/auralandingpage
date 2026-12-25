import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {createCatalogReader} from '../db/catalog-reader.ts'
import {listSnapshot} from '../db/catalog-data.ts'
const db=new DatabaseSync(':memory:')
db.exec(readFileSync('drizzle/0000_demonic_nicolaos.sql','utf8'))
db.exec(readFileSync('migration-data/live-snapshot.sql','utf8'))
const snapshot=JSON.parse(readFileSync('db/catalog-bootstrap.json','utf8'))
const baselineQuery="SELECT cat,sub,sum(case when stock>0 and status='published' then 1 else 0 end) n FROM products GROUP BY cat,sub ORDER BY sub"
const rows=db.prepare('SELECT count(*) n FROM products').get().n
console.log('BASELINE EXPLAIN:',db.prepare('EXPLAIN QUERY PLAN '+baselineQuery).all())
db.prepare('insert into settings values(?,?)').run('public_catalog_v3_1',JSON.stringify(snapshot))
console.log('V3.1 EXPLAIN:',db.prepare("EXPLAIN QUERY PLAN SELECT value FROM settings WHERE key='public_catalog_v3_1'").all())
let reads=0,now=0,edge
const reader=createCatalogReader({fallback:snapshot,clock:()=>now,read:async()=>{reads++;return JSON.parse(db.prepare("SELECT value FROM settings WHERE key='public_catalog_v3_1'").get().value)},edgeGet:async()=>edge,edgePut:async(v)=>{edge=v}})
const n=1000
const start=performance.now()
for(let i=0;i<n;i++)db.prepare(baselineQuery).all()
const baselineMs=Math.round(performance.now()-start)
const t=performance.now()
for(let i=0;i<n;i++){now=i*1000;const {snapshot:s}=await reader.get();if(i%3===0)listSnapshot(s,{},'home');else if(i%3===1)listSnapshot(s,{q:'cup 12 oz'});else s.products.length}
console.log(JSON.stringify({workload:'1000 simulated sequential public requests, 1/sec, one isolate, three representative access types',baselineAggregateQueries:n,baselineRowsVisitedLowerBound:n*rows,baselineAggregateMs:baselineMs,newSnapshotReads:reads,newSnapshotRows:reads,newMs:Math.round(performance.now()-t),reductionLowerBoundPercent:100*(1-reads/(n*rows))},null,2))
