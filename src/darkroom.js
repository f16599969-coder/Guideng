import {cyanotype,printshop} from './printshop.js'
import {sessions} from './observatory.js'

// The three plates are independent of the voyage save. A failed write can
// never erase an existing photograph, a checkpoint or a previous victory.
const magnification=value=>(Math.round(+value.toFixed(4)*10)/10).toFixed(1)+'×'
const labels=['壹','贰','叁']
const memories=[
 '那晚海里的星星，是船开过去才亮的。',
 '第二声汽笛从海里来。第一声，才是白鹭号。',
 '认得这道白斑。去年冬天，它也来过。'
]
const plain=(node,x)=>{if(node.textContent!==x)node.textContent=x}
const frame=(w,h)=>{
 const c=document.createElement('canvas')
 c.width=w;c.height=h;return c
}
const validPicture=j=>typeof j==='string'&&j.length<900000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(j)
const pictureKey=i=>'guideng.1.negative.'+i
function getStock(i){
 try{
   const p=JSON.parse(localStorage.getItem(pictureKey(i)))
   return p&&Number.isInteger(p.score)&&p.score>0&&p.score<=100&&validPicture(p.jpg)&&Number.isFinite(p.zoom)&&p.zoom>0&&p.zoom<4?{...p,i,stored:true}:null
 }catch{return null}
}
function image(url){
 const img=new Image()
 img.src=url
 return img.decode().then(()=>img)
}
const paper=()=>getComputedStyle(document.documentElement).getPropertyValue('--paperScan').trim().replace(/^url\(["']?/,'').replace(/["']?\)$/,'')
// Full frames, even for a sheet mixing horizontal and vertical captures.
// Set by the emulsion ratios. No cropping of the photographer's subjects.
async function triptych(stock,blue=false){
 const [leaf,...images]=await Promise.all([image(paper()).catch(()=>null),...stock.map(s=>image(s.jpg)),document.fonts.ready])
 images.pop()
 const ratios=images.map(i=>i.width/i.height)
 const space=ratios.reduce((a,b)=>a+b,0)
 const height=Math.min(1584,Math.round(3140/space))
 const widths=ratios.map(r=>Math.round(r*height))
 const W=widths.reduce((a,b)=>a+b,0)+284,H=height+598
 const sheet=frame(W,H),g=sheet.getContext('2d',{willReadFrequently:blue})
 g.fillStyle='#efdfbe';g.fillRect(0,0,W,H)
 if(leaf){g.globalAlpha=.87;g.drawImage(leaf,0,0,W,H);g.globalAlpha=1}
 g.imageSmoothingQuality='high'
 const ink=blue?'#102e47':'#302720',faint=blue?'#2d596c':'#765c40',seal='#913b28'
 function line(x,y,w,opacity=1){g.fillStyle=faint;g.globalAlpha=opacity;g.fillRect(x,y,w,2);g.globalAlpha=1}
 function type(str,x,y,sz,font='Harbour Song',fill=ink,align='left',max=0){
   g.fillStyle=fill;g.textAlign=align
   g.font=`${sz}px "${font}", "Harbour Song", serif`
   if(max)g.fillText(str,x,y,max)
   else g.fillText(str,x,y)
 }
 g.strokeStyle=faint;g.lineWidth=2;g.strokeRect(33,33,W-66,H-66)
 type(blue?'雾 岬 港　／　蓝 晒 三 联 照':'雾 岬 港　／　潮 汐 照 相 簿',106,144,57)
 type('拾 柒 号 灯 塔　　 壹 玖 叁 陆 年 · 冬',W-106,144,35,'Harbour Song',faint,'right')
 line(106,199,W-212);line(106,206,W-212,.5)
 let x=106
 for(let i=0;i<3;i++){
   const s=sessions[i],w=widths[i]
   g.drawImage(images[i],x,254,w,height)
   if(blue)cyanotype(g,x,254,w,height)
   g.strokeStyle='#37251d91';g.lineWidth=2;g.strokeRect(x,254,w,height)
   type(labels[i]+'　'+s.name,x,height+342,47,'Harbour Song',ink,'left',w*.51)
   type(s.time,x+w,height+339,48,'Georgia',faint,'right',w*.41)
   type(s.where+'　·　'+s.subject+(stock[i].halo&&i===0?'　／　叠光':''),x,height+404,32,'Harbour Song',faint,'left',w-6)
   x+=w+36
 }
 line(106,H-150,W-212,.67)
 type('三枚底片都洗好了。自由摄影里可以拖动时间、换一片天光。',108,H-80,42,'Harbour Script',ink,'left',W-674)
 g.save();g.translate(W-208,H-107);g.rotate(-.052)
 g.strokeStyle=seal;g.lineWidth=5;g.strokeRect(-86,-37,172,77)
 g.strokeStyle=seal;g.lineWidth=1;g.strokeRect(-80,-31,160,65)
 type('归　灯',0,20,50,'Harbour Song',seal,'center')
 g.restore()
 return sheet.toDataURL('image/jpeg',.963)
}
export function darkroom({$,audio,canvas,station,mode,enter,leave,gentle,load,put}){
 const rack=$('rack'),proof=$('negative'),tray=$('negatives'),cam=$('plateCam'),print=$('printOut')
 const ready=$('readiness'),scale=$('normal'),shutter=$('shutters'),handle=$('footage').firstElementChild
 const stock=Array(3).fill(null)
 const shop=typeof __REWARDED__!=='undefined'&&__REWARDED__?printshop({$,audio,load,put,develop:temporary=>joint(true,temporary)}):null
 let initialized=false,parent='end',active=null,obs=null,part=0,request=false,job=0,displayed=false
 const touches=new Map()
 const salon=$('salon'),strip=$('timeStrip'),stamp=$('filmCode'),scrub=$('filmSlider')
 const stocks=['原光','日出','翠幕','紫帘','风雨'],focus=[11.183,7.27,11.923]
 let openLens=null,mask=false,freshUntil=0
 function wakeLens(){freshUntil=performance.now()+678}
 function hideGlass(v){
   if(mask===v)return
   mask=v;document.body.classList.toggle('glassOnly',mask)
   wakeLens()
 }
 $('clearFrame').onclick=()=>hideGlass(true)
 function personal(x){
   hideGlass(false);$('clearFrame').hidden=!x
   openLens=x;strip.hidden=!x
   cam.classList.toggle('personal',!!x)
 }
 function running(v){
   if(!openLens)return
   wakeLens();openLens.play=v;plain($('filmRun'),v?'定格':'播放')
 }
 function compose(i){
   const q=openLens
   part=i
   obs.start(part,focus[i])
   obs.scale([1.195,1.14,1.53][i])
   q.jump=focus[i];running(false)
   scrub.max=String(sessions[i].length-.01);scrub.value=String(focus[i])
   $('filmPlace').textContent=sessions[i].name+' ›'
   $('filmHour').textContent=stocks[q.sky]+' ›'
   $('fieldName').textContent='自由摄影'
 }
 salon.onclick=()=>{
   if(number()!==3)return
   personal({sky:2,play:false,jump:null});begin(2,false,true)
 }
 $('filmPlace').onclick=()=>{if(openLens){compose((part+1)%3);audio.play('ring',-.28,.39)}}
 $('filmHour').onclick=()=>{
   if(!openLens)return
   const s=openLens
   wakeLens();s.sky=(s.sky+1)%stocks.length
   $('filmHour').textContent=stocks[s.sky]+' ›'
   audio.play('tap',.23,.075)
 }
 $('filmRun').onclick=()=>openLens&&running(!openLens.play)
 scrub.oninput=()=>{if(openLens){running(false);openLens.jump=Number(scrub.value)}}

 const present=()=>proof.open||rack.open
 const number=()=>stock.filter(Boolean).length
 const needed=()=>stock.findIndex(x=>x===null)
 const status=()=>stock.some(q=>q&&!q.stored)?'有底片只保留到关闭页面':'只留每处得分最高的底片'
 function unlock(){if(!load('unlocked'))put('unlocked',true)}
 function escape(){
   personal(null)
   ++job;touches.clear();request=false;displayed=false
   shop?.abort()
   if(rack.open)rack.close()
   if(proof.open)proof.close()
   if(obs?.active)obs.close()
   print.removeAttribute('src');active=null
   $('passage').hidden=true
 }
 function finish(){
   escape();leave(parent)
   audio.play('paper',.15,.81)
 }
 function contemplate(){
   personal(null)
   touches.clear();request=false
   tray.replaceChildren()
   for(let i=0;i<3;i++){
     const b=document.createElement('button'),s=sessions[i],f=stock[i]
     b.dataset.negative=String(i)
     b.innerHTML=`<span class="image ${f?'':'old'}" style="background-position:center ${i*50}%"></span><span class="legend"><b>${s.name}</b><small>${s.time}</small></span><span class="plateIndex">${s.where} · ${s.subject}</span><span class="grade"><em class="${f?'saved':''}">${f?f.score+' 分':'未曝光'}</em><span>${f?'翻 看':'去 拍'}　→</span></span>`
     if(f){
       const img=document.createElement('img')
       img.src=f.jpg;img.alt=''
       b.firstElementChild.append(img)
     }
     b.onclick=()=>f?develop(f,true):begin(i)
     tray.append(b)
   }
   const complete=number()===3
   salon.hidden=!complete
   $('montage').hidden=!complete;$('supply').hidden=complete
   $('rackNote').textContent=complete?'信上说，等我回去。天亮的时候，我把海也带回了家。':'在熄灯之前，我又去了三个地方。把这片海拍下来，带回去给小满看。'
   $('clips').textContent=number()+' / 3　'+(innerWidth<430?'已拍':status())
   $('supply').textContent=stock.some(q=>q&&!q.stored)?'仅本次有效':'玻璃底片　·　叁枚'
   if(proof.open)proof.close()
   print.removeAttribute('src');active=null
   if(!rack.open)rack.showModal()
   rack.scrollTop=0
 }
 function open(){
   parent=mode()
   if(!['end','title'].includes(parent))return
   if(!initialized){
     for(let i=0;i<3;i++)stock[i]=getStock(i)
     initialized=true
   }
   audio.open();audio.play('paper',.168,.93)
   contemplate()
 }
 async function begin(i,repeat=false,custom=false){
   if(!Number.isInteger(i)||i<0||i>2)return
   const token=++job
   request=false;touches.clear()
   if(proof.open)proof.close()
   if(rack.open)rack.close()
   print.removeAttribute('src');active=null
   if(!obs){
    $('passageText').textContent='架起相机　·　装入玻璃底片'
    $('passage').hidden=false
    enter(false)
   }
   audio.open();audio.observe()
   try{
    if(!obs)obs=await station()
    if(job!==token)return
    const focus=repeat?obs.lens.zoom:1
    part=i
    if(custom)compose(i)
    else{
      personal(null)
      obs.start(i,repeat?[7.41,3.12,6.566][i]:0)
      obs.scale(focus)
    }
    displayed=true
    // Keep the lightproof slide in place until a real frame has reached
    // the display. The rack may have been opened before the sea was ready.
    if($('passage').hidden)enter(true)
    const s=sessions[i]
    if(!custom)$('fieldName').textContent=labels[i]+'　'+s.name+'　·　'+s.time
    $('filmBrief').textContent=s.brief
    $('filmNote').textContent=s.note
    $('filmNote').style.opacity='1'
    $('filmNote').hidden=false
    cam.classList.remove('ready')
    audio.play('photo',-.36,.381)
   }catch(e){
    if(token!==job)return
    console.warn('相机未装好',e)
    $('passage').hidden=true
    leave(parent);contemplate()
    $('rackNote').textContent='底片没装好。请重新选择机位，或收起相簿后重试。'
   }
 }
 function develop(item,revisit=false){
   const i=item.i,s=sessions[i],group=i===3,good=item.score>0,ended=needed()===-1
   if(rack.open)rack.close()
   active=item
   proof.dataset.result=String(good)
   $('registration').textContent=group?'雾 岬 港　／　拾 柒 号':s.where+'　／　玻璃底片 '+labels[i]
   print.src=item.original||item.jpg
   $('printName').textContent=group?'归灯':s.name+'　·　'+s.subject+(item.halo?'　✦':'')
   $('printDate').textContent=group?'1936　·　XI　·　18':s.time+'　'+magnification(item.zoom)
   if(group){
    $('exposure').textContent=item.blue?'蓝晒三联照　·　'+(item.temporary?'仅本次有效':'雾岬港'):'三处海岸　·　合印一张'
    $('envelope').textContent='给小满，也给每一个在岸上等船的人。'
   }else{
    const stored=stock[i]===item
    $('exposure').textContent=good?item.score+' 分　·　'+(stored?item.stored?revisit?'相簿留存':'收入相簿':'本页暂存，关闭后失效':'相簿保留较高分'):'未拍全　·　底片未收入相簿'
    $('envelope').textContent=good?item.halo?'叠光。两道海浪相遇的地方，亮起一把碎银。':memories[i]:item.tip+'。'
   }
   const ink=$('processInk')
   ink.hidden=!group
   ink.textContent=item.blue?'原色':'蓝晒'
   if(group&&shop&&!item.blue)shop.update()
   $('exportShot').hidden=!!window.tap
   $('exportShot').textContent=group?'保存三联照':'保存照片'
   $('retake').hidden=group
   $('retake').textContent=good?'重拍':'再试一次'
   $('turnSheet').textContent=group?'收好':!good?'回相簿':ended?'印出三联照':'下一处'
   if(item.salon){
      $('registration').textContent='自由摄影　／　'+s.where
      $('printName').textContent=s.name+'　·　'+stocks[item.sky]
      $('printDate').textContent=item.elapsed.toFixed(2)+' s　'+magnification(item.zoom)
      $('exposure').textContent='自由取景　·　'+(window.tap?'可截图留念':'可另存原片')
      $('envelope').textContent='原来的三枚底片与成绩保留。'
      $('retake').textContent='继续取景';$('turnSheet').textContent='收好'
   }
   if(!proof.open)proof.showModal()
   proof.scrollTop=0
   if(!gentle()&&!revisit)$('lamina').animate([{opacity:.34,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}],{duration:369,easing:'ease-out'})
 }

 function expose(){
   if(!displayed||!obs?.active||present()||request||!$('passage').hidden)return
   request=true
   audio.play('photo',.138,.936)
 }
 function printFrame(q){
   request=false
   // Copy the presented WebGL buffer in the rendering callback before the
   // browser clears it. Only the sensor image enters the output.
   const w=canvas.width,h=canvas.height,long=Math.max(w,h)
   const factor=Math.min(1,(openLens?3072:1860)/long)
   const c=frame(Math.round(w*factor),Math.round(h*factor))
   const g=c.getContext('2d',{alpha:false})
   g.imageSmoothingQuality='high'
   g.drawImage(canvas,0,0,c.width,c.height)
   const original=c.toDataURL('image/jpeg',.958)
   const i=q.part
   const item={i,zoom:+q.zoom.toFixed(4),score:q.good?q.score:0,halo:q.halo===true,tip:q.tip,stored:false,original}
   if(openLens){
     hideGlass(false);running(false)
     develop({...item,salon:true,score:1,sky:openLens.sky,elapsed:q.progress*sessions[i].length})
     return
   }
   if(q.good&&(!stock[i]||stock[i].score<item.score||stock[i].score===item.score&&(!stock[i].halo||item.halo))){
    const sm=Math.min(1,1480/Math.max(c.width,c.height))
    const miniature=frame(Math.round(c.width*sm),Math.round(c.height*sm))
    const ctx=miniature.getContext('2d',{alpha:false})
    ctx.imageSmoothingQuality='high'
    ctx.drawImage(c,0,0,miniature.width,miniature.height)
    for(const quantizer of [.905,.818,.68]){
      item.jpg=miniature.toDataURL('image/jpeg',quantizer)
      if(item.jpg.length>=880000)continue
      try{
        localStorage.setItem(pictureKey(i),JSON.stringify({jpg:item.jpg,zoom:item.zoom,score:item.score,halo:item.halo}))
        item.stored=true
        break
      }catch{}
    }
    stock[i]=item
   }
   develop(item)
   if(stock[i]===item)delete stock[i].original
 }
 function render(dt,run){
   if(!displayed||!obs?.active)return
   if(openLens&&!openLens.play&&!request&&openLens.jump==null&&dt>0&&performance.now()>freshUntil&&$('passage').hidden){
     // A developed, still exposure is already on the canvas. Keep input
     // hot, and let the GPU rest until the grip or lighting changes.
     if(openLens.w===canvas.width&&openLens.h===canvas.height)return
   }
   if(openLens){openLens.w=canvas.width;openLens.h=canvas.height}
   const q=obs.frame(request?0:dt,gentle(),openLens)
   for(const event of obs.sounds.splice(0))audio.spot(...event)
   run(obs.audio)
   if(!$('passage').hidden){
     const token=job
     requestAnimationFrame(()=>{
      if(job===token&&displayed&&!$('passage').hidden){
        $('passage').hidden=true
        enter(true)
      }
     })
   }
   const ratio=magnification(q.zoom)
   plain(scale,ratio)
   const tight=innerWidth>innerHeight&&(innerWidth<=960||innerHeight<=520)
   if(openLens){
     if(!request&&openLens.play)scrub.value=String(q.progress*sessions[part].length)
     const mark=q.progress*sessions[part].length
     plain(stamp,mark.toFixed(2)+' s')
   }
   const nudge=part===0&&q.phase<3.05&&tight
   plain(ready,nudge?'轻点船边，试试蓝光':q.tip)
   cam.classList.toggle('ready',!!openLens||q.good)
   shutter.style.opacity=openLens&&!openLens.play?'0':q.fade.toFixed(3)
   handle.style.transform=`scaleX(${q.progress.toFixed(4)})`
   $('filmNote').style.opacity=q.progress<.316&&!q.good?'1':'0'
   if(request){
     try{printFrame(q)}
     catch(e){console.warn('快门故障',e);request=false;contemplate();$('rackNote').textContent='相机曝光失败，请在设置里降低画质后重试。'}
   }
 }
 async function joint(blue=false,temporary=false){
   if(number()!==3)return
   const token=++job
   const a=$('montage'),b=$('turnSheet')
   a.disabled=b.disabled=$('processInk').disabled=true
   try{
    const jpg=await triptych(stock,blue)
    if(token!==job)return
    develop({score:1,i:3,jpg,blue,temporary})
    audio.play('paper',-.061,.953)
   }catch(e){
    console.warn('冲印故障',e)
    if(token!==job)return
    contemplate()
    $('rackNote').textContent='底片损坏，无法合印。请重拍空白的那张。'
   }finally{a.disabled=b.disabled=$('processInk').disabled=false}
 }
 $('fieldTrip').onclick=$('bonus').onclick=open
 $('closeRack').onclick=finish
 rack.oncancel=e=>{e.preventDefault();finish()}
 $('sheets').onclick=$('backNegative').onclick=()=>{++job;audio.play('paper',-.261,.749);contemplate()}
 proof.oncancel=e=>{e.preventDefault();$('backNegative').click()}
 $('normal').onclick=()=>{wakeLens();obs?.home()}
 function zoom(multiplier){wakeLens();if(obs)obs.scale(obs.lens.zoom*multiplier)}
 $('closer').onclick=()=>zoom(1.75)
 $('wider').onclick=()=>zoom(1/1.75)
 $('secondLook').onclick=()=>begin(part,true)
 $('retake').onclick=()=>{
   if(active?.salon){proof.close();active=null;print.removeAttribute('src');return}
   if(active)begin(active.i,displayed&&active.i===part)
 }
 $('expose').onclick=expose
 $('montage').onclick=()=>joint()
 $('processInk').onclick=()=>{
   if(active?.i!==3)return
   if(active.blue)joint()
   else if(shop)shop.invite()
   else joint(true)
 }
 $('exportShot').onclick=()=>{
   if(!active||window.tap)return
   const a=document.createElement('a')
   a.href=print.src
   a.download='归灯·'+(active.i===3?active.blue?'蓝晒三联照':'潮汐照相簿':sessions[active.i].name)+'-雾岬港.jpg'
   a.click()
 }
 $('turnSheet').onclick=()=>{
   if(!active)return
   if(active.salon||active.i===3||!active.score){$('backNegative').click();return}
   const i=needed()
   if(i<0)joint()
   else begin(i)
 }
 function key(e){
    if(!displayed||e.repeat)return
    if(openLens&&e.code==='KeyF'){e.preventDefault();hideGlass(!mask);return}
    if(mask&&e.key==='Escape'){e.preventDefault();hideGlass(false);return}
    if(openLens&&e.code==='KeyL'){e.preventDefault();$('filmHour').click();return}
    if(openLens&&e.code==='KeyK'){e.preventDefault();$('filmRun').click();return}
    if(openLens&&e.code==='KeyJ'){e.preventDefault();$('filmPlace').click();return}
    if(openLens&&e.key.startsWith('Arrow')){
      e.preventDefault();running(false)
      scrub.value=String(+scrub.value+(['ArrowLeft','ArrowDown'].includes(e.key)?-.04:.04));scrub.oninput();return
    }
    const command=({Escape:'sheets',Space:'expose',KeyP:'expose',KeyR:'normal',Equal:'closer',NumpadAdd:'closer',Minus:'wider',NumpadSubtract:'wider'})[e.code]
    if(command){e.preventDefault();$(command).click()}
 }
 function dist(){
    const [a,b]=touches.values()
    return b?Math.max(3,Math.hypot(a.x-b.x,a.y-b.y)):0
 }
 function down(e){
    if(!displayed||e.button>0||!obs)return
    canvas.setPointerCapture(e.pointerId)
    const x=e.clientX,y=e.clientY
    touches.set(e.pointerId,{x,y,dist:0})
    if(touches.size>1)for(const item of touches.values())item.dist=100
 }
 function move(e){
    const a=touches.get(e.pointerId)
    if(!a||!obs)return
    wakeLens()
    const old=dist(),dx=e.clientX-a.x,dy=e.clientY-a.y
    a.x=e.clientX;a.y=e.clientY;a.dist+=Math.hypot(dx,dy)
    if(old)zoom(dist()/old)
    else obs.drag(dx,dy)
 }
 function up(e,abort){
   const a=touches.get(e.pointerId)
   if(a&&!abort&&a.dist<7){
     wakeLens()
     if(mask)hideGlass(false)
     else if(!openLens||openLens.play)obs?.water(a.x,a.y)
   }
   touches.delete(e.pointerId)
 }
 return {open,finish,unlock,escape,render,key,down,move,up,zoom,blur:()=>touches.clear(),get resting(){return !!openLens&&!openLens.play&&!request&&openLens.jump==null&&performance.now()>freshUntil},get busy(){return !!shop?.busy},get visible(){return present()},get study(){return obs},get scene(){return displayed},get count(){return number()}}
}
