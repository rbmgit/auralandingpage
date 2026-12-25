import {env} from 'cloudflare:workers'
import {getChatGPTUser} from '@/app/chatgpt-auth'
import {db} from './core'
// Bind only during the owner-only preview. Disable AURA_ACCESS before sharing.
// Once bound, adding viewers cannot add any new administrators.
export async function owner(enroll=false){
 const u=await getChatGPTUser()
 if(!u)return null
 if(enroll&&(env as any).AURA_ACCESS==='owner-preview'){
 await db().prepare("INSERT OR IGNORE INTO settings(key,value) VALUES ('owner',?)").bind(u.userId).run()
 }
 const row=await db().prepare("SELECT value FROM settings WHERE key='owner'").first<{value:string}>()
 return row?.value===u.userId?u:null
}
