import test from 'node:test'
import assert from 'node:assert/strict'
import {verifyAccess} from '../db/access-token.ts'
const issuer='https://aura-test.cloudflareaccess.com', audience='example-aud',email='owner@example.com'
const config={issuer,audience,email}
const pair=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify'])
const key={...await crypto.subtle.exportKey('jwk',pair.publicKey),kid:'test'}
const keys=async()=>[key]
const enc=o=>Buffer.from(JSON.stringify(o)).toString('base64url')
async function jwt(changes={},head={}){
 const now=Math.floor(Date.now()/1000)
 const input=enc({alg:'RS256',kid:'test',...head})+'.'+enc({iss:issuer,aud:[audience],email,sub:'owner',iat:now,exp:now+100,...changes})
 return input+'.'+Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',pair.privateKey,new TextEncoder().encode(input))).toString('base64url')
}
test('valid Access token',async()=>assert.equal((await verifyAccess(await jwt(),config,keys)).email,email))
test('reject missing token',async()=>assert.equal(await verifyAccess(null,config,keys),null))
for(const [name,changes,head] of [['wrong email',{email:'other@example.com'}],['wrong audience',{aud:['other']}],['wrong issuer',{iss:'https://other.cloudflareaccess.com'}],['expired',{exp:1}],['future iat',{iat:9999999999}],['wrong alg',{}, {alg:'none'}]]){
 test('reject '+name,async()=>assert.equal(await verifyAccess(await jwt(changes,head),config,keys),null))
}
test('reject tampering',async()=>{const token=await jwt();const [h,p,s]=token.split('.');assert.equal(await verifyAccess(h+'.'+p+'.'+(s[0]==='A'?'B':'A')+s.slice(1),config,keys),null)})
