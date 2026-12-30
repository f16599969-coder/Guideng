import {laneName} from './chartroom.js'
import {prng} from './mechanism.js'

// The oldest exposed glass in each of three named drawers. Independent
// of the rotating voyage checkpoints. No network or player identifiers.
const ids=[81011,81012,81013]
const jpeg=a=>typeof a==='string'&&a.length<1700000&&/^data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*$/.test(a)
function cabinet(){
 return new Promise(resolve=>{
   let done=false
   const finish=result=>{
     if(done){result?.close();return}
     done=true;clearTimeout(timeout);resolve(result)
   }
   const timeout=setTimeout(()=>finish(null),2750)
   try{
     const q=indexedDB.open('guideng.nightglass',1)
     q.onupgradeneeded=()=>q.result.createObjectStore('plates')
     q.onblocked=q.onerror=()=>finish(null)
     q.onsuccess=()=>{q.result.onversionchange=()=>q.result.close();finish(q.result)}
   }catch{finish(null)}
 })
}
function glass(db,id,src){
 // Atomically reserve the first plate even if two tabs see a meteor.
 return new Promise(resolve=>{
   if(!db)return resolve(null)
   try{
     const tx=db.transaction('plates',src?'readwrite':'readonly')
     let data
     const store=tx.objectStore('plates'),read=store.get(id)
     read.onsuccess=()=>{
       data=read.result
       if(src&&!jpeg(data)){data=src;store.put(src,id)}
     }
     tx.oncomplete=()=>resolve(data)
     tx.onabort=tx.onerror=()=>resolve(null)
   }catch{resolve(null)}
 })
}
const numeral=['I','II','III']
async function broadside(views){
 await Promise.all(['50px "Harbour Script"','73px "Harbour Song"'].map(font=>document.fonts.load(font,'海').catch(()=>{})))
 const photos=await Promise.all(views.map(async src=>{const i=new Image();i.src=src;await i.decode();return i}))
 const canvas=document.createElement('canvas'),w=1590,h=3240
 canvas.width=w;canvas.height=h
 const g=canvas.getContext('2d',{alpha:false,willReadFrequently:true})
 const rng=prng(18111936)
 const paper=g.createLinearGradient(123,0,1180,h)
 paper.addColorStop(0,'#132f31');paper.addColorStop(.32,'#122528');paper.addColorStop(1,'#0a191f')
 g.fillStyle=paper;g.fillRect(0,0,w,h)
 for(let n=0;n<48000;n++){
   const x=rng()*w,y=rng()*h
   g.fillStyle=n%3?'#eee7ad0c':'#07121914'
   g.fillRect(x,y,1+rng()*4,1+rng()*2)
 }
 const gold='#e3c793',mist='#b7d8c9'
 function rule(x,y,width,tint='#afac85',d=1){g.fillStyle=tint;g.fillRect(x,y,width,d)}
 function letters(s,x,y,f,tint=gold,align='left',face='"Harbour Song",SimSun,serif'){
   g.textAlign=align;g.font=f+'px '+face;g.fillStyle=tint;g.fillText(s,x,y)
 }
 g.lineWidth=2;g.strokeStyle='#a69770';g.strokeRect(28,28,w-56,h-56);g.strokeStyle='#626f62';g.strokeRect(38,38,w-76,h-76)
 for(const [x,y] of [[39,39],[39,h-39],[w-39,39],[w-39,h-39]]){
   g.save();g.translate(x,y);g.rotate(.7854);g.fillStyle=gold;g.fillRect(-8,-8,16,16);g.restore()
 }
 letters('三 海 同 星',94,153,73)
 letters('雾 岬 港　　 航 海 底 片　　 之 十 七',97,222,28,mist)
 letters('THE  LAST  FERRY',w-98,141,33,gold,'right','Georgia')
 letters('18   XI   1936',w-98,209,30,mist,'right','Georgia')
 const pts=[[590,179],[703,147],[809,150],[892,111],[956,186],[887,215],[809,150]]
 g.strokeStyle='#c9d5ad6e';g.beginPath()
 for(const [x,y] of pts)g.lineTo(x,y)
 g.stroke()
 for(const [x,y] of pts){
   const r=3+rng()*5
   g.fillStyle='#ebdba7';g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()
   rule(x-2*r,y,r*4);rule(x,y-2*r,1,'#afac85',4*r)
 }
 g.imageSmoothingQuality='high'
 for(let i=0;i<3;i++){
   const y=291+940*i,ph=photos[i],sw=ph.naturalWidth,sh=ph.naturalHeight
   const x=91,pw=w-2*x,hh=792
   const scale=Math.min(pw/sw,hh/sh)
   g.fillStyle='#041117';g.fillRect(x,y,pw,hh)
   g.strokeStyle='#776e53';g.lineWidth=2;g.strokeRect(x-6,y-6,pw+12,hh+12)
   g.drawImage(ph,x+(pw-sw*scale)/2,y+(hh-sh*scale)/2,sw*scale,sh*scale)
   letters(numeral[i],x+1,y+856,34,mist,'left','Georgia')
   letters(laneName(i-1).split('').join(' '),x+83,y+855,33)
   rule(x+314,y+841,777,'#5b6f65',2)
   letters(['听 鲸　 /　 缓 流','守 夜　 /　 平 潮','追 磷　 /　 急 潮'][i],w-91,y+852,27,mist,'right')
 }
 letters('我在三片海上，接住了同一颗星。',w*.5,3149,50,'#ebdfbc','center','"Harbour Script",KaiTi,serif')
 return canvas.toDataURL('image/jpeg',.945)
}

