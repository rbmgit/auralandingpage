export type Product={slug:string;name:string;unit:string;price:number|null;cat:string;sub:string;size:string;brand:string;material:string;images:string;description:string;spec:string}
export type Category={id:string;name:string;image:string;visible:boolean;priority:number;home:boolean;subs:string[];hidden:string[];count:number;counts:Record<string,number>}
export type Settings={headline:string;hero:string;banner:string;phone:string;address:string;weekday:string;sunday:string;maps:string;title:string;seo:string}
export const businesses=['Coffee Shop & Minuman','Restoran & Catering','Bakery & Pastry','UMKM Kuliner','Retail & Reseller','Rumah Tangga']
export type Params=Record<string,string>
export type Result={items:Product[];total:number;facets:Record<string,string[]>}
export type PageData={cfg:Settings;cats:Category[];path:string[];params:Params;results:Result;item?:Product|null;stale?:boolean;brand?:{name:string;slug:string;count:number};brandLinks?:{name:string;slug:string;count:number}[]}
export function query(obj:Params){const url=new URLSearchParams(Object.entries(obj).filter(([,v])=>v!==''&&v!=null));return url.size?'?'+url:''}
export const money=(n:number|null)=>n&&n>0?'Rp'+n.toLocaleString('id-ID'):'Tanya Harga'
