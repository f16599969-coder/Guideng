import {laneName} from './chartroom.js'
import {asset} from './workshop.js'
import {clamp,QUAY,END,PILOT} from './mechanism.js'

// One exposed plate per voyage, independent of the small JSON checkpoint.
// A frame is copied before WebGL presents. There is no screenshot of the
// browser, the HUD, the user's desktop or any other origin here.
export function album({$,starlight,audio,canvas,load,waybill,gentle,chart,shown,confess}){
 const dialog=$('archive'),tabs=$('archiveTabs'),leaves=['verso','recto','plotted'].map($)
 const stage=$('souvenir'),save=$('keepPrint')
 const stamp=$('postPrint'),photo=$('memory')
 stamp.src=asset('plate3.webp')
 const stock=/^(data:image\/jpeg;base64,)[A-Za-z0-9+/]+=*$/
 let exposed=false,request=false,armed=false,quiet=false,book=null,side=0,active=null,last=-99
 const firstLight=.169,lastLight=1.53
 const key=s=>'print.'+waybill(s)
 const identify=s=>String(s.departed??'study')+'-'+s.seed
 const onDisk=s=>{
   const data=load(key(s))
   return data?.id===identify(s)&&typeof data.jpg==='string'&&data.jpg.length<1700000&&stock.test(data.jpg)?data:null
 }
 function begin(s){
    const saved=s.part===PILOT&&s.pilot>40?onDisk(s):null
    exposed=!!saved
    request=false;armed=false;quiet=false;last=-99
    $('photograph').removeAttribute('data-fire')
    if(active&&active.id!==identify(s))active=null
    if(saved&&!active)active=saved
    if(!active?.meteor&&s.part===PILOT&&s.polar&&s.armed===true&&Number.isFinite(s.november)&&s.pilot<1.53+s.november){
      armed=request=true
    }
    $('photograph').disabled=!!active?.meteor
    $('photograph').lastElementChild.textContent=active?.meteor?'流星入镜':active?.manual?'已拍好 · 重拍':'拍下归航'
 }
 function press(){
   const s=shown()
   if(!s||s.part!==PILOT||s.pilot<45.73||s.pilot>52.42||request||active?.meteor)return
   const age=s.pilot-s.november
   const upgrade=s.polar&&s.november!=null&&age<=lastLight
   if(s.seconds-last<.446&&!upgrade)return
   request=true;last=s.seconds
   // A deliberate early press cocks the shutter. Only score an actual
   // plate, exposed during the bright part of the arc.
   armed=upgrade&&age<firstLight
   if(armed){s.armed=true;confess()}
 }
 $('photograph').onclick=press
 function take(s,manual){
    const c=document.createElement('canvas')
    const factor=Math.min(1,1650/Math.max(canvas.width,canvas.height))
    c.width=Math.max(1,Math.round(canvas.width*factor));c.height=Math.max(1,Math.round(canvas.height*factor))
    const ctx=c.getContext('2d',{alpha:false})
    ctx.imageSmoothingQuality='high';ctx.drawImage(canvas,0,0,c.width,c.height)
    const meteor=s.polar&&manual&&s.november!=null&&s.pilot>=s.november+firstLight&&s.pilot<=s.november+lastLight
    const card={id:identify(s),meteor:!!meteor,seconds:+s.seconds.toFixed(1),pilot:+s.pilot.toFixed(1),manual,img:c}
    active=card;exposed=true
    // A late asynchronous encode may not replace a newer photograph.
    const dest='guideng.1.'+key(s)
    const write=(paper,quality)=>{
      paper.toBlob(blob=>{
        if(!blob||active!==card)return
        const read=new FileReader()
        read.onload=()=>{
          if(active!==card)return
          const {img,...entry}=card,jpg=String(read.result)
          if(entry.meteor&&jpg.length<=912000)starlight.keep(s.seed,{...entry,jpg})
          try{
            if(jpg.length<=912000){
              localStorage.setItem(dest,JSON.stringify({...entry,jpg}))
              return
            }
          }catch(e){if(e.name!=='QuotaExceededError')return}
          // Leave earlier trips and the three plate negatives intact.
          // On a crowded origin shrink only this print. Retain the
          // original in memory for a full-size export this session.
          if(quality<.8)return
          const small=document.createElement('canvas')
          small.width=Math.max(1,Math.round(c.width*.625))
          small.height=Math.max(1,Math.round(c.height*.625))
          const g=small.getContext('2d',{alpha:false})
          g.imageSmoothingQuality='high'
          g.drawImage(c,0,0,small.width,small.height)
          write(small,.761)
        }
        read.readAsDataURL(blob)
      },'image/jpeg',quality)
    }
    write(c,.905)
    if(manual){
      audio.play('photo',.16,.741)
      $('photograph').lastElementChild.textContent=meteor?'流星入镜':'已拍好 · 重拍'
      $('photograph').disabled=!!meteor
      const e=$('photograph')
      if(!gentle())e.animate([{transform:'scale(.941)',color:'#e38b3b'},{transform:'scale(1)'}],{duration:304})
    }
 }
 function develop(s){
   if(quiet||s.part!==PILOT)return
   if(s.pilot>52.42){
     if(!$('photograph').hidden)$('photograph').hidden=true
   }else if($('photograph').hidden)$('photograph').hidden=false
   if(s.november!=null&&!active?.meteor){
     const camera=$('photograph'),b=camera.lastElementChild,age=s.pilot-s.november
     const level=age<firstLight?'ready':age<=lastLight?'release':'normal'
     const call=armed?'快门待发':level==='ready'?'等流星入镜':level==='release'?'捕捉流星':active?.manual?'已拍好 · 重拍':'拍下归航'
     if(camera.dataset.fire!==level)camera.dataset.fire=level
     if(b.textContent!==call)b.textContent=call
     if(armed&&age<.329)return
   }
   if(!request&&(exposed||s.pilot<43.1))return
   try{take(s,request)}catch{quiet=true}
   if(request)$('photograph').removeAttribute('data-fire')
   if(s.armed){delete s.armed;confess()}
   armed=false;request=false
 }
 function seconds(s){
  const n=Math.max(0,Math.floor(s))
  return String(Math.floor(n/60)).padStart(2,'0')+'′ '+String(n%60).padStart(2,'0')+'″'
 }
 function update(next,animate=true){
   const delta=next-side
   side=clamp(next,0,2)
   for(const n of tabs.children)n.setAttribute('aria-selected',String(+n.dataset.side===side))
   for(let i=0;i<3;i++)leaves[i].hidden=i!==side
   dialog.dataset.open=String(side)
   const hasPhoto=!!book.photo
   $('postalNote').textContent=[
     book.s.polar?'北光夜航　·　'+laneName(book.s.lane)+'　·　十七栈桥':'十一月十八日　零点十七分　·　十七栈桥',
     hasPhoto?(book.photo.meteor?'星迹底片':book.photo.manual?'亲手拍摄':'值班室留影')+'　·　引航后 '+seconds(Number.isFinite(book.s.underway)?book.photo.seconds-book.s.underway:book.photo.pilot):'旧版画　·　此航次未留影',
     '实航 '+seconds(book.s.splits[6]??book.s.seconds)+'　·　误判 '+(book.s.misses||0)+'　·　打滑 '+(book.s.slips||0)+'　·　提示 '+book.s.hints
   ][side]
   save.hidden=side===0||side===1&&!hasPhoto||!!window.tap
   save.textContent=side===2?'保存海图':'保存照片'
   if(animate){
    audio.play('paper',delta>0?.221:-.22,.632)
    if(!gentle())stage.animate([{transform:'rotateY('+(delta>0?-34:34)+'deg)',opacity:.31},{transform:'rotateY(0)',opacity:1}],{duration:263,easing:'cubic-bezier(.23,.63,.44,1)'})
   }
 }
 function open(s,which=0){
   if(dialog.open||s.part!==END||!shown())return
   const view=active?.id===identify(s)?active:onDisk(s)
   book={s,photo:view}
   const src=view?.img?.toDataURL('image/jpeg',.94)??view?.jpg??asset('etching.webp')
   photo.onload=()=>photo.classList.toggle('portrait',photo.naturalHeight>photo.naturalWidth)
   photo.src=src
   if(view)photo.alt='本次归航照'
   else photo.alt='雾岬港旧版画'
   $('printCode').textContent=(!view?'港务旧藏':view.meteor?'流星入镜':view.manual?'亲手拍摄':'值班室留影')+'　·　Nº 17'
   $('memoryCaption').firstElementChild.textContent=s.polar?'北 光 夜 航　·　'+laneName(s.lane):'雾 岬 港　　·　　白 鹭 号'
   const c=$('actChart')
   c.getContext('2d').drawImage(chart(),0,0,c.width,c.height)
   $('endorse').textContent=s.polar?'北光夜航　应灯 '+[1,2,4].filter(q=>q&s.echoes).length+' / 3':s.lane?laneName(s.lane)+'　'+(s.flukes?'白斑鲸伴航':s.lane>0?'船尾泛蓝':'随船交付'):'白鹭号　随船交付'
   $('family').textContent=view?.meteor?'我看见你闪了两下灯。然后，一颗星从天上落了下来。':s.heldSeconds>=5.35?'过礁的时候，船停了一阵。等你的灯照回窗上，我才敢松开手。':s.polar&&s.signalled==='keeper'?'天上极光亮了半宿。我只盼着你那两下灯。':s.signalled==='keeper'?'塔灯眨了两下。他说，四十九个人，到家了。':'他说，四十九个人，到家了。'
   s.read=true;confess()
   $('openLetter').textContent='翻看回信'
   audio.play('paper',.23,.881)
   update(which,false)
   dialog.showModal()
   $('fold').focus({preventScroll:true})
   if(!gentle())stage.animate([{opacity:.11,transform:'translateY(20px) rotate(-2deg)'},{opacity:1,transform:'translateY(0) rotate(0deg)'}],{duration:372,easing:'cubic-bezier(.23,.69,.23,1)'})
 }
 function close(){
   if(!dialog.open)return
   dialog.close();audio.play('paper',-.227,.683)
   book=null
   photo.removeAttribute('src')
 }
 tabs.onclick=e=>{const n=e.target.closest('[data-side]');if(n)update(+n.dataset.side)}
 dialog.onkeydown=e=>{
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
     const next=side+(e.key==='ArrowRight'?1:-1)
     if(next>=0&&next<=2){update(next);tabs.children[next].focus({preventScroll:true})}
     e.preventDefault();e.stopPropagation()
   }
 }
 dialog.oncancel=e=>{e.preventDefault();close()}
 $('fold').onclick=close
 dialog.onclick=e=>{if(e.target===dialog)close()}
 save.onclick=()=>{
   if(!book||!side||window.tap)return
   const a=document.createElement('a'),isMap=side===2
   let data
   if(isMap)data=$('actChart').toDataURL('image/jpeg',.964)
   else if(book.photo)data=book.photo.img?.toDataURL('image/jpeg',.946)??book.photo.jpg
   if(!data)return
   a.href=data
   a.download='归灯·'+(isMap?'雾岬港引航图':'白鹭号归航')+'-'+(book.s.seed||'19361118')+'.jpg'
   document.body.append(a);a.click();a.remove()
   audio.play('ring',.316,.42)
 }
 return {open,close,begin,develop,press,get visible(){return dialog.open}}
}