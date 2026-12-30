import {reach} from './channel.js'
import {overlayPlan} from './soundings.js'
import {tideReading} from './journal.js'

const courseNames=['鲸背湾','中水道','青磷滩']
export const laneName=lane=>courseNames[(lane||0)+1]
export function chartroom({$,audio,getState,getMission,chart,allow,confirm}){
 const card=$('routePlan'),options=Array.from(card.querySelectorAll('[data-lane]'))
 let route=0,started=0
 if(window.ResizeObserver)new ResizeObserver(()=>{if(card.open)overlayPlan($('fairway'),chart(),route)}).observe($('fairway'))
 function render(lane){
   const m=getMission()
   route=lane
   overlayPlan($('fairway'),chart(),route)
   $('laneDepth').textContent=tideReading(m)
   const tide=lane<0?(m.reading<20?'水浅，湾里有顺流。':'湾内避风，绕行稍慢。'):lane>0?(m.reading<20?'水浅，滩头顶流。':m.trend?'涨潮，滩头顺流。':'退潮，滩头水急。'):'港务局常用的引航水道。'
   const detail=lane<0?'离灯后船能多滑一段。留意外礁边的鲸息。':lane>0?'船尾会泛蓝。红灯要多照半秒，转绿即回照。':'依次照亮三座航标，帮白鹭号穿过礁门。'
   $('laneNotes').textContent=tide+detail
   for(const b of options){
     const n=Number(b.dataset.lane)
     b.setAttribute('aria-pressed',String(n===lane))
     b.lastElementChild.textContent=Math.round(reach(n).length)+' 米'
   }
 }
 function open(){
   const s=getState()
   if(!allow()||s.part!==4||card.open)return
   started=performance.now()
   card.showModal()
   render(s.lane||0)
   const current=options.find(b=>Number(b.dataset.lane)===route)
   current.focus({preventScroll:true})
   card.scrollTop=0
   audio.play('paper',-.11,.81)
 }
 function close(save=false){
   if(!card.open)return
   card.close()
   const s=getState()
   if(save){
    if(route!==(s.lane||0))s.moves++
    const m=getMission()
    s.lane=route;s.current=m.reading<20?-1:m.trend?1:0
    audio.play('ring',.151,.852)
   }else audio.play('paper',.12,.62)
   s.seconds+=(performance.now()-started)*.001
   confirm(save)
 }
 for(const b of options)b.onclick=()=>{render(Number(b.dataset.lane));audio.play('paper',+.31*b.dataset.lane,.59)}
 $('cancelLane').onclick=()=>close()
 $('pickLane').onclick=()=>close(true)
 card.oncancel=e=>{e.preventDefault();close()}
 card.onkeydown=e=>{
   if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return
   e.preventDefault();e.stopPropagation()
   const b=options[(route+(e.key==='ArrowLeft'?3:2))%3];b.click();b.focus()
 }
 return {open,close,get active(){return card.open}}
}
