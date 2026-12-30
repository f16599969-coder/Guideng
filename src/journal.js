import {clamp,mod,sigils,END,QUAY,prng} from './mechanism.js'
import {buoySigils} from './sailing.js'
import {emblem,rose,stroke,circle,ticks,label} from './engrave.js'
import {asset} from './workshop.js'

const $=id=>document.getElementById(id)
const field=[
 ['一弯清辉，悬在西山。','如钩'],
 ['晨雾里，东边升起一轮火。','日出'],
 ['两只铁爪，牢牢钩住海床。','沉铁'],
 ['檐下的旧巢，等回了剪刀尾。','剪尾'],
 ['背脊一弓，喷起两道水柱。','喷水'],
 ['众星绕它，它却守在正北。','正北'],
 ['风把桅杆上的白布吹鼓了。','借风'],
 ['两条银鳞，一去一回。','成双']
]
const leaves=[
 {tab:'交班',title:'今夜，留一盏灯',time:'十一月十七日　廿三时三刻',note:'雾压下来时，码头的钟停了。请替我守到末班船进港。',memo:'小满搭的是这一班，捎了封信给你。她若迟了，别关灯。',head:'接班手续'},
 {tab:'星盘',title:'把海上的事记下来',time:'交班附记　·　星盘',note:'我每夜挑三件看见的东西，刻在转盘上。认出图案，就知道盘该怎么开了。',memo:'认准表盖十二点的红石，三个记号都要转到它脚下。',head:'夜班见闻'},
 {tab:'铜轨',title:'断在最后一尺',time:'修理记录　·　十七号机',note:'雷击烧断了两路灯线。铜轨可以旋转，须一节咬一节，少一段都不成。',memo:'上一班换过电珠了。灯要是不亮，先查铜轨。',head:'配电简图'},
 {tab:'灯语',title:'隔着雾，也能说话',time:'抄录　·　外港呼号',note:'船上的一组灯语闪四次。找出相同的来电，照右栏的五闪回给它。',memo:'实心圆是短闪，横杠是长闪。可以把选中的一行夹在仪器旁。',head:'船岸对照表'},
 {tab:'潮路',title:'水下有两道石脊',time:'引航须知　·　试船',note:'水尺不足二米时，走浅潮道。水尺达到二米，再看海水是涨是退。',memo:'航路仪里先试一次。它认得四枚浮标，亮错了可以重来。',head:'潮位与航路'},
 {tab:'归缆',title:'留一寸余地',time:'十七栈桥　·　系泊',note:'船贴上栈桥，先把两端的绳挂好。绞盘别一口气拧到底，浪会把船带开。',memo:'缆索绷得太紧，离合器会打滑。松一松，等下一次浪。',head:'靠泊次序'}
]
export const pattern=bits=>bits.map(x=>x?'▬':'●').join('  ')
export const tideReading=m=>(m.reading*.1).toFixed(1)+' 米　'+(m.trend?'涨潮 ↑':'退潮 ↓')
const inky=(s,k='')=>`<span class="ink ${k}">${s}</span>`
const station=a=>a.map(k=>sigils[buoySigils[k]]).join(' › ')
const marks=['外','中','内']
const tides=['浅潮','退潮','涨潮']
const pressed=(pick,i)=>pick===i?'aria-pressed="true"':'aria-pressed="false"'
const chartIcon=(i)=>`<canvas data-emblem="${i}" width="112" height="112" aria-label="${sigils[i]}"></canvas>`
const rowNote=(i,s)=>`<li><span>${i}</span>${s}</li>`
function content(k,s,m){
 switch(k){
  case 0:return `<div class="logStamp">夜班<br>已接</div>
    <p class="logLead">雾岬港 · 灯塔值班室</p>
    <ol class="ledger">
     ${rowNote('壹','黄铜钥匙顺转两圈。')}
     ${rowNote('贰','翻到「星盘」，校准图记。')}
     ${rowNote('叁','接通两路铜轨，等船来电。')}
    </ol><p class="scrawl">钥匙就在仪器正面。<br>若是棘轮咬得紧，点它也行。</p>`
  case 1:return `<ol class="ledger clues">${m.order.map((j,i)=>rowNote(marks[i]+'环',field[j][0])).join('')}</ol>
     <div class="catalog">${sigils.map((s,i)=>`<div>${chartIcon(i)}<small>${s}</small></div>`).join('')}</div>
     <button id="pinStar" data-clip="1" class="pressMark">${s.notes[0]>0?'便笺已夹好':'夹下三条线索'}</button>`
  case 2:return `<canvas class="motorSheet" width="804" height="399" data-line></canvas><p class="scrawl">左侧一枚是电源，右侧两枚是灯。<br>从发亮的端头向外接，十六个转子都应亮起。</p>`
  case 3:return `<div class="callLine">已收来电　${inky(s.part>3||s.heard||s.reply.length?pattern(m.call):'待收')}</div>
     <div class="signalTable">
      <div><span>船上来电</span><span>岸上回电</span></div>
      ${m.codes.map((a,i)=>`<button data-clip="${i}" ${pressed(s.notes[1],i)}>${inky(pattern(a.call))}${inky(pattern(a.out))}</button>`).join('')}
     </div><p class="caption">轻点一行，夹到仪器旁。回电仍须亲手操作。</p>`
  case 4:return `<div class="callLine">今夜水尺　${inky(tideReading(m))}</div>
    <div class="routeTable">${m.charts.map((a,i)=>`<button data-clip="${i}" ${pressed(s.notes[2],i)}><span>${tides[i]}</span><span class="routeSymbols">${a.map(k=>chartIcon(buoySigils[k])).join('<b>›</b>')}</span><small>${station(a)}</small></button>`).join('')}</div><p class="caption">选出一条合适的航路，夹在仪器旁。</p>`
  case 5:return `<ol class="ledger">${rowNote('壹','等渡船横靠十七栈桥。')}${rowNote('贰','将两根缆绳系在两端的铜桩上。')}${rowNote('叁','按住绞盘收缆，在红区前松手。')}</ol>
     <p class="scrawl">右页原有两行字，被雨淋花了。<br>隐约还能认出几个字……<br><br>「也有人在等你。」</p>`
 }
}
function diagram(c){
 const brown='#413126',ink='#2b4948',red='#9b3a27'
 c.lineCap='round';c.lineJoin='round'
 for(let i=0;i<3;i++){
   const x=183+211*i,y=193
   c.save();c.translate(x,y)
   circle(c,0,0,98,null,brown,1.55)
   ticks(c,64,96,86,76,brown,8,2)
   c.rotate(i===1?.79:0)
   stroke(c,[[-103,0],[0,0],[103,0]],ink,29)
   stroke(c,[[-103,0],[0,0],[103,0]],'#e0bf85',2)
   circle(c,0,0,33,ink,brown,2)
   circle(c,0,0,23,'#e0bf85',brown,2)
   circle(c,0,0,11,i===0?red:ink)
   c.restore()
 }
 stroke(c,[[52,193],[96,193]],red,9)
 stroke(c,[[297,174],[304,193],[297,212]],red,6)
 c.strokeStyle=red;c.lineWidth=6;c.beginPath();c.arc(394,193,127,3.58,5.88);c.stroke()
 stroke(c,[[494,124],[511,145],[517,108]],red,8)
 label(c,'电源',133,346,44,ink)
 label(c,'旋转接通',396,346,40,red)
 label(c,'灯室',629,346,44,ink)
}
export function bookmark(s,m){
 if(s.part===1&&s.notes[0]===1)return m.order.map((k,i)=>marks[i]+' '+field[k][1]).join(' ')
 if(s.part===3&&s.notes[1]>=0)return '回电　'+pattern(m.codes[s.notes[1]].out)
 if(s.part===4&&s.notes[2]>=0)return station(m.charts[s.notes[2]])
 return ''
}
// Newspaper-style woodcuts printed from tonight's three actual dies.
// The daily ledger must never illustrate the story watch's answer.
function impressions(m,seed){
 const paper=document.createElement('canvas')
 paper.width=828;paper.height=276
 const c=paper.getContext('2d'),r=prng(45234+seed)
 const ink='#3a3126'
 c.fillStyle='#fffef9';c.fillRect(0,0,828,276)
 for(const y of [9,17,259,267])stroke(c,[[6,y],[822,y]],ink,y===9||y===267?2.8:1.17)
 const tide=r()*6.28
 for(let i=0;i<33;i++){
   const points=[]
   for(let j=0;j<=206;j++){
     const x=2+4*j
     points.push([x,38+6.25*i+9*Math.sin(x*.025+tide+i*.157)+3*Math.cos(.083*x-.211*i)+r()*2])
   }
   stroke(c,points,'#59442d72',1.37+r()*.52)
 }
 for(const [i,id] of m.order.entries()){
    const x=148+266*i,y=138+(r()-.5)*7
    c.save();c.translate(x,y);c.rotate((r()-.5)*.181)
    circle(c,0,0,110,'#f6f0e2',ink,3.21)
    circle(c,0,0,104,null,ink,1.6)
    circle(c,0,0,92,'#fffefa',ink,2.48)
    for(let n=0;n<64;n++){
       const a=n*Math.PI/32,x=Math.sin(a),y=Math.cos(a)
       stroke(c,[[93*x,93*y],[102*x+1,102*y]],ink,1.72)
    }
    emblem(c,id,0,0,151,ink,'#fffefa')
    c.restore()
 }
 // Uninked fibres break up the edges without reducing the symbol contrast.
 for(let k=0;k<11831;k++){
    c.fillStyle=r()>.41?'#f4e5ca58':'#41241030'
    c.fillRect(r()*828,r()*276,1+r()*4,.34+r()*2.3)
 }
 return paper.toDataURL('image/webp',.94)
}
export function journal(audio,{onPin,onClose,allow}){
 const dlg=$('journal'),current=$('watchPage'),charts=$('folio')
 const tabs=$('bookTabs')
 let model=null,s=null,k=0,startAt=0,printDay=0,pressed
 const plates=['etching',...Array.from({length:5},(_,i)=>'plate'+(i+1))].map(n=>asset(n+'.webp'))
 const captions=['雾岬港旧版画','鲸尾与飞燕','机芯和电珠','灯塔顶的聚光透镜','礁门和航标','系泊缆绳']

 function turn(i,animate=true){
   const dir=i-k
   k=clamp(i,0,5)
   const leaf=leaves[k]
   if(animate){audio.play('paper',dir<0?-.27:.27,.741)}
   const daily=k===1&&s.seed!==0
   if(daily&&s.seed!==printDay){pressed=impressions(model,s.seed);printDay=s.seed}
   $('dayprint').toggleAttribute('data-press',daily)
   $('dayprint').src=daily?pressed:plates[k]
   $('dayprint').alt=daily?model.order.map(n=>sigils[n]).join('、'):captions[k]
   $('logHead').textContent=leaf.title
   $('logTime').textContent=leaf.time
   $('logNote').textContent=leaf.note
   $('logMemo').textContent=leaf.memo
   $('leafHead').textContent=leaf.head
   $('folioNo').textContent=String(k*2+1).padStart(2,'0')+'　 /　 '+String(k*2+2).padStart(2,'0')
   current.innerHTML=content(k,s,model)
   for(const canvas of current.querySelectorAll('canvas[data-emblem]'))emblem(canvas.getContext('2d'),+canvas.dataset.emblem,56,56,94,'#213f43','#dfc899')
   if(current.querySelector('canvas[data-line]'))diagram(current.querySelector('canvas[data-line]').getContext('2d'))
   for(const b of tabs.querySelectorAll('button'))b.setAttribute('aria-selected',String(+b.dataset.page===k))
   charts.scrollTop=0
   $('pageRight').scrollTop=$('pageLeft').scrollTop=0
   if(animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
     const page=$(dir>=0?'pageRight':'pageLeft')
     page.animate([{transform:'rotateY('+(dir>=0?-34:34)+'deg)',filter:'brightness(.77)'},{transform:'rotateY(0deg)',filter:'brightness(1)'}],{duration:296,easing:'cubic-bezier(.23,.53,.32,1)'})
   }
 }
 function close(){
   if(!dlg.open)return
   dlg.close()
   audio.play('paper',-.17,.61)
   onClose((performance.now()-startAt)*.001)
 }
 current.addEventListener('click',e=>{
  const b=e.target.closest('[data-clip]')
  if(!b)return
  const idx=[1,3,4].indexOf(k)
  if(idx<0)return
  s.notes[idx]=+b.dataset.clip
  onPin(idx)
  audio.play('ring',.173,.37)
  close()
 })
 function open(state,m,page){
   if(dlg.open||!allow())return
   s=state;model=m
   const entry=page??(s.part===QUAY?5:s.part===END?0:clamp(s.part,0,4))
   const available=s.part>=QUAY?5:clamp(s.part,0,4)
   tabs.innerHTML=leaves.map((q,i)=>i>available?'':`<button data-page="${i}" role="tab">${q.tab}</button>`).join('')
   startAt=performance.now()
   dlg.showModal()
   turn(Math.min(entry,available),false)
   audio.play('paper',.13,.88)
   $('shutBook').focus({preventScroll:true})
 }
 tabs.onclick=e=>{const b=e.target.closest('[data-page]');if(b)turn(+b.dataset.page)}
 $('shutBook').onclick=close
 dlg.oncancel=e=>{e.preventDefault();close()}
 dlg.onclick=e=>{if(e.target===dlg)close()}
 dlg.onkeydown=e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    const n=k+(e.key==='ArrowLeft'?-1:1)
    if(n>=0&&n<tabs.childElementCount){turn(n);tabs.children[n].focus({preventScroll:true})}
    e.preventDefault()
  }
 }
 return {open,close,get visible(){return dlg.open},get page(){return k}}
}