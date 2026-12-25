import handler from "vinext/server/fetch-handler";
import {refreshIfChanged} from "../db/catalog-publish";
import {verifyAccess} from "../db/access-token";

export default {
  async scheduled(_event: ScheduledController, _env: Cloudflare.Env, _ctx: ExecutionContext) {
    await refreshIfChanged().catch(()=>console.warn("catalog scheduled refresh postponed"));
  },
  async fetch(request: Request, env: Cloudflare.Env, ctx: ExecutionContext) {
    const url=new URL(request.url);
    // Missing probe URLs must never enter the catch-all catalog route.
    const pathname=url.pathname;
    const allowed=/^\/(?:$|katalog\/?$|kategori\/?$|tentang\/?$|daftar-belanja\/?$|produk\/[a-zA-Z0-9_-]{1,150}\/?$|merek\/[a-z0-9-]{1,100}\/?$|panduan(?:\/[a-z0-9-]{1,80})?\/?$|grosir\/?$|admin(?:\/|$)|api\/(?:shop|admin)\/?$|media\/[a-f0-9-]{36}\.(?:webp|jpg|png)$|robots\.txt$|sitemap\.xml$|_next\/|(?:[bc]\d{1,2}|hero(?:-sm)?|logo)\.webp$|(?:400|700)\.woff$|favicon\.svg$|OFL\.txt$)/.test(pathname);
    if(!allowed)return new Response('Halaman tidak ditemukan.',{status:404,headers:{'X-Robots-Tag':'noindex','Content-Type':'text/plain; charset=utf-8'}});
    if(url.search.length>4096)return new Response('URL terlalu panjang.',{status:414,headers:{'X-Robots-Tag':'noindex'}});
    const protectedPath=/^\/(admin|api\/admin)(\/|$)/.test(url.pathname);
    if(protectedPath){
      const user=await verifyAccess(request.headers.get('cf-access-jwt-assertion'),{
        issuer:(env.ACCESS_TEAM_DOMAIN||'').replace(/\/$/,''),
        audience:env.ACCESS_AUD||'',
        email:env.ADMIN_EMAIL||''
      });
      if(!user)return new Response('Akses khusus pengelola. Masuk melalui Cloudflare Access.',{status:403,headers:{'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow','Content-Type':'text/plain; charset=utf-8'}});
    }
    let response:Response;
    try{response=await handler.fetch(request,env,ctx)}catch{
      return new Response(protectedPath?'Database sedang tidak tersedia. Perubahan belum dikonfirmasi.':'Layanan sementara tidak tersedia.',{status:503,headers:{'Retry-After':'300','Cache-Control':'no-store','Content-Type':'text/plain; charset=utf-8'}});
    }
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
