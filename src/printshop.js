// Local analog print. The voyage, three exposures and normal print are
// always available. Only the separate host build offers a bonus cyanotype.
export function cyanotype(g,x,y,w,h){
 const bitmap=g.getImageData(x,y,w,h),buf=bitmap.data
 const clamp=a=>Math.max(0,Math.min(1,a))
 const ink=[6,39,70],mid=[42,105,139],leaf=[246,236,199]
 const lookup=new Uint8Array(256*3)
 for(let i=0;i<256;i++){
   const t=clamp((i-4)/232),a=clamp(t/.392),b=clamp((t-.392)/.608)
   for(let k=0;k<3;k++)lookup[i*3+k]=ink[k]+(mid[k]-ink[k])*a+(leaf[k]-mid[k])*b
 }
 for(let j=0;j<h;j++){
   const cut=1.41*Math.sin(j*.049)+.98*Math.sin(j*.187)
   for(let i=0;i<w;i++){
    const k=(j*w+i)*4
    const Y=Math.min(255,Math.max(0,Math.round(.161*buf[k]+.669*buf[k+1]+.17*buf[k+2]+2)))
    const edge=Math.min(i+cut,w-i-cut,j,h-j)
    const border=clamp((edge-1.2)*.44)
    for(let l=0;l<3;l++)buf[k+l]=leaf[l]+border*(lookup[Y*3+l]-leaf[l])
   }
 }
 g.putImageData(bitmap,x,y)
}

export function printshop({$,audio,load,put,develop}){
 let pending=null,instance=null,watch=null,alarm=0,request=0,blocked=false
 const overlay=$('etchOffer'),agree=$('agreeInk'),cancel=$('leaveInk'),message=$('etchState')
 const accepted=()=>load('blueprint',false)===true
 function settle(job,outcome){
   if(job!==pending||!job)return
   const success=outcome==='ok'
   pending=null;clearTimeout(alarm)
   agree.disabled=cancel.disabled=false
   if(!document.hidden)audio.wake()
   if(success){
    const stored=put('blueprint',true)
    overlay.close();develop(!stored)
   }else{
    message.textContent=outcome==='early'?'视频提前关闭。普通三联照仍可使用。':'暂时无法播放，请稍后再试。普通三联照仍可使用。'
    if(blocked)agree.hidden=true
    cancel.textContent='返回'
   }
 }
 function fail(job){settle(job,'fault')}
 function create(){
   const api=window.tap
   if(instance)return instance
   const ad=api.createRewardedVideoAd({orientation:innerWidth>innerHeight?'landscape':'portrait'})
   if(!ad||typeof ad.onClose!=='function'||typeof ad.show!=='function')throw Error('Video unavailable')
   ad.onClose(res=>{
     if(pending?.stage==='show')settle(pending,res?.isEnded===true?'ok':'early')
   })
   ad.onError?.(e=>{
     if(pending)fail(pending)
   })
   instance=ad
   return instance
 }
 function limit(job,ms){
   clearTimeout(alarm)
   alarm=setTimeout(()=>{
    if(pending===job){
      // Quarantine a host that lost its close event. Never let an old
      // close event grant an unrelated future request.
      blocked=true;fail(job)
    }
   },ms)
 }
 async function play(){
   if(blocked||pending||accepted()||!overlay.open||!eligible())return
   const job=pending={id:++request,stage:'load'}
   message.textContent='正在准备视频…'
   agree.disabled=true
   audio.sleep()
   limit(job,12500)
   try{
     const ad=create()
     if(pending!==job)return
     if(typeof ad.load==='function')await ad.load()
     if(pending!==job||!overlay.open)return
     if(document.hidden){fail(job);return}
     job.stage='show'
     cancel.disabled=true
     limit(job,165000)
     message.textContent='请在播放器内关闭视频。'
     await ad.show()
     // Success of show() only reports presentation. Grant exclusively
     // from a complete onClose event. No retries or timers can grant.
   }catch{fail(job)}
 }
 function cancelRequest(){
   if(pending?.stage==='show')return
   if(pending)fail(pending)
   if(overlay.open)overlay.close()
 }
 function eligible(){return performance.now()>=63000&&load('unlocked')===true}
 function supported(){return typeof window.tap?.createRewardedVideoAd==='function'}
 function update(){
   const button=$('processInk')
   if(accepted())return
   button.hidden=!supported()||!eligible()||blocked
   if(button.hidden&&supported()&&!blocked){
    clearTimeout(watch)
    const wait=63000-performance.now()
    if(wait>=0)watch=setTimeout(()=>{
       if($('negative').open&&!$('retake').hidden)return
       if($('negative').open&&eligible()&&!blocked)button.hidden=false
    },wait+125)
   }
   button.textContent='视频广告 · 蓝晒'
 }
 function invite(){
   if(accepted())return develop(false)
   if(!supported()||!eligible()||blocked||pending)return
   cancel.textContent='不用了'
   message.textContent='只改变合印样式，不影响原照和通关。'
   overlay.showModal();cancel.focus({preventScroll:true})
 }
 agree.onclick=play
 cancel.onclick=cancelRequest
 overlay.oncancel=e=>{e.preventDefault();cancelRequest()}
 function abort(){
   if(pending){blocked=true;pending=null}
   if(overlay.open)overlay.close()
   clearTimeout(alarm);clearTimeout(watch)
 }
 return {update,invite,accepted,abort,get busy(){return !!pending}}
}