export function winterPlates($,audio,load){
 const rolls=new Map(),sure=new Set(),dialog=$('skyBook'),art=$('glassStar'),holder=$('skyFrame'),tabs=$('skyTabs')
 let storage=null,init=null,printed=null,selected=0,counter=0
 const db=()=>storage??=cabinet()
 function update(){
   const n=rolls.size
   $('starCount').textContent=n+' / 3'
   $('viewStars').lastElementChild.textContent=n===3?'三海同星　·　合印':n?'重航仍保留第一张星迹':'三处应灯，亲手回灯拍照'
   $('skySeal').textContent=sure.size<n?'存储受限，部分星迹仅本页有效。':n===3?'三条水道的第一张星迹已集齐。点照片可以放大。':n?'每条水道只收最初的那一颗星。点照片可以放大。':''
 }
 async function keep(seed,plate){
   if(!ids.includes(seed)||!plate?.meteor||rolls.has(seed)||!jpeg(plate.jpg))return
   rolls.set(seed,plate.jpg)
   update()
   const result=await glass(await db(),seed,plate.jpg)
   if(jpeg(result)){rolls.set(seed,result);sure.add(seed);printed=null;update()}
 }
 function check(){
   if(!init)init=(async()=>{
     const store=await db()
     await Promise.all(ids.map(async id=>{
       const src=await glass(store,id)
       if(jpeg(src)){rolls.set(id,src);sure.add(id)}
       else await keep(id,load('print.north.'+id))
     }))
     update()
   })()
   return init
 }
 function fit(){
   holder.classList.remove('expanded')
   holder.scrollTop=holder.scrollLeft=0
 }
 async function expose(index,first=false){
   const job=++counter
   if(!first)audio.play('paper',-.13+.1*index,.37)
   selected=index;fit()
   const group=index===3,src=rolls.get(ids[index])
   for(const b of tabs.children)b.setAttribute('aria-pressed',String(+b.dataset.glass===selected))
   $('skyIndex').textContent=group?'三海同星':laneName(index-1)
   $('skyTip').hidden=!!src||group
   art.hidden=true;$('saveStar').hidden=true
   if(!src&&!group)return
   if(group&&!printed){
     try{
       const data=await broadside(ids.map(id=>rolls.get(id)))
       if(job!==counter||!dialog.open)return
       printed=data
     }catch{$('skySeal').textContent='本机无法合印，三张原片仍在。';return}
   }
   if(job!==counter||!dialog.open)return
   art.src=group?printed:src
   art.alt=group?'三海同星长幅合印':laneName(index-1)+'第一张星迹'
   art.hidden=false
   $('saveStar').textContent=group?'保存长图':'保存照片'
   $('saveStar').hidden=!!window.tap
 }
 $('viewStars').onclick=async()=>{
   await check()
   if(!$('northern').open||dialog.open)return
   tabs.replaceChildren()
   for(let i=0;i<4;i++){
     const b=document.createElement('button')
     b.dataset.glass=i
     b.textContent=i===3?'合印':laneName(i-1)
     if(i===3)b.disabled=rolls.size<3
     else if(rolls.has(ids[i]))b.classList.add('filed')
     b.onclick=()=>expose(i)
     tabs.append(b)
   }
   dialog.showModal();audio.play('paper',.114,.538)
   $('skyClose').focus({preventScroll:true})
   expose(rolls.size===3?3:Math.max(0,ids.findIndex(id=>rolls.has(id))),true)
 }
 $('skyClose').onclick=()=>dialog.close()
 dialog.onclose=()=>{counter++;art.removeAttribute('src');printed=null;audio.play('paper',-.33,.419)}
 art.onclick=()=>{if(!holder.classList.toggle('expanded'))fit()}
 dialog.onkeydown=e=>{
   const d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0
   if(!d)return
   e.preventDefault()
   const n=rolls.size===3?4:3
   const step=(selected+d+n)%n
   expose(step);tabs.children[step].focus({preventScroll:true})
 }
 $('saveStar').onclick=()=>{
   if(window.tap||art.hidden||!dialog.open)return
   const a=document.createElement('a')
   a.href=art.src;a.download='归灯·'+art.alt+'.jpg';a.click()
 }
 return {keep,check}
}
