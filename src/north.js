import {fresh,mission,mod,notches,PILOT,END,clamp} from './mechanism.js'
import {laneName} from './chartroom.js'

// The winter mail run is repeatable, with a separate manifest and glass
// negative for each channel. These IDs cannot overlap a YYYYMMDD chart.
export const routes=[81011,81012,81013]
export const winter=id=>routes.includes(id)
export const berth=id=>winter(id)?'north.'+id:id?'today':'story'
const badge=id=>'record.'+id
const limits=[92,85,81]
const cargo=['听鲸　·　缓流','守夜　·　平潮','追磷　·　急潮']
const groups=['外礁','长堤','窄门']
const stamp=n=>'✦'.repeat(n)+'·'.repeat(3-n)
export function sail(id){
 const s=fresh(id)
 if(!winter(id))return s
 const m=mission(id),lane=id-routes[1]
 return {...s,part:PILOT,polar:true,lane,current:lane,wound:notches,rings:m.order.map(x=>mod(-x,8)),turns:Array(16).fill(0),
   reply:m.signal.slice(),leg:3,splits:[0,0,0,0,0],echoes:0,pass:null}
}
export function rating(s){
 const n=s.lane+1,secs=s.splits[6]??s.seconds
 const echoes=[1,2,4].filter(bit=>bit&s.echoes).length
 const steady=!s.hints&&!s.misses&&!s.slips&&!s.helped
 const done=echoes===3&&s.signalled==='keeper'
 const fast=secs<=limits[n]
 const stars=Number(steady)+Number(done)+Number(fast)
 return {secs:+secs.toFixed(2),echoes,steady,done,fast,stars}
}
export function winterBook({$,starlight,read,load,put,enter,save,audio,readLetter,warm}){
 const page=$('northern'),list=$('iceRoads')
 function grade(s){
   const r=rating(s),last=load(badge(s.seed))
   if(!last||r.stars>last.stars||r.stars===last.stars&&r.secs<last.secs)put(badge(s.seed),r)
   return `${stamp(r.stars)}　${r.secs.toFixed(2)} 秒 / ${limits[s.lane+1]} 秒　·　应灯 ${r.echoes}/3　·　${s.signalled==='keeper'?'已回灯':'自动回灯'}
${r.steady?'无误照与打滑':`误判 ${s.misses||0}　打滑 ${s.slips||0}　提示 ${s.hints||0}${s.helped?'　助力':''}`}　·　${r.stars===3?'三星夜航':r.fast?'准时靠岸':'晚点靠岸'}`
 }
 function open(){
  save()
  list.replaceChildren()
  for(const id of routes){
   const index=id-routes[0],prev=read(berth(id)),best=load(badge(id))
   const b=document.createElement('button')
   b.dataset.ice=String(index-1)
   const ongoing=prev?.polar&&prev.seed===id&&prev.part<END
   const action=ongoing?'继续':prev?'再航':'出航'
   b.innerHTML=`<span><b>${laneName(index-1)}</b><small>${cargo[index]}</small><small class="iceTime">限 ${limits[index]} 秒</small></span><span><b>${limits[index]} 秒</b><small>准点时限</small></span><span><b>${stamp(clamp(Math.round(best?.stars||0),0,3))}</b><small>${best&&Number.isFinite(best.secs)?best.secs.toFixed(2)+' 秒':'暂无纪录'}</small></span><em>${action} →</em>`
   function begin(){page.close();audio.play('ring');enter(id,!ongoing)}
   b.onclick=()=>{
     if(!prev?.polar||prev.part!==END)return begin()
     const box=$('sailAgain')
     $('askIce').textContent='再航　·　'+laneName(index-1)
     $('waitIce').onclick=()=>box.close()
     $('startIce').onclick=()=>{box.close();begin()}
     box.showModal()
     $('waitIce').focus({preventScroll:true})
   }
   const row=document.createElement('div')
   row.append(b)
   if(prev?.polar&&prev.seed===id&&prev.part===END){
     const note=document.createElement('button')
     note.className='readLane';note.dataset.letter=String(index-1)
     note.textContent='回信'
     note.setAttribute('aria-label',laneName(index-1)+'的回信与归航照')
     note.setAttribute('aria-haspopup','dialog')
     note.onclick=()=>{page.close();enter(id);readLetter()}
     row.append(note)
   }
   list.append(row)
  }
  $('iceNote').textContent=routes.some(id=>read(berth(id))?.part===END)?'在回信里收好照片。再航会更换旧照，最高星级和最佳用时保留。':'只记录同星级下的最快航次。首航的存档与照片单独保留。'
  starlight.check()
  page.showModal();page.scrollTop=0
  audio.open();audio.play('paper',.22,.79);warm()
 }
 $('night').onclick=$('nightWatch').onclick=open
 $('closeNorthern').onclick=()=>page.close()
 page.addEventListener('close',()=>audio.play('paper',-.29,.53))
 return {grade,get active(){return page.open},close(){if($('skyBook').open)$('skyBook').close();if($('sailAgain').open)$('sailAgain').close();if(page.open)page.close()}}
}

// Each response is a short train of real lamp pulses. Input events queue
// optically distinct flashes so two fingers or quick keys never merge one.
export function telegraph(s,m,{$,audio,save,toast,reply}){
 const b=$('ack'),bar=$('echoTime'),counter=$('echoCount'),legend=$('sector')
 const queue=[]
 let last=-10,blink=0,answer=-1,source=-1,prev='',seen=-1
 b.hidden=true
 legend.textContent=s.polar?'北光夜航　/　'+laneName(s.lane):'雾岬港　 /　 外海引航'
 const duration=5.2
 function light(i){
   if(!s.polar)return
   s.pass={i,count:0,deadline:s.seconds+duration}
   last=-10;seen=-1
 }
 function send(){
   const a=s.pass
   if(!a||!s.polar||s.seconds>=a.deadline||a.count>=m.flashes[a.i])return
   s.moves++;a.count++
   const instant=Math.max(last+.315,s.seconds)
   queue.push(instant);last=instant
   audio.play('tap',.398,0)
   if(a.count===m.flashes[a.i]){
     s.echoes|=1<<a.i
     answer=last+.624;source=a.i
     s.pass=null
     b.hidden=true
     toast(groups[a.i]+'收到应灯，照回船舱',1.23)
   }
   save()
 }
 function update(gentle){
   if(!s.polar)return 0
   const sec=s.seconds
   if(s.pass&&sec>=s.pass.deadline){s.pass=null;toast('应灯已过，继续跟船',1.1);save()}
   const a=s.pass
   if(!a&&!b.hidden)b.hidden=true
   if(a){
     if(b.hidden)b.hidden=false
     if(seen!==a.count){
       counter.textContent='应灯　'+a.count+' / '+m.flashes[a.i]
       seen=a.count
     }
     bar.style.transform='scaleX('+clamp((a.deadline-sec)/duration).toFixed(4)+')'
   }
   const score=`${laneName(s.lane)}　/　${Math.floor(sec)} 秒　${[1,2,4].map(k=>s.echoes&k?'✦':'·').join('')}`
   if(score!==prev){legend.textContent=score;prev=score}
   if(queue.length&&queue[0]<=sec){
     blink=queue.shift()+.197
     audio.play('ring',-.412,.283)
   }
   if(answer>0&&sec>=answer){if(reply)reply(source);else audio.play('order',.38,.48);answer=-1}
   return blink>sec?(gentle?.25:.84):0
 }
 return {light,send,update}
}