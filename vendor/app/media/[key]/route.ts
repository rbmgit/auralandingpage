import {env} from 'cloudflare:workers'
export async function GET(_:Request,{params}:{params:Promise<{key:string}>}){
 const {key}=await params
 if(!/^[\da-f-]{36}\.(jpg|png|webp)$/.test(key))return new Response(null,{status:404})
 const f=await env.BUCKET!.get(key)
 if(!f)return new Response(null,{status:404})
 return new Response(f.body,{headers:{'Content-Type':f.httpMetadata!.contentType!,'X-Content-Type-Options':'nosniff','Cache-Control':'public,max-age=31536000,immutable','Content-Security-Policy':"default-src 'none'"}})
}
