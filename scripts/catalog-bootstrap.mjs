import {DatabaseSync} from 'node:sqlite'
import {readFileSync,writeFileSync} from 'node:fs'
import {createSnapshot,snapshotColumns} from '../db/catalog-data.ts'
const db=new DatabaseSync(':memory:')
db.exec(readFileSync('drizzle/0000_demonic_nicolaos.sql','utf8'))
db.exec(readFileSync('migration-data/live-snapshot.sql','utf8'))
const settings=Object.fromEntries(db.prepare("SELECT key,value FROM settings WHERE key IN ('init','categories','store')").all().map(r=>[r.key,JSON.parse(r.value)]))
const rows=db.prepare("SELECT "+snapshotColumns+" FROM products WHERE status='published' AND stock>0").all()
const s=createSnapshot(settings,rows,'backup-2026-12-25','2026-12-25T00:00:00Z')
writeFileSync('db/catalog-bootstrap.json',JSON.stringify(s))
console.log('Fallback:',s.products.length,'public products;',Buffer.byteLength(JSON.stringify(s)),'bytes')
