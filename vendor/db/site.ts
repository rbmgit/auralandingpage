import {env} from 'cloudflare:workers'
export function siteBase(){
  try {
    const u=new URL(env.SITE_URL||'')
    if(u.protocol!=='https:'||u.username||u.password||u.pathname!=='/'||u.search||u.hash)return ''
    return u.origin
  }catch{return ''}
}
export function indexPublic(){return Boolean(siteBase())&&env.INDEX_PUBLIC==='true'}
