import {getState,listing} from '@/db/core'
export async function GET(req:Request){const p=Object.fromEntries(new URL(req.url).searchParams);return Response.json(await listing((await getState()).cats,p,p.slugs?'bag':'list'),{headers:{'Cache-Control':'no-store'}})}
