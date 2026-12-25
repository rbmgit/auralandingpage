import handler from "vinext/server/fetch-handler";
import {verifyAccess} from "../db/access-token";

export default {
  async fetch(request: Request, env: Cloudflare.Env, ctx: ExecutionContext) {
    const url=new URL(request.url);
    const protectedPath=/^\/(admin|api\/admin)(\/|$)/.test(url.pathname);
    if(protectedPath){
      const user=await verifyAccess(request.headers.get('cf-access-jwt-assertion'),{
        issuer:(env.ACCESS_TEAM_DOMAIN||'').replace(/\/$/,''),
        audience:env.ACCESS_AUD||'',
        email:env.ADMIN_EMAIL||''
      });
      if(!user)return new Response('Akses khusus pengelola. Masuk melalui Cloudflare Access.',{status:403,headers:{'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow','Content-Type':'text/plain; charset=utf-8'}});
    }
    const response=await handler.fetch(request,env,ctx);
    const output=new Response(response.body,response);
    if(protectedPath||url.pathname.startsWith('/api/')){
      output.headers.set('Cache-Control','private, no-store');
      output.headers.set('X-Robots-Tag','noindex, nofollow');
    }else if(env.INDEX_PUBLIC!=='true'||!env.SITE_URL){
      output.headers.set('X-Robots-Tag','noindex, nofollow');
    }
    output.headers.set('X-Content-Type-Options','nosniff');
    return output;
  }
};
