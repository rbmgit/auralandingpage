import {env} from 'cloudflare:workers'
import {headers} from 'next/headers'
import {verifyAccess} from './access-token'
export async function owner(){
 const h=await headers()
 return verifyAccess(h.get('cf-access-jwt-assertion'),{
   issuer:(env.ACCESS_TEAM_DOMAIN||'').replace(/\/$/,''),
   audience:env.ACCESS_AUD||'',
   email:env.ADMIN_EMAIL||''
 })
}
