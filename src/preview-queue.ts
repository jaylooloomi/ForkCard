/** Serial, last-request-wins preview transaction. Rendered state changes
 * only after the latest complete candidate commits. A superseded request
 * may finish downloading but cannot change the UI or report an error. */
export type PreviewRequest<T> = { readonly id:number; readonly selection:T }
export type PreviewHandlers<T extends object,R> = {
 loading:(request:PreviewRequest<T>)=>void
 prepare:(request:PreviewRequest<T>,current:()=>boolean)=>Promise<R|null>
 commit:(candidate:R,request:PreviewRequest<T>)=>void
 discard:(candidate:R)=>void
 failed:(error:unknown,request:PreviewRequest<T>)=>void
}
export function createLatestPreviewQueue<T extends object,R>(handlers:PreviewHandlers<T,R>){
 let counter=0, pending:PreviewRequest<T>|null=null, active:Promise<void>|null=null,closed=false
 async function drain(){
   while(pending&&!closed){
     const job=pending;pending=null
     const current=()=>!closed&&job.id===counter
     let candidate:R|null=null
     try{
       candidate=await handlers.prepare(job,current)
       if(!current()){if(candidate!==null)handlers.discard(candidate);continue}
       if(candidate===null)throw Error('Preview unavailable')
       handlers.commit(candidate,job);candidate=null
     }catch(error){
       if(candidate!==null)handlers.discard(candidate)
       if(current())handlers.failed(error,job)
     }
   }
 }
 function start(){
   if(active||closed)return
   active=drain().finally(()=>{active=null;if(pending&&!closed)start()})
 }
 return {
   request(selection:T){
     if(closed)return
     // Capture all independent axes from this click. Never read a mutable
     // shared selection after awaiting an import or renderer preparation.
     const job={id:++counter,selection:{...selection} as T}
     pending=job;handlers.loading(job);start()
   },
   close(){closed=true;counter++;pending=null},
   async idle(){while(active)await active}
 }
}
