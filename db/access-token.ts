// Verify Access application JWTs, not client-supplied identity headers.
type AccessConfig={issuer:string,audience:string,email:string}
type Jwk=JsonWebKey&{kid?:string}
const decode=(s:string)=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))
const json=(s:string)=>JSON.parse(new TextDecoder().decode(decode(s)))
const cache=new Map<string,{until:number,keys:Jwk[]}>()
async function loadKeys(issuer:string,refresh=false){
  const current=cache.get(issuer)
  if(!refresh&&current&&current.until>Date.now())return current.keys
  const response=await fetch(issuer+'/cdn-cgi/access/certs',{redirect:'error',signal:AbortSignal.timeout(5000)})
  if(!response.ok)throw Error('Access certs unavailable')
  const {keys}=await response.json() as {keys:Jwk[]}
  if(!Array.isArray(keys))throw Error('Invalid JWKS')
  cache.set(issuer,{until:Date.now()+300000,keys})
  return keys
}
export async function verifyAccess(token:string|null,config:AccessConfig,keysLoader=loadKeys){
 try{
  if(!token||token.length>16000||!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(config.issuer)||!config.audience||!config.email)return null
  const parts=token.split('.')
  if(parts.length!==3||parts.some(p=>!p||!/^[A-Za-z0-9_-]+$/.test(p)))return null
  const [h,p,s]=parts,header=json(h),claims=json(p),now=Math.floor(Date.now()/1000)
  if(header.alg!=='RS256'||typeof header.kid!=='string'||claims.iss!==config.issuer||!Array.isArray(claims.aud)||!claims.aud.includes(config.audience)||!Number.isFinite(claims.exp)||claims.exp<=now||!Number.isFinite(claims.iat)||claims.iat>now+60||('nbf' in claims&&(!Number.isFinite(claims.nbf)||claims.nbf>now))||typeof claims.sub!=='string'||!claims.sub||typeof claims.email!=='string'||claims.email.toLowerCase()!==config.email.trim().toLowerCase())return null
  let key=(await keysLoader(config.issuer)).find(k=>k.kid===header.kid&&k.kty==='RSA')
  if(!key)key=(await keysLoader(config.issuer,true)).find(k=>k.kid===header.kid&&k.kty==='RSA')
  if(!key)return null
  const publicKey=await crypto.subtle.importKey('jwk',key,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify'])
  if(!await crypto.subtle.verify('RSASSA-PKCS1-v1_5',publicKey,decode(s),new TextEncoder().encode(h+'.'+p)))return null
  return {userId:claims.sub as string,email:claims.email as string}
 }catch{return null}
}
