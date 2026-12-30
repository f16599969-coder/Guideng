import * as T from 'three'
import {materialBudget} from './picture.js'
import {photographic} from './exposure.js'
import {tighten,foundry,weld} from './batch.js'
import {stock,v} from './workshop.js'
import {makeAudio} from './sound.js'
import {room} from './room.js'
import {assemble,commission} from './commission.js'
import {rescue} from './rescue.js'
import {prepareInlet,primeStation} from './shipyard.js'
import {winterPlates} from './nightglass.js'
import {winterBook,berth as keyFor,sail,winter} from './north.js'
import {chartroom,laneName} from './chartroom.js'
import {darkroom} from './darkroom.js'
import {observatory} from './observatory.js'
import {album} from './memories.js'
import {journal,bookmark,pattern,tideReading} from './journal.js'
import {approachLength,departure,dissolve,pushIn,fromBridge,wheelhouse,registerBridge} from './match.js'
import {windlass} from './pilotage.js'
import {PILOT,QUAY,END,migrate,voyageT} from './mechanism.js'
import {bearings,buoySigils} from './port.js'
import {TAU,step,angle,clamp,ease,mod,lerp,approach,sigils,notches,chapters,mission,fresh,solved,connect,dayKey,valid,assist,snapshot} from './mechanism.js'
const $=id=>document.getElementById(id)
const store='guideng.1.'
// A private/embedded browser can deny storage. Keep this page playable,
 // including Return to Title, and explain exactly what can be recovered.
const transient=new Map()
function load(key,defaultValue=null){
 if(transient.has(key))return transient.get(key)
 try{return JSON.parse(localStorage.getItem(store+key))??defaultValue}catch{return defaultValue}
}
let quota=false
function put(key,v){
 try{
   localStorage.setItem(store+key,JSON.stringify(v))
   transient.delete(key)
   return true
 }catch{
   transient.set(key,v)
   if(!quota&&(key==='story'||key==='today'||key.startsWith('north.'))){
    quota=true
    toast('此处无法保存进度，请在关闭页面前完成航程。',6)
   }
 }
}
const audio=makeAudio(),canvas=$('sea'),dialog=$('pause')
const touch=matchMedia('(any-pointer:coarse)').matches
let muted=load('mute',false),gentle=load('still',matchMedia('(prefers-reduced-motion:reduce)').matches)
let songOn=load('theme',true),clutch=load('clutch',false),pilotHint=null
$('clutch').checked=clutch
$('theme').checked=songOn;audio.music(songOn)
let quality=load('quality','auto')
$('quality').value=quality;$('gentle').checked=gentle;document.body.dataset.gentle=gentle?'1':'0'
const read=key=>{
 const s=migrate(load(key))
 return valid(s)&&keyFor(s.seed)===key&&winter(s.seed)===!!s.polar?snapshot(s):null
}
const starlight=winterPlates($,audio,load)
const polar=winterBook({$,starlight,read,load,put,enter,save,audio,readLetter:()=>archive.open(state),warm:preloadOcean})
const show=x=>document.body.dataset.mode=x
let mode='boot',state=fresh(),m=mission(),time=0,last=0,closedAt=0,saveAt=0
let photo,scene,renderer,camera,work,clock,relay,sea,rig,hemi,moon,glow
let grab=null,camState=null,dawn=0,travel=null
let hits=[],selected=0,tipTime=0,delay=null,flash=0,press=-1,replyAt=-1,readyAt=0,foreshow=0,wait=0,blink=-1,sending=0,stepSound=0
let seed=0,freeze=false,deviceLost=false
let inlet=null,preparing=null,pilot=null,capstan=null,arrivalAt=-1,night=0,atSea=false
let transition=null,launching=false,deckAudio=null,plate=null,registration=null
let observatoryReady,fauna
async function station(){
 const h=await preheat()
 if(!observatoryReady)observatoryReady=observatory(h,touch||quality==='lite').then(s=>primeStation(renderer,h,s)).then(k=>{fauna=k.W;return k}).catch(e=>{observatoryReady=null;throw e})
 return observatoryReady
}
const plates=darkroom({$,audio,canvas,station,load,put,mode:()=>mode,gentle:()=>gentle,
 enter(started){
    grab=null;pointers.clear()
    mode='photo';show(mode);last=performance.now()
    document.body.dataset.loading=started?'0':'1'
    if(started)canvas.style.cursor='grab'
 },
 leave(where){
    if(deviceLost)return
    document.body.dataset.loading='0'
    canvas.style.cursor=''
    mode=where;show(mode);last=performance.now()
    if(mode==='end')controls()
 }
})
function veil(hide){
 const on=hide?'1':'0'
 if(document.body.dataset.transit!==on)document.body.dataset.transit=on
}
function lastImage(){
 if(delay!==null&&delay-time<.096&&!plate.armed&&(state.part===4||state.part===PILOT)){
  plate.take();registration=state.part===PILOT?wheelhouse(inlet):null
 }
 plate.finish(time)
}
const archive=album({$,starlight,audio,canvas,load,waybill:s=>keyFor(s.seed),gentle:()=>gentle,
  chart:()=>roomSet.atlas.paper,shown:()=>!dialog.open&&!ledger.visible&&!deviceLost&&(mode==='play'||mode==='free'||mode==='end')?state:null,confess:save})
const ledger=journal(audio,{
 allow(){return accessible()&&!atSea},
 onPin(i){sync();save()},
 onClose(elapsed){if(mode==='play'){state.seconds+=elapsed;save()};last=performance.now();sync()}
})
const lanes=chartroom({$,audio,getState:()=>state,getMission:()=>m,chart:()=>roomSet.atlas.guide,
 allow:()=>accessible()&&state.leg<3&&time>=wait,
 confirm:changed=>{
   last=performance.now()
   if(changed){
     toast(laneName(state.lane)+'　·　已记入海图',1.52)
     if(state.lane<0){audio.observe(false);station().catch(()=>{})}
   }
   sync();save()
 }})
