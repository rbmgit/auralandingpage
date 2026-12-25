import type {Snapshot} from './catalog-data.ts'
export const refreshMs=300_000
export type Cached={snapshot:Snapshot;checkedAt:number;stale:boolean}
type Dependencies={
 fallback:Snapshot;
 clock?:()=>number;
 read:()=>Promise<Snapshot|undefined>;
 edgeGet?:()=>Promise<Cached|undefined>;
 edgePut?:(value:Cached)=>Promise<void>;
 edgeDelete?:()=>Promise<void>;
 onError?:()=>void;
}
export function createCatalogReader(d:Dependencies){
 let memory:Cached|undefined
 return {
  async get():Promise<Cached>{
   const now=(d.clock||Date.now)()
   if(memory&&now-memory.checkedAt<refreshMs)return memory
   let previous=memory
   try{const edge=await d.edgeGet?.();if(edge){if(!previous||edge.checkedAt>previous.checkedAt)previous=edge;if(now-edge.checkedAt<refreshMs){memory=edge;return edge}}}catch{}
   let result:Cached
   try{
    const snapshot=await d.read()
    if(snapshot&&(!snapshot.version||!Array.isArray(snapshot.products)||!Array.isArray(snapshot.cats)))throw Error('invalid snapshot')
    result={snapshot:snapshot||previous?.snapshot||d.fallback,checkedAt:now,stale:!snapshot}
   }catch{d.onError?.();result={snapshot:previous?.snapshot||d.fallback,checkedAt:now,stale:true}}
   memory=result
   try{await d.edgePut?.(result)}catch{}
   return result
  },
  async invalidate(){memory=undefined;try{await d.edgeDelete?.()}catch{}}
 }
}