function openBook(){
 if(!accessible()||atSea)return
 if(replyAt>=0){toast('收完四闪，再翻对照表',1.47);return}
 if(sending>time){toast('回电中，稍候',.931);return}
 grab=null;pointers.clear();grip(false)
 tipTime=0;$('toast').classList.remove('show')
 ledger.open(state,m)
 if(state.part>0&&!preparing&&!inlet)requestAnimationFrame(()=>requestAnimationFrame(preloadOcean))
}
function offshore(v){
 pilotHint=null
 atSea=v;document.body.dataset.water=String(v)
 if(v){canvas.style.cursor='crosshair';$('keys').replaceChildren()}
 else{canvas.style.cursor='';$('finder').hidden=$('helpSight').hidden=true}
}
function preheat(){
 if(inlet)return Promise.resolve(inlet)
 if(!preparing){
  const start=performance.now()
  preparing=prepareInlet(renderer,work,photo,touch||quality==='lite').then(h=>{
    inlet=h
    if(__STUDIO__)window.oceanLoad=performance.now()-start
    return h
  }).catch(e=>{preparing=null;throw e})
 }
 return preparing
}
function preloadOcean(){
 audio.warm()
 if(preparing||inlet||deviceLost)return
 preheat().catch(()=>{}) // retry at the chart, with a visible error on failure
}
function startWatch(){
 if(!inlet||!launching||mode!=='play'||state.part!==PILOT||deviceLost)return
 launching=false;grab=null;pointers.clear()
 if(!Number.isFinite(state.underway))state.underway=state.pilot>0?(state.splits[4]||0):state.seconds
 const openShot=transition?.leg==='out'&&!gentle
 if(transition)transition.begin=time
 plate.begin(time,gentle?.367:.274)
 tipTime=0;offshore(true)
 pilot=rescue(inlet,state,m,{$,audio,toast,event:pilotEvent,touch,openShot,fauna,save})
 readyAt=time+(openShot?departure-.543:.361)
 last=performance.now()
 audio.open()
}
function prepareWatch(){
 launching=true
 $('passageText').textContent=state.polar?'北光夜航　·　'+laneName(state.lane):'穿过雾岬　·　接管灯塔'
 $('passage').hidden=false
 if(!fauna&&(state.lane<0||observatoryReady))station().then(startWatch).catch(failure)
 else if(inlet)startWatch()
 else preheat().then(startWatch).catch(failure)
}
function incident(name,i=-1){
   if(state.log.length<90||name!=='miss'&&name!=='slip'&&state.log.length<96)
     state.log.push([name,Number.isInteger(i)?i:-1,+state.pilot.toFixed(3),+state.seconds.toFixed(2)])
}
function pilotEvent(name,i){
 if(name==='change'&&pilotHint!==null&&i!==pilotHint){
   pilotHint=null;tipTime=0;$('toast').classList.remove('show')
 }
 if(['acquire','light','safe','miss','tracked','reply'].includes(name)){incident(name,i);save()}
}
function dockEvent(name,i){
 if(name==='tied'){
   state.moves++;audio.play('tie',i===leftRope?-.46:.57,.815);audio.play('ring',i===leftRope?-.51:.55,.841)
   if(state.ropes===3){tipTime=0;audio.play('splash',-.15,.94)}
   else toast('一端扣紧了',1.21)
   sync();save()
 }else if(name==='ratchet'){
   audio.play('winch',i?.37:-.36,capstan.load)
 }else if(name==='slip'){
   incident('slip')
   audio.play('slip',.486,.736);audio.play('block',0,.617);toast('过紧了，松手让拉力回落',1.45);save()
 }else if(name==='docked'){
   incident('docked')
   audio.play('release',.32,.713);check()
 }
}
function lash(i){
 if(!accessible()||state.part!==QUAY||!state.berthed)return
 capstan.tie(i)
}
function grip(on){
 if(!capstan)return
 if(!on){
   if(capstan.held&&mode==='play'&&state.part===QUAY&&capstan.load>.197&&capstan.brake===0&&state.tension<1){
     audio.play('seat',.198,capstan.load)
   }
   capstan.held=false;return
 }
 if(!accessible()||state.part!==QUAY||!state.berthed||state.ropes!==3)return
 if(!capstan.held)state.moves++
 capstan.held=true
}
let leftRope=1
const cleatScreen=v()
function dockControls(){
 keyButton('系左缆','rope0',()=>lash(leftRope));keyButton('系右缆','rope1',()=>lash(1-leftRope))
 keyButton('按住收缆','windlass',()=>{})
 const key=$('windlass')
 key.onpointerdown=e=>{e.preventDefault();if(!e.isPrimary)return;key.setPointerCapture(e.pointerId);grip(true)}
 key.onpointerup=key.onlostpointercapture=key.onpointercancel=e=>grip(false)
}
function dockStatus(){
 if(!$('rope0'))return
 const tied=state.ropes===3
 const waiting=tied&&!sea.pier.attached
 if(!tied&&state.berthed){
   const [a,b]=sea.pier.lamps
   const gap=cleatScreen.setFromMatrixPosition(a.lamp.matrixWorld).project(camera).x-cleatScreen.setFromMatrixPosition(b.lamp.matrixWorld).project(camera).x
   if(Math.abs(gap)>.036)leftRope=gap>0?1:0
 }
 for(let i=0;i<2;i++){
  const b=$('rope'+i),on=(state.ropes&(1<<(i?1-leftRope:leftRope)))!==0
  b.hidden=tied;b.disabled=!state.berthed||on||delay!==null
  const text=on?i?'右缆系好':'左缆系好':i?'系右缆':'系左缆'
  if(b.textContent!==text)b.textContent=text
 }
 const b=$('windlass')
 b.hidden=!tied||delay!==null;b.disabled=delay!==null
 if(delay!==null){
   document.body.dataset.landed='1'
   $('haulMeter').hidden=true
   $('task').textContent='缆绳已稳'
   $('detail').textContent='十七栈桥，放下跳板。'
   $('status').textContent='已收缆　100%'
   return
 }
 b.classList.toggle('busy',capstan.held&&!waiting);b.classList.toggle('slip',capstan.brake>0||capstan.load>.816)
 const name=waiting?'等待落扣':capstan.brake>0?capstan.held?'打滑，请松手':'等待拉力回落':capstan.load>.784?'松开卸力':capstan.held?'正在收缆':'按住收缆'
 if(b.textContent!==name)b.textContent=name
 $('haulMeter').hidden=!tied||waiting||delay!==null
 if(tied&&!waiting)$('haulMeter').firstElementChild.nextElementSibling.firstElementChild.style.left=(capstan.load*100)+'%'
 const instruction=!state.berthed?'等白鹭号贴上栈桥，再系住两端的缆绳。':!tied?'点栈桥两侧的缆桩，或依次按下方的系缆键。':waiting?'等两端缆圈都落到桩上，就能收缆。可以先按住绞盘。':'按住绞盘收紧缆绳。指针逼近红区时松手，等拉力回落后再收。'
 if($('detail').textContent!==instruction)$('detail').textContent=instruction
 const info=!state.berthed?'正在贴岸':tied?'已收缆　'+Math.floor(state.tension*100)+'%':'已系缆　'+Number(!!state.ropes)+' / 2'
 if($('status').textContent!==info)$('status').textContent=info
 $('gauge').firstElementChild.style.width=(tied?25+state.tension*75:state.ropes?12.5:0)+'%'
}
const telegram=[]
const ray=new T.Raycaster(),mouse=new T.Vector2(),pointers=new Map()
function hit(obj,kind,n,center){
 obj.userData={kind,n,center,dynamic:true}
 obj.material.side=T.DoubleSide;hits.push(obj)
}
function save(){if(mode==='play'||mode==='end'||mode==='free')put(keyFor(seed),snapshot(state,m))}
function toast(str,dur=2.55){
 pilotHint=null
 $('toast').textContent=str;$('toast').classList.add('show');tipTime=time+dur
}
function syncAudio(){
 $('sound').textContent=muted?'声音 关':'声音 开'
 $('sound').setAttribute('aria-pressed',String(!muted))
 $('sound').title=muted?'打开声音':'关闭声音'
 audio.mute(muted)
}
function keyButton(name,id,cb){
 const b=document.createElement('button')
 b.id=id;b.textContent=name;b.onclick=cb;$('keys').append(b)
}
function title(){
 save()
 seed=0
 state=fresh();m=mission()
 resetScene()
 mode='title';show(mode)
 const s=read('story'),daily=read('today')
 const cleared=daily?.seed===dayKey()&&daily.part===END
 $('daily').textContent=cleared?'今日航记':daily?.seed===dayKey()?'继续今航':'每日航次'
 $('night').hidden=$('bonus').hidden=!(s?.part===END||load('unlocked',false))
 $('prologue').innerHTML=s?.part===END||cleared?'雾散了，渡船靠了岸。<br>还有一盏灯，在等你回家。':'大雾封港，灯塔熄灭。<br>还有一艘渡船，没能回来。'
 $('play').textContent=s?s.part===END?'回望灯塔':'继续值班':'接过夜班'
 $('saveLabel').textContent=quota?'本次进度只保留到关闭页面':s?s.part===END?'白鹭号已于零点十七分靠岸':'已记录  ·  '+chapters[s.part]:''
 $('keys').replaceChildren();$('toast').classList.remove('show')
}
function enter(id=0,reset=false){
 seed=id
 const old=read(keyFor(id))
 state=(!reset&&old&&old.seed===id)?old:sail(id)
 m=mission(id)
 resetScene()
 mode=state.part===END?'end':'play'
 show(mode)
 time=Math.max(time,.01);saveAt=time+4
 controls();sync();save()
 if(state.part===3&&!state.reply.length&&!state.heard)replay(.85)
 if(state.part===PILOT)prepareWatch()
 else if(state.part===3||state.part===4)preloadOcean()
 else if(state.part===1||state.part===2)setTimeout(()=>{if(state.part>0&&mode==='play')preloadOcean()},983)
 audio.open();audio.play('start')
}
function resetScene(){
 fauna?.reset()
 if(!state.departed)state.departed=Date.now().toString(36)
 plate?.reset();veil(false);archive.begin(state);document.body.dataset.landed='0'
 offshore(false);launching=false;pilot=null;deckAudio=null;transition=null;arrivalAt=-1;night=0
 $('passage').hidden=$('haulMeter').hidden=true
 capstan=windlass(state,dockEvent)
 grab=null;pointers.clear();delay=null;press=-1;sending=0;telegram.length=0;replyAt=-1;flash=0;tipTime=0;blink=-1;readyAt=0;wait=0;foreshow=0
 clock.init(state);relay.init(state,m);sea.init(state,m)
 roomSet?.atlas.redraw(state)
 center()
}
function controls(){
 $('keys').replaceChildren()
 if(mode==='free'){
   keyButton('返回航记','report',()=>{mode='end';show(mode);controls()})
   keyButton('回信与海图','freeChart',()=>archive.open(state,1))
   keyButton('回到标题','harborHome',title)
   return
 }
 if(mode==='end'){
   plates.unlock()
   $('dateStamp').textContent=state.polar?'北光夜航　／　'+laneName(state.lane):'零点十七分　／　靠岸'
   $('landfall').textContent=state.polar?'星夜抵港。':'灯亮了。'
   $('again').textContent=state.polar?'重航此路':'再值一夜'
   $('nightWatch').textContent=state.polar?'✦　换条水道':'✦　北光夜航'
   $('summary').textContent=state.polar?polar.grade(state):[Math.floor(state.seconds/60)+' 分 '+Math.floor(state.seconds%60)+' 秒',state.moves+' 次操作',state.hints+' 次提示'].join('　·　')+'\n航标误判 '+(state.misses||0)+' 次　·　绞盘打滑 '+(state.slips||0)+' 次'
   $('openLetter').textContent=state.read?'翻看回信':'拆开回信'
   return
 }
 if(mode!=='play')return
 const part=state.part
 if(part===3){
  keyButton('重听','listen',()=>replay(.18))
  keyButton('● 短','short',()=>send(0))
  keyButton('▬ 长','long',()=>send(1))
  keyButton('清除','clear',()=>{if(delay)return;state.reply=[];telegram.length=0;sending=0;flash=0;tipTime=0;sync();save()})
 }
 if(part===4){keyButton('选水道','chooseLane',lanes.open);keyButton('发出引航信号','light',signal)}
 if(part===QUAY)dockControls()
}
function sync(){
 const s=state,i=s.part
 if(mode!=='play')return
 if($('hud').dataset.leaf!==String(i))$('hud').dataset.leaf=i
 if(i===3&&$('listen')){
  for(const id of ['short','long','clear'])$(id).disabled=replyAt>=0||delay!==null
  $('listen').disabled=replyAt>=0||delay!==null
  $('keys').setAttribute('aria-busy',String(replyAt>=0))
 }else $('keys').removeAttribute('aria-busy')
 if(i===4)lightReady(true)
 $('chapter').textContent=s.polar?'北光夜航　/　'+laneName(s.lane):(seed?'每日航次':'白鹭号')+'　 /　 0'+(i+1)+' — 07'
 $('task').textContent=chapters[i]
 if(i===PILOT)return
 $('note').textContent=bookmark(s,m)
 $('book').classList.toggle('active',[1,3,4].includes(i)&&!$('note').textContent)
 $('book').disabled=replyAt>=0||delay!==null
 if(i===QUAY){$('code').textContent='';dockStatus();return}
 const net=connect(m.tiles,s.turns)
 const letters=m.order.map((k,j)=>{
   const ok=!mod(k+s.rings[j],8)
   return '<span class="'+(ok?'lit':'')+'">'+(ok?sigils[k]:['外环','中环','内环'][j])+'</span>'
 })
 const telegramStrip=replyAt>=0?'':s.reply.length?'回电　'+pattern(s.reply):s.heard?'来电　'+pattern(m.call):''
 $('detail').textContent=[
   '大雾中，白鹭号正等着灯塔。顺时针转动正面的黄铜钥匙，为机芯上弦。',
   '读值班簿的三条见闻。把对应图记转到红宝石正下方。',
   '转动方格，让电流从左侧流过全部铜轨，点亮右侧两盏灯。',
   '收船上四闪，翻值班簿查表。用短、长两键回复五闪。',
   '按水尺查值班簿。依次点选浮标，等灯光对正后发信号。'
 ][i]
 $('code').innerHTML=['',letters.join(' · '),'',telegramStrip,tideReading(m)][i]
 const align=s.rings.filter((r,j)=>!mod(r+m.order[j],8)).length
 $('status').textContent=[
  '棘轮　'+s.wound+' / '+notches,
  '对正　'+align+' / 3',
  '已通电　'+net.live.size+' / 16',
  replyAt>=0?'正在接收…':s.reply.length?'已回复　'+s.reply.length+' / '+m.signal.length:'可以回电　0 / '+m.signal.length,
  '已校定　'+s.leg+' / 3'
 ][i]
 $('gauge').firstElementChild.style.width=(100*[s.wound/notches,align/3,net.live.size/16,s.reply.length/m.signal.length,s.leg/3][i])+'%'
}
function next(){
 state.part++
 grab=null;delay=null;readyAt=time+[0,.784,.848,2.42,.586,.4,.645,0][state.part]
 if(state.part===2||state.part===3)audio.play('release')
 else if(state.part<5)audio.play('bell')
 const keep=gentle&&state.part>=2&&state.part<=4
 const bearing=keep?clamp(yaw,-.921,.921):0
 const duration=[.84,.89,.94,1.46,.654,1.,1.136,1.63][state.part]
 center(duration)
 yaw=bearing
 if(state.part===END){
   roomSet.atlas.redraw(state)
   $('haulMeter').hidden=true
   mode='end';show(mode);audio.play('horn',.67);audio.score(61.94)
 }
 controls();sync();save()
 if(state.part===1)setTimeout(()=>{if(state.part>0&&mode==='play')preloadOcean()},1122)
 if(state.part===3){replay(2.936);preloadOcean()}
 if(state.part===4){preloadOcean();if(state.lane<0){audio.observe(false);station().catch(()=>{})}}
 if(state.part===PILOT){
  transition={leg:'out',begin:time}
  prepareWatch()
 }
 if(state.part===QUAY){
  roomSet.atlas.redraw(state)
  plate.begin(time,gentle?.417:.283)
  const segment=sea.trip.legs[3]
  transition={leg:'back',begin:time,span:segment.seconds*.729,bearing:sea.trip.current.yaw+Math.PI-.082}
  if(transition.bearing>Math.PI*1.25)transition.bearing-=Math.PI*2
  if(inlet&&!gentle)sea.receive(inlet,time)
  pilot=null;deckAudio=null;offshore(false);capstan=windlass(state,dockEvent);tipTime=0
  audio.play('splash',.13,.54)
  camState=null;travel=null
 }
}
function check(){
 if(!delay&&solved(state,m)){
  state.splits[state.part]=+state.seconds.toFixed(2)
  delay=time+[.39,.48,.73,Math.max(.62,sending-time+.31),Math.max(1.4,wait-time+(gentle?1.41:approachLength+.181)),.309,2.17][state.part];grab=null
  if(state.part!==PILOT)toast(['机芯已启动','咔哒，锁闩退开了','灯室有电了','白鹭号确认收到','航线已确认，接管灯塔','通过礁门','缆绳收紧，放下跳板'][state.part],1.43)
 }
 sync();save()
}
function accessible(){return !deviceLost&&!launching&&mode==='play'&&!dialog.open&&!ledger.visible&&!lanes.active&&time>=readyAt&&delay===null}
function action(kind,n){
 if(!accessible())return
 const i=state.part
 if(kind==='log')openBook()
 else if(kind==='key'&&i===0){
  wind(Math.min(32,state.wound+4));state.moves++;check()
 }else if(kind==='ring'&&i===1){
  state.rings[n]=mod(state.rings[n]+1,8);audio.play(kind);state.moves++;check()
 }else if(kind==='tile'&&i===2){
  state.turns[n]=mod(state.turns[n]+1,4);audio.play(kind,(n%4-1.5)*.42)
  state.moves++;check()
 }else if(kind==='send'&&i===3)send(n)
 else if(kind==='cleat'&&i===QUAY)lash(n)
 else if(kind==='buoy'&&i===4&&time>wait){
  state.heading=bearings[n];const buoy=sea.floats[n].b;sea.floats[n].body.impulse(-.158,.684);sea.water.poke(buoy.position.x,buoy.position.z,1.28);state.moves++;audio.play('ring',Math.sin(state.heading));save()
 }
}
function wind(value){
 const n=clamp(Math.floor(value),state.wound,notches)
 if(n!==state.wound){state.wound=n;audio.play('key');sync();if(n===notches)check()}
}
function send(n){
 if(!accessible()||state.part!==3)return
 if(replyAt>=0){toast('接收结束后再回电',1.4);return}
 if(state.reply.length>=m.signal.length)state.reply=[]
 state.reply.push(n);state.moves++;tipTime=0
 // Accept every keydown. A short queue spaces the real pulses even if an
 // entire cluster of clicks arrived during one frame.
 const at=Math.max(sending,time)
 telegram.push([at,n]);sending=at+(n?.556:.224)
 drainKeys()
 if(!solved(state,m)&&state.reply.length>=m.signal.length){
   audio.play('block',.1,.5);toast('回电不符，请核对值班簿');state.reply=[];telegram.length=0;sending=0;flash=Math.min(flash,time+.168)
 }
 check()
}
function drainKeys(){
 while(telegram.length&&time>=telegram[0][0]){
  const [,n]=telegram.shift()
  press=n;flash=time+(n?.48:.139);audio.play('tap',.12,n)
 }
}
function replay(delaySec=.18){
 if(delay||state.part!==3||mode!=='play')return
 state.reply=[];state.heard=false;press=-1;replyAt=time+delaySec;blink=-1;telegram.length=0;sending=0;flash=0;tipTime=0
 sync();save()
}
function lightReady(force=false){
 const b=$('light')
 if(!b)return
 const moving=time<wait||state.leg>=3
 const slewing=Math.abs(angle(sea.rot-state.heading))>.096
 const lane=$('chooseLane')
 if(lane){
   const call='水道 · '+laneName(state.lane)
   if(lane.textContent!==call)lane.textContent=call
   if(lane.disabled!==moving)lane.disabled=moving
 }
 const text=state.leg>=3?'试航完成':moving?'渡船航行中':slewing?'灯塔转动中':'发出引航信号'
 if(force||b.textContent!==text){
  b.textContent=text
  b.disabled=moving||slewing
  b.setAttribute('aria-busy',String(moving||slewing))
 }
}
function signal(){
 if(!accessible()||state.part!==4||time<wait||state.leg>=3)return
 const k=m.course[state.leg]
 if(Math.abs(angle(sea.rot-state.heading))>.096){toast('等光束对正浮标',1);return}
 if(Math.abs(angle(sea.rot-bearings[k]))<.106){
  wait=time+sea.trip.legs[state.leg].seconds+.051;state.leg++;audio.play('bell',Math.sin(sea.rot));flash=time+.62
  if(state.leg<3)toast('航标确认，渡船正在前进',1.46)
  check()
 }else{audio.play('block',0,.52);toast('航线不符，请核对浮标图案')}
}
function hint(){
 if(!accessible()||state.part>=END||solved(state,m))return
 state.hints++
 if(state.part===PILOT){toast(pilot.hint(),4.4);pilotHint=pilot.plot.target;save();return}
 if(state.part===QUAY){toast(state.ropes===3?'按住约一秒半，松开一秒半。反复几次就能收紧。':'靠近后点下方两个系缆键，扣住前后端。',4.8);save();return}
 const h=assist(state,m)
 const msg=[
 '在圆环上沿顺时针拖动。也可以连续点八次钥匙。',
 '点转第 '+(h.n+1)+' 道圆环，让「'+sigils[m.order[h.n]]+'」来到十二点钟方向。',
 '第 '+(Math.floor(h.n/4)+1)+' 行、第 '+(h.n%4+1)+' 列的铜轨，再点 '+mod(-state.turns[h.n],4)+' 次。',
 '应当回电　'+m.signal.map(k=>k?'长':'短').join('　'),
 '点击从左往右第 '+(h.n+1)+' 个浮标「'+sigils[buoySigils[h.n]]+'」，等光束到位再发信号。'
 ][state.part]
 toast(msg,5.1);save()
}
const activeType=['key','ring','tile','send','buoy',null,'cleat']
function pick(x,y){
 mouse.set(x/innerWidth*2-1,1-y/innerHeight*2)
 ray.setFromCamera(mouse,camera)
 const objects=hits.filter(o=>o.userData.kind===activeType[state.part])
 const found=ray.intersectObjects(objects,false)[0]?.object?.userData
 if(found)return found
 if(mode==='play'&&state.part!==PILOT&&roomSet&&ray.intersectObject(roomSet.logHit,false).length)return {kind:'log',n:0}
}
function crossingCenter(g,x,y){
 const q=v(...g.center).project(camera)
 const dx=x-g.x,dy=y-g.y,u=g.x-(q.x+1)*innerWidth*.5,w=g.y-(1-q.y)*innerHeight*.5
 const k=clamp(-(u*dx+w*dy)/(dx*dx+dy*dy||1))
 const radius=v(g.center[0]+.421,g.center[1],g.center[2]).project(camera)
 return Math.hypot(u+k*dx,w+k*dy)<Math.max(8,Math.abs(radius.x-q.x)*innerWidth*.14)
}
function pointerAngle(h,x,y){
 const p=v(...h.center)
 if(h.kind==='key'){
  p.project(camera)
  return Math.atan2(y-(1-p.y)*innerHeight/2,x-(p.x+1)*innerWidth/2)
 }
 mouse.set(x/innerWidth*2-1,1-y/innerHeight*2)
 ray.setFromCamera(mouse,camera)
 const q=ray.ray.intersectPlane(new T.Plane(v(0,1,0),-p.y),new T.Vector3())
 return q?Math.atan2(q.x,-q.z):0
}
let yaw=0,elev=.653,zoom=1,pinch=0
function center(duration=.62){
 travel=camState?{from:{...camState},at:time,duration:typeof duration==='number'?duration:.65}:null
 yaw=0;elev=0;zoom=1;grab=null;pointers.clear()
}
let justAnswered=null
canvas.onpointerdown=e=>{
 if(mode==='photo')return plates.down(e)
 if(deviceLost||(mode!=='free'&&!accessible())||e.button>0)return
 audio.open()
 const x=e.clientX,y=e.clientY
 // An extra tap in the footprint of a just-dismissed answer key must
 // not redirect the searchlight. The ship and every other pixel stay live.
 if(atSea&&justAnswered){
    const {box,until}=justAnswered
    if(performance.now()>until)justAnswered=null
    else if(x>=box.left&&x<=box.right&&y>=box.top&&y<=box.bottom){
      e.preventDefault();return
    }
 }
 canvas.setPointerCapture(e.pointerId)
 if(atSea){pilot?.point(e.pointerId,x,y,true);return}
 pointers.set(e.pointerId,[x,y])
 if(pointers.size>1){
   const [a,b]=[...pointers.values()];pinch=Math.hypot(a[0]-b[0],a[1]-b[1]);grab=null;return
 }
 const h=pick(x,y)||{kind:'orbit',n:0}
 const base=h.kind==='ring'?state.rings[h.n]*step:h.kind==='key'?state.wound*TAU/16:0
 grab={...h,id:e.pointerId,x,y,x0:x,y0:y,moved:0,value:base,begin:base,a:h.center?pointerAngle(h,x,y):0}
}
canvas.onpointermove=e=>{
 if(mode==='photo')return plates.move(e)
 const x=e.clientX,y=e.clientY
 if(atSea){if(!dialog.open)pilot?.point(e.pointerId,x,y);return}
 if(!pointers.has(e.pointerId)){
  if(mode==='play'&&e.pointerType==='mouse')canvas.style.cursor=pick(x,y)?'pointer':'grab'
  return
 }
 pointers.set(e.pointerId,[x,y])
 if(pointers.size>1){
  const [a,b]=[...pointers.values()],gap=Math.max(8,Math.hypot(a[0]-b[0],a[1]-b[1]))
  zoom=clamp(zoom*pinch/gap,.61,1.47);pinch=gap;return
 }
 if(!grab||grab.id!==e.pointerId||delay!==null)return
 const g=grab
 g.moved=Math.max(g.moved,Math.hypot(x-g.x0,y-g.y0))
 if(g.moved>4){
  if(g.kind==='log')g.kind='orbit'
  if(g.kind==='orbit')travel=null
  if(g.kind==='orbit'){
    yaw=clamp(yaw-(x-g.x)*.006,-1.57,1.57)
    elev=clamp(elev+(y-g.y)*.005,-1.264,1)
  }else if(g.kind==='ring'||g.kind==='key'){
    const a=pointerAngle(g,x,y)
    let delta=angle(a-g.a);g.a=a
    if(crossingCenter(g,x,y))delta=0
    if(g.kind==='key'){
      if(g.value+delta>=TAU*2)state.moves++
      g.value=clamp(g.value+delta,state.wound*TAU/16,TAU*2);wind(g.value*16/TAU)
    }else{
      const before=Math.round(g.value/step);g.value+=delta
      if(before!==Math.round(g.value/step))audio.play('ring')
    }
  }
 }
 g.x=x;g.y=y
}
function endDrag(e,cancel=false){
 if(mode==='photo')return plates.up(e,cancel)
 if(atSea){pilot?.release(e.pointerId);return}
 pointers.delete(e.pointerId)
 if(grab?.id!==e.pointerId)return
 const g=grab;grab=null
 if(cancel){save();return}
 if(g.moved<=7&&g.kind==='orbit'&&state.part>=3){
   mouse.set(g.x/innerWidth*2-1,1-g.y/innerHeight*2)
   ray.setFromCamera(mouse,camera)
   const p=ray.ray.intersectPlane(new T.Plane(v(0,1,0),-sea.g.position.y),v())
   if(p&&Math.hypot(p.x,p.z)<2.262&&Math.hypot(p.x,p.z)>.426){
    sea.water.poke(p.x,p.z,1.72);audio.play('tick',p.x*.42,.71)
   }
 }else if(g.moved<=7&&Math.abs(g.value-g.begin)<.16)action(g.kind,g.n)
 else if(g.kind==='ring'||g.kind==='key'){
   if(g.kind==='ring')state.rings[g.n]=mod(Math.round(g.value/step),8)
   state.moves++;check()
 }
}
canvas.onpointerup=e=>endDrag(e)
canvas.onpointercancel=e=>endDrag(e,true)
canvas.onlostpointercapture=e=>endDrag(e,true)
canvas.onwheel=e=>{e.preventDefault();if(mode==='photo')return plates.zoom(Math.exp(-e.deltaY*.00151));if(atSea)return;if(mode==='play'||mode==='free')zoom=clamp(zoom*Math.exp(e.deltaY*.0008),.61,1.47)}
canvas.oncontextmenu=e=>e.preventDefault()
let capsule=null
function clearMenuZone(){
 for(const id of ['shutBook','fold','credits','closeAbout','closeRack','backNegative','closeNorthern','skyClose']){
   const b=$(id)
   if(!b||!b.getClientRects().length)continue
   b.style.translate='none'
   if(!capsule)continue
   const box=b.getBoundingClientRect(),limit=capsule.left-12
   if(box.top>capsule.bottom+8||box.right<=limit)continue
   const tab=id==='shutBook'?$('bookTabs'):id==='fold'?$('archiveTabs'):null
   if(tab&&tab.getBoundingClientRect().right+7>limit-box.width){
     b.style.translate='0 '+(capsule.bottom+10-box.top)+'px'
   }else b.style.translate=Math.floor(limit-box.right)+'px 0'
 }
}
function safeArea(){
 capsule=null
 const root=document.documentElement
 let reserve=0,top=0
 try{
   const r=window.tap?.getMenuButtonBoundingClientRect?.()
   if(r&&Number.isFinite(r.left)&&r.left>0&&r.left<innerWidth&&r.top<100){
    capsule={left:r.left,bottom:r.bottom??(r.top+r.height)}
    const protect=innerWidth-r.left+12
    if(protect+181<innerWidth*.55)reserve=protect
    else top=Math.max(0,(r.bottom||r.top+r.height)+8)
   }
 }catch{}
 root.toggleAttribute('data-canopy',!!capsule)
 root.style.setProperty('--safeRight',reserve+'px')
 root.style.setProperty('--hostTop',top+'px')
 root.style.setProperty('--capRight',(capsule?innerWidth-capsule.left+12:0)+'px')
 root.style.setProperty('--capTop',(capsule?capsule.bottom+10:0)+'px')
 clearMenuZone()
}
let resolution=1,nextCadence=0,recoverFrames=0,lateFrames=0,frameCounter=0,adaptAt=0,callbackTime=0,sampledRate=16.666
function size(){
 safeArea()
 const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight),ratio=Math.max(w,h)
 const cap=({max:3840,fine:2560,lite:1130,auto:touch?1540:2200}[quality]||1920)
 renderer.setPixelRatio(Math.min(cap/ratio,quality==='auto'?Math.max(devicePixelRatio,1.12)*resolution:cap/ratio))
 renderer.setSize(w,h,false)
 photo?.size(canvas.width,canvas.height,quality,touch)
 camera.aspect=w/h;camera.updateProjectionMatrix()
}
function lens(dt){
 const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight),a=w/h,portrait=a<1,menu=mode==='title',i=mode==='free'?8:state.part
 // Each angle is composed for the physical extents of the mechanism, not the DOM.
 const [u,b,d,y,z]=menu?[.529,.595,10.8,1.11,0]:[
 [0,.298,6.12,.92,2.38],[0,1.392,9.39,1.58,0],[0,1.314,8.62,1.41,0],[.069,.777,8.95,1.832,.03],[0,1.054,9.14,1.562,.07],[.04,.638,7.24,1.83,.113],[.49,.796,7.165,1.593,.397],[.508,.524,8.17,1.97,.05],[.07,.734,8.54,1.89,0]][i]
 const at=menu?u+(gentle?0:.127*Math.sin(time*.157)):u+yaw
 const tilt=clamp(b+elev,.068,1.547)
 const squareTable=!menu&&portrait&&(i===1||i===2)&&h<670?ease((a-.617)/.318):0
 const frame=portrait?(menu?1.14:i===0?.76:1.025+squareTable*.342)/a:Math.max(1,1.32/a)
 const focusX=portrait?0:menu?.14:i===8?0:.094
 const focusY=portrait?menu?-.174:i===8?0:.105:0
 const fov=35.4
 const target={a:at,b:tilt,d:d*frame*zoom,y,z,x:focusX,h:focusY,tx:0}
 if(i===QUAY&&!menu){
   const progress=clamp(sea.trip.passage-3),pull=ease((progress-.32)/.672)
   const k=gentle?.717:1
   target.tx=.924*pull*k;target.z=lerp(z,1.209,pull*k)
   target.d=lerp(d,3.462,pull*k)*frame*zoom
   target.b=clamp(tilt-.176*pull*k,.111,1.531)
   target.y=lerp(y,1.574,pull)
   if(delay!==null&&!gentle){
    const f=ease((time-delay+2.17)/1.496)
    target.tx=lerp(target.tx,1.12,f)
    target.z=lerp(target.z,1.406,f)
    target.b=lerp(target.b,.612,f)
    target.a=lerp(target.a,.484,f)
    target.d=lerp(target.d,1.739*frame,f)
    target.y=lerp(target.y,1.672,f)
    target.x=lerp(target.x,portrait?0:.043,f)
   }
 }
 if(!camState){camState=target;travel=null}
 let C=camState
 if(travel){
   const t=clamp((time-travel.at)/travel.duration)
   const f=t*t*t*(10+t*(-15+6*t))
   for(const k in target)C[k]=lerp(travel.from[k],target[k],f)
   if(t>=1)travel=null
 }else{
   for(const k in target)C[k]=approach(C[k],target[k],grab?19:9.1,dt)
 }
 const isPush=i===4&&delay!==null
 if(isPush){
  if(delay-time<(gentle?.523:approachLength+.21))veil(true)
  if(!gentle)C=pushIn({...C},a,time-delay)
 }
 if(i===QUAY&&transition?.leg==='back'){
   const age=time-transition.begin
   if(!gentle)C=fromBridge({...C},a,sea.trip.current,age,transition.span,transition.bearing)
   if(age>(gentle?.33:transition.span*.718))veil(false)
   if(age>=transition.span)transition=null
 }
 const sway=gentle||isPush||transition?0:Math.sin(time*1.029)*.004
 camera.fov=fov
 const bounded=Math.min(10.5,C.d)
 camera.fov=360/Math.PI*Math.atan(Math.tan(fov*Math.PI/360)*C.d/bounded)
 camera.position.set(C.tx+Math.sin(C.a)*bounded*Math.cos(C.b),C.y+bounded*Math.sin(C.b)+sway,C.z+Math.cos(C.a)*bounded*Math.cos(C.b))
 camera.lookAt(C.tx,C.y,C.z)
 camera.setViewOffset(w,h,-w*C.x,-h*C.h,w,h)
 camera.updateMatrixWorld()
}
let roomSet
function animate(dt){
 if(__STUDIO__)window.studio?.frameStart?.()
 time+=dt
 if(mode==='photo'){
   plates.render(dt,field=>{
     audio.update(time,state,0,0,0,field)
     inlet.draw(quality)
   })
   if(__STUDIO__)window.studio?.frameEnd?.()
   return
 }
 if(mode==='play'&&!launching){
  state.seconds+=dt
  if(time>=saveAt){save();saveAt=time+5}
  if(delay!==null&&time>=delay)next()
  if(replyAt>=0&&time>=replyAt){
    if(blink+1<m.call.length){
      const n=m.call[++blink];audio.play('pulse',-.21,n)
      $('code').textContent='来电　'+pattern(m.call.slice(0,blink+1))
      const dur=n?.655:.209
      flash=time+dur;replyAt=flash+.363
      $('status').textContent='来电　'+(blink+1)+' / '+m.call.length+'　'+(n?'长':'短')
    }else {replyAt=-1;state.heard=true;sync();save()}
  }
  drainKeys()
  if(time>flash)press=-1
  
 }
 if(tipTime<time)$('toast').classList.remove('show')
 if(atSea&&pilot){
   if(transition?.leg==='out'&&time>=readyAt){transition=null;veil(false)}
   if(state.pilot>voyageT-2.82)veil(true)
   const before=state.pilot
   deckAudio=pilot.update(time,dt,gentle)
   audio.update(time,state,0,0,0,deckAudio)
   inlet.draw(quality);archive.develop(state);lastImage()
   if(!$('passage').hidden){
     const at=pilot
     requestAnimationFrame(()=>{if(atSea&&pilot===at)$('passage').hidden=true})
   }
   if(__STUDIO__)window.studio?.frameEnd?.()
   if(before<voyageT&&state.pilot>=voyageT)check()
   return
 }
 lens(dt)
 dawn=approach(dawn,state.part===END?1:0,.55,dt)
 roomSet.tick(time,dawn)
 moon.color.set(0xb8dbff).lerp(new T.Color(0xffd69d),dawn)
 const lift=clock.tick(state,time,dt,0,grab)
 const lower=relay.tick(state,time,dt,lift)
 const securing=sea.moored
 const slewing=state.part===4&&delay!==null&&!gentle
 const steer=slewing?state.heading+angle((Math.PI-.103)-state.heading)*ease(1-(delay-time)/2.497):undefined
 sea.tick(state,time,dt,lower,time<flash,press,steer)
 if(mode==='play'&&state.part===4)lightReady()
 if(mode==='play'&&state.part===QUAY){
   if(transition?.leg==='back'&&!gentle)registerBridge(camera,sea.boat.g,registration,time-transition.begin)
   if(sea.trip.passage>=4&&!state.berthed){state.berthed=true;audio.play('splash',.47);toast('渡船贴岸，扣好两端的缆绳',1.481);save()}
   if(state.berthed&&state.ropes===3&&delay===null&&sea.pier.attached){
    const [fore,aft]=sea.pier.pull
    const stretch=.31*Math.abs(fore-aft)+.146*(Math.max(fore,aft)-state.tension)
    const surge=clamp(.336+.34*Math.sin(time*1.776)+.214*Math.cos(time*2.32)+7.6*sea.boat.g.position.y+stretch)
    if(clutch&&capstan.held&&capstan.load>=.777)state.helped=true
    capstan.update(sea.pier.impacts&3?0:dt,surge,clutch)
   }
   const landed=sea.pier.impacts||0
   for(let i=0;i<2;i++)if(landed&(1<<i)){
    const pan=i===leftRope?-.432:.432
    audio.play('block',pan,.397);audio.play('key',pan,.361)
   }
   if(landed&4){audio.play('tie',.13,.711);audio.play('block',.26,.542)}
   if(landed&8)audio.play('bell',.087,.447)
   if(securing<.85&&sea.moored>=.85)audio.play('ring',.316,.67)
   dockStatus()
 }
 audio.update(time,state,camState.a,sea.trip.current.velocity,clamp(1.3-zoom))
 renderer.info.reset();sea.water.reflect(scene,camera,touch||quality==='lite');photo.render(scene,camera,time,dawn);lastImage()
 if(__STUDIO__)window.studio?.frameEnd?.()
}
const failure=e=>{
 console.error(e)
 $('boot').style.opacity=1;$('boot').style.pointerEvents='auto'
 $('loading').textContent='无法完成装配。请在开启硬件加速的新版浏览器中重试。'
 $('retry').hidden=false
}
function frame(now){
 requestAnimationFrame(frame)
 if(document.hidden||freeze||dialog.open||polar.active||lanes.active||ledger.visible||archive.visible||plates.visible){last=now;callbackTime=0;return}
 // Use an integer refresh divisor. The 240–280 Hz panels otherwise
 // render multiple copies of a practically stationary clock between inputs.
 const elapsed=now-callbackTime;callbackTime=now
 if(elapsed>1.5&&elapsed<58)sampledRate=lerp(sampledRate,elapsed,elapsed<sampledRate?.085:.016)
 const hz=quality==='lite'||touch?72.2:mode==='title'||mode==='end'?77:quality==='max'?195:146
 const divisor=Math.max(1,Math.ceil(1000/(hz*sampledRate)-.075))
 if(now-last+.29<sampledRate*divisor*.92&&now-last<32)return
 const interval=now-last,dt=clamp(interval*.001,0,.082);last=now
 if(quality==='auto'&&(mode==='play'||mode==='photo')&&!launching&&interval>0){
   frameCounter++
   if(interval>24.4)lateFrames++
   if(now>adaptAt){
    if(frameCounter>41){
     const loaded=lateFrames>frameCounter*.24
     if(lateFrames<frameCounter*.025)recoverFrames++
     else recoverFrames=0
     const next=loaded?Math.max(.626,resolution*.838):recoverFrames>=4?Math.min(1,resolution+.078):resolution
     if(resolution!==next){resolution=next;recoverFrames=0;size()}
    }
    frameCounter=lateFrames=0;adaptAt=now+2850
   }
 }
 try{animate(dt)}catch(err){freeze=true;failure(err)}
}
function pause(){
 if(mode==='boot'||deviceLost||lanes.active||ledger.visible||archive.visible||plates.visible||mode==='photo'&&!plates.scene)return
 plates.blur()
 $('manual').textContent=mode==='photo'&&!$('timeStrip').hidden?'拖动时间轴定格，拖动画面取景。J 换机位，K 播放，L 换天光，F 清屏，点画面恢复，方向键微调，空格拍摄。':mode==='photo'?'拖动取景，滚轮或双指缩放。点倍率归正。出现绿色快门时拍照，错过可重看。':atSea?(pilot?.plot.target===-2?'已通过礁门，白鹭号正驶向栈桥。靠岸后系紧两端缆绳。':'按住船舱跟船走。轮到红灯，找出闪数相符的一盏，照到转绿后，再照回船舱。'):mode==='free'?'拖动空白处环看，滚轮或双指缩放。按 R 归位。':'拖动空白处环看，滚轮或双指缩放。点击「归位」对正机关，翻开值班簿查线索。'
 grab=null;pointers.clear();pilot?.release(null);grip(false)
 $('home').hidden=mode==='title'
 $('restart').hidden=mode==='title'||mode==='photo'
 $('warning').hidden=true;$('settingsActions').hidden=false
 if(state.polar&&atSea)$('manual').textContent=pilot?.plot.target===-2?'出礁门后点船回灯，再拍归航照。靠岸后先系缆，再收绳。':'跟住船舱。照亮对应的红灯，转绿后按闪数点应灯，再照回船舱。出礁门后点船回灯。'
 $('resetText').textContent=state.part===END?'重新开始会替换本次归航照和海图。':'重新开始会重置当前航程。'
 if(mode!=='photo')$('manual').textContent+=quota?'本次进度只保留到关闭页面。':'进度自动保存在此设备。'
 if(!dialog.open){
   dialog.showModal()
   $('manualHeading').focus({preventScroll:true})
   dialog.scrollTop=0
 }
 audio.sleep();save()
}
function resume(){dialog.close();audio.wake();last=performance.now()}
function bind(){
 const menuGuard=new MutationObserver(()=>clearMenuZone())
 for(const node of document.querySelectorAll('dialog'))menuGuard.observe(node,{attributes:true,attributeFilter:['open','data-open','hidden']})
 if(typeof ResizeObserver!=='undefined'){
  const watcher=new ResizeObserver(()=>clearMenuZone())
  for(const node of document.querySelectorAll('dialog'))watcher.observe(node)
 }
 $('book').onclick=openBook
 // Touch events synthesize a click only for the primary finger. Keep
 // tracking the ship with one hand while the other operates a real key.
 function twin(key,fire=key.onclick){
   const taps=new Set()
   let completed=-1,at=-1000
   key.onpointerdown=e=>{
     if(e.pointerType!=='touch'||e.isPrimary)return
     e.preventDefault()
     key.setPointerCapture(e.pointerId)
     taps.add(e.pointerId)
   }
   key.onpointercancel=key.onlostpointercapture=e=>{taps.delete(e.pointerId)}
   key.onpointerup=e=>{
     if(!taps.delete(e.pointerId)||key.disabled||key.hidden)return
     const b=key.getBoundingClientRect()
     if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)return
     e.preventDefault()
     completed=e.pointerId;at=performance.now()
     fire(e)
   }
   key.onclick=e=>{
     if(e.pointerId===completed&&e.pointerType==='touch'&&performance.now()-at<380)return
     fire(e)
   }
 }
 twin($('ack'),e=>{
   if(!accessible()||!atSea)return
   const box=e.currentTarget.getBoundingClientRect()
   pilot?.ack()
   if(!state.pass&&(e.detail||e.pointerType==='touch'))justAnswered={box,until:performance.now()+338}
 })
 twin($('replyHome'),()=>{if(accessible()&&atSea)pilot?.hail()})
 twin($('photograph'))
 $('play').onclick=()=>enter(0)
 $('daily').onclick=()=>enter(dayKey())
 $('center').onclick=center;$('hint').onclick=$('guideHint').onclick=hint
 $('sound').onclick=()=>{muted=!muted;put('mute',muted);audio.open();syncAudio()}
 $('options').onclick=$('menu').onclick=pause
 $('credits').onclick=()=>{
   $('about').showModal()
   $('creditText').scrollTop=0
   $('closeAbout').focus({preventScroll:true})
 }
 $('closeAbout').onclick=()=>$('about').close()
 $('home').onclick=()=>{if(mode==='photo')plates.escape();resume();title()}
 $('resume').onclick=resume
 $('restart').onclick=()=>{$('settingsActions').hidden=true;$('warning').hidden=false;$('confirm').scrollIntoView({block:'nearest'})}
 $('cancelReset').onclick=()=>{$('settingsActions').hidden=false;$('warning').hidden=true}
 $('confirm').onclick=()=>{resume();enter(seed,true)}
 $('openLetter').onclick=()=>archive.open(state)
 $('after').onclick=()=>{mode='free';show(mode);controls();center()}
 $('again').onclick=()=>{pause();$('restart').click()}
 $('quality').onchange=e=>{quality=e.target.value;resolution=1;put('quality',quality);size();animate(0)}
 $('theme').onchange=e=>{songOn=e.target.checked;put('theme',songOn);audio.music(songOn)}
 $('clutch').onchange=e=>{clutch=e.target.checked;put('clutch',clutch)}
 $('gentle').onchange=e=>{gentle=e.target.checked;document.body.dataset.gentle=gentle?'1':'0';put('still',gentle)}
 dialog.oncancel=e=>{e.preventDefault();resume()}
 window.addEventListener('resize',()=>{size();if(dialog.open||ledger.visible||archive.visible)animate(0)})
 let orientation=innerWidth>innerHeight
 window.addEventListener('resize',()=>{
   const landscape=innerWidth>innerHeight
   if(orientation!==landscape){
     grip(false);pilot?.release(null)
     pointers.clear();plates.blur();grab=null
   }
   orientation=landscape
 })
 window.addEventListener('pageshow',safeArea)
 setTimeout(safeArea,1000)
 window.addEventListener('pagehide',save)
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){if((mode==='play'||mode==='photo'&&!plates.visible)&&!ledger.visible)pause();if(!dialog.open)audio.sleep()}
  else {last=performance.now();if(!dialog.open&&!plates.busy)audio.wake()}
 })
 window.addEventListener('blur',()=>{pilot?.release(null);grip(false);plates.blur()})
 document.addEventListener('keyup',e=>{if(e.code==='Space')grip(false)})
 document.addEventListener('keydown',e=>{
  if(archive.visible||plates.visible||lanes.active||polar.active)return
  if(mode==='photo'&&!dialog.open)return plates.key(e)
  if(ledger.visible){if(!e.repeat&&e.code==='KeyB'){e.preventDefault();ledger.close()}return}
  if(e.key==='Escape'&&!dialog.open){e.preventDefault();pause()}
  if(dialog.open||e.repeat)return
  if(mode!=='play'&&mode!=='free')return
  if(e.code==='Space'&&state.part===QUAY&&state.ropes===3){e.preventDefault();grip(true)}
  if(state.part===QUAY&&e.key==='1')lash(leftRope)
  if(state.part===QUAY&&e.key==='2')lash(1-leftRope)
  if(e.code==='Space'&&atSea&&accessible()&&state.polar&&state.pass){e.preventDefault();pilot?.ack();return}
  if(e.code==='Space'&&atSea&&accessible()&&pilot?.plot.target===-2){e.preventDefault();pilot.hail()}
  if(e.code==='KeyP'&&mode==='play'&&atSea)archive.press()
  if(e.code==='KeyB')openBook()
  if(e.key==='h')hint()
  if(e.key==='r')center()
 })
}
// A restored GL context has lost its generated PMREM, water buffers and
// shadow textures. Rebuild from the last valid checkpoint rather than drawing
// one frame of stale targets. The recovery view does not depend on WebGL.
canvas.addEventListener('webglcontextlost',e=>{
 e.preventDefault()
 if(deviceLost)return
 deviceLost=true;freeze=true
 grab=null;pointers.clear();audio.sleep()
 if(mode==='play'||mode==='free'||mode==='end'){
  save()
  try{sessionStorage.setItem('guideng.restore',JSON.stringify({seed,end:mode==='free'}))}catch{}
 }
 if($('about').open)$('about').close()
 if(dialog.open)dialog.close()
 if(ledger.visible)ledger.close()
 if(lanes.active)lanes.close()
 polar.close()
 if(archive.visible)archive.close()
 plates.escape()
 mode='boot';show(mode)
 $('boot').style.opacity='1';$('boot').style.pointerEvents='auto'
 $('loading').textContent=quota?'显示连接中断。正在重新装配。':'显示连接中断。进度已记录，恢复后将自动重新装配。'
 $('retry').hidden=false
},false)
canvas.addEventListener('webglcontextrestored',()=>{
 if(deviceLost)location.reload()
})
const assemblyStage=async(stage,message)=>{
 $('loading').textContent=message
 $('boot').style.setProperty('--step',String(stage))
 if(__STUDIO__)(window.loadProgress??=[]).push([stage,message,+performance.now().toFixed(2)])
 // Give the compositor a chance to display the next real loading stage.
 await new Promise(done=>requestAnimationFrame(()=>setTimeout(done,0)))
}
async function start(){
 syncAudio()
 await assemblyStage(.055,'接通值班室电源')
 renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 renderer.info.autoReset=false
 plate=dissolve(renderer)
 photo=photographic(renderer)
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.035
 scene=new T.Scene();camera=new T.PerspectiveCamera(35.4,1,.05,75)
 size()
 await assemblyStage(.18,'正在检查灯镜与底片')
 materialBudget(touch,quality)
 work=await stock(scene,renderer,quality==='lite'||touch&&quality==='auto')
 await assemblyStage(.41,'正在装配航路仪')
 hemi=new T.HemisphereLight(0xb7d3f2,0xc57842,.099);scene.add(hemi)
 const key=new T.DirectionalLight(0xffd592,1.35)
 key.position.set(-4.62,5.05,-3.249);key.castShadow=true
 key.shadow.mapSize.setScalar(touch?1024:2048)
 Object.assign(key.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:1,far:19})
 key.shadow.normalBias=.008;key.shadow.bias=-.00022;key.shadow.radius=2.6
 scene.add(key)
 moon=new T.DirectionalLight(0xb8dbff,1.02);moon.position.set(1.51,4.7,-5.62);scene.add(moon)
 roomSet=room(scene,work)
 weld(roomSet.world);foundry(roomSet.world,work);tighten(roomSet.world)
 await assemblyStage(.56,'装入星盘与铜轨')
 ;({rig,clock,relay,sea}=await assemble(scene,work,m,hit,renderer))
 title()
 show('boot');mode='boot'
 await assemblyStage(.72,'正在校准灯塔与镜面')
 // Warm the real framebuffer configurations. In particular, prepare both
 // instancing and the reflected lantern with exactly the same light count
 // as the live scene. Never mutate save data or enter a playable chapter.
 const preview={...state,part:3,leg:0}
 mode='title';lens(0);mode='boot'
 relay.init(preview,m);sea.init(preview,m);sea.tick(preview,0,0,1,false,-1)
 relay.axle.visible=true;relay.g.visible=true
 await commission(renderer,scene,camera,plate,photo)
 if(deviceLost)return
 await assemblyStage(.91,'核对十七号航标')
 sea.water.reflect(scene,camera,touch||quality==='lite')
 photo.render(scene,camera,0,0)
 $('boot').style.setProperty('--step','1')
 bind()
 title()
 try{
   const item=JSON.parse(sessionStorage.getItem('guideng.restore'))
   sessionStorage.removeItem('guideng.restore')
   if(item&&Number.isSafeInteger(item.seed)&&read(keyFor(item.seed))){
    enter(item.seed);camState=null
    if(item.end&&state.part===END){mode='free';show(mode);controls()}
    else if(mode==='play')pause()
   }
 }catch{}
 animate(0)
 if(__STUDIO__){
  window.studio={station,get field(){return plates},async seaTrial(){return preheat()},get pilot(){return pilot?.debug()??null},get capstan(){return {load:capstan.load,held:capstan.held,brake:capstan.brake}},get inlet(){return inlet},get state(){return JSON.parse(JSON.stringify(state))},get mission(){return m},get info(){return {draws:renderer.info.render.calls,tri:renderer.info.render.triangles,tex:renderer.info.memory.textures,geo:renderer.info.memory.geometries,mode,dt:last,ready:accessible(),time,replyAt,wait,delay,rot:sea.rot}},get view(){return {roomSet,transition,plate,clock,rig,sea,camera,renderer,scene,work,relay,audio,hits,photo}},
   cut(i,left=4){
     if(i!==4&&i!==PILOT)throw Error('unsupported shot')
     state=fresh(seed);state.part=i;state.wound=32;state.rings=m.order.map(x=>mod(-x,8));state.turns.fill(0);state.reply=m.signal.slice();state.leg=3;state.heading=bearings[m.course[2]]
     if(i===PILOT){state.marks=4;state.pilot=voyageT-left}
     mode='play';show(mode);resetScene();controls();sync();camState=null
     if(i===PILOT)prepareWatch()
     else {wait=time+.04;check()}
     animate(0)
   },hold(t){freeze=t},render(dt=0){animate(dt)},enter,save,center,action,point(x,y,z){const q=v(x,y,z).project(camera);return [(q.x+1)*innerWidth/2,(1-q.y)*innerHeight/2]},goto(i){state=fresh(seed);state.part=i;if(i>0)state.wound=notches;if(i>1)state.rings=m.order.map(x=>mod(-x,8));if(i>2)state.turns.fill(0);if(i>3)state.reply=m.signal.slice();if(i>4)state.leg=3;if(i>PILOT){state.marks=4;state.pilot=voyageT}if(i>QUAY){state.berthed=true;state.ropes=3;state.tension=1}mode=i===END?'end':'play';show(mode);resetScene();controls();sync();camState=null;if(i===PILOT)prepareWatch();animate(0)}}
 }
 last=performance.now();requestAnimationFrame(frame)
}
start().catch(failure)
