import * as T from 'three'
import {stationKeeper} from './hold.js'
import {telegraph} from './north.js'
import {encounter} from './crossing-visitor.js'
import {channelAt} from './channel.js'
import {departure,pullAway} from './match.js'
import {crossing,exitPoint} from './pilotage.js'
import {v} from './workshop.js'
import {clamp,ease,lerp,approach,angle,voyageT,mod,prng} from './mechanism.js'

const arc=(x,a,b)=>ease((x-a)/(b-a))
const between=(a,b,u)=>a.map((x,i)=>lerp(x,b[i],u))
const empty=-3
// Viewpoints are surveyed in the same coordinate system (metres) as
// the fairway. The action can stop at any point along these moves.
export function tracking(t,p,aspect,steady=false,clock=0){
 const {x,z}=p
 const narrow=clamp((1.38-aspect)/.87),tall=clamp((.94-aspect)/.47)
 const c=arc(t,0,11),b=arc(t,10,24),u=arc(t,25,37),d=arc(t,29,55)
 const settle=arc(t,44,55.25)
 const first=between([-23.82,9.437,44.7],[-26.3,10.67,42.21],c)
 const stern=between([9.12,13.82,46.37],[11.16,8.93,70.23],d)
 const board=between(first,stern,b)
 const dest=between([3.6,6.734,-42.19],[-2.63,7.96,-33.8],c)
 const second=between(dest,[-.574,6.7,-29.9],b)
 const look=between(second,[x,4.5+settle*.39,z],u)
 // A tighter, slanting look into the channel through the breakwater.
 const side=steady?0:Math.sin(Math.PI*arc(t,28,54))
 board[0]+=side*2.3-9.34*settle
 board[1]-=side*4.83+.86*settle
 board[2]-=side*1.12-2.817*settle
 board[1]+=narrow*2.781*(1-u)
 const focus=lerp(39.35,36.79,b)+1.2*d+1.083*settle
 let fov=2*Math.atan(Math.tan(focus*Math.PI/360)*Math.max(1,Math.min(2.43,1.46/aspect)))*180/Math.PI
 if(narrow>0&&t<39){
   const bearing=(px,pz)=>Math.atan2(px-board[0],board[2]-pz)
   const left=bearing(-32.71,-39.6)
   const rightShip=bearing(x+3.7,z)
   const mark=bearing(22.6,-28)
   const near=bearing(2.48,1.27)
   // A smooth union of the critical sight lines. After the long jetty
   // the red starboard mark is already green and can leave the frame.
   const farSide=lerp(mark,near,arc(t,20.13,26.83))
   const right=.5*(rightShip+farSide+Math.hypot(rightShip-farSide,.079))
   const blend=narrow*(1-arc(t,27,39))
   const center=(left+right)*.5
   const yaw=Math.atan2(look[0]-board[0],board[2]-look[2])
   look[0]=board[0]+(board[2]-look[2])*Math.tan(lerp(yaw,center,blend))
   const need=360/Math.PI*Math.atan(Math.tan((right-left)*.5+.108)/aspect)
   fov=lerp(fov,Math.max(fov,need),blend)
 }
 const sway=steady?0:1
 board[1]+=sway*(.098*Math.sin(clock*.817)+.042*Math.sin(clock*1.62+.741))
 look[0]+=sway*.161*Math.sin(clock*.55)
 look[1]+=sway*.059*Math.cos(clock*.847+1.91)
 const roll=sway*(.0027*Math.sin(clock*.754)+.00116*Math.cos(clock*1.29))
 return {from:board,to:look,fov,roll}
}
// Keep the direction of the sweep when the ferry coasts, and leave a
// full ten seconds for the return to the high, sheltered viewpoint.
export function whaleCamera(view,a,progress,aspect){
 const lean=arc(a,1.02,9.971)*(1-arc(a,11.39,20.127))*arc(progress,17.184,21.85)
 if(lean<=0)return view
 const narrow=1-arc(aspect,.83,1.63)
 view.from=between(view.from,[-7.026,8.073+narrow*2.196,30.117+narrow*10.568],lean)
 view.to=between(view.to,[-3.983+narrow*.242,7.97-narrow*1.968,-9.54],lean)
 view.fov+=lean*(2.97+narrow*10.813)
 return view
}
const names=['外礁','长堤','窄门']
const words=['','一','两','三']
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const st=(o,x,y)=>o.style.transform='translate3d('+x.toFixed(2)+'px,'+y.toFixed(2)+'px,0)'
export function rescue(H,s,m,{audio,event,toast,$,touch,openShot=false,fauna=null,save=()=>{}}){
 const plot=crossing(s,onEvent),tower=H.U.lensAt.value
 const r=prng(4519+s.seed)
 const camera=H.camera,aim=v(-11,2,-50),desired=aim.clone(),course=v(),temp=v()
 const ship=v(),bow=v(),stern=v(),mark=v(),screen=v(),proj=v(),unit=v()
 const ray=new T.Raycaster(),pointer=new T.Vector2()
 const monitors=[v(),v(),v(),v()]
 const ring=$('finder'),cue=$('helpSight')
 let runout=0,lifetime=0,steer=empty,pointerId=null,fire=0,assist=0,now=0,pan=.3
 let sharp=0,lock=empty,commanded=-1,tag='',called=0,bearing=0,tilt=0,reach=0
 let lift=0,knock=0,skyAt=5.74,thunder=-1,lightning=-1,lastIncident=0
 let power=.77,lastRange=-1,relative=0,thunderPan=0,bolts=0
 let rebuff=-10
 let signalAt=-10,responseTick=-1,callStrength=0,answered=0
 function hail(manual=true){
   if(s.pilot<exitPoint||s.pilot>52.94||s.signalled)return false
   signalAt=now;responseTick=-1
   s.signalled=manual?'keeper':'automatic'
   if(manual)s.moves++
   if(manual&&s.polar&&s.echoes===7)s.november=Math.max(47.31,s.pilot+.76)
   event('reply',manual?1:0)
   return true
 }
 function answer(){
   if(!s.signalled&&s.pilot>=50.86)hail(false)
   const t=now-signalAt
   if(t<0||t>3.7){answered=0;callStrength=0;return}
   const pulse=(a,b)=>arc(t,a,a+.06)*(1-arc(t,b,b+.064))
   callStrength=pulse(0,.259)+pulse(.493,.731)
   answered=pulse(1.217,1.5)+pulse(1.776,2.14)
   const tick=t<.493?0:t<1.217?1:t<1.776?2:t<2.31?3:4
   if(tick!==responseTick){
    responseTick=tick
    if(tick<2)audio.play('tap',-.381,0)
    if(tick===2)audio.play('order',pan,.65)
    if(tick===4)audio.play('bell',pan,.435)
   }
 }
 const speaker=v(),rocks=v()
 const cursor=new T.Vector2(-1,-1)
 H.reset()
 function relay(i,reply=false){
   const p=H.markers.buoys[i].point
   const near=p.distanceTo(camera.position)
   const x=clamp(monitors[i+1].x/innerWidth*2-1,-.9,.9)
   // Early reflection from the masonry at the foot of the tower.
   const path=p.distanceTo(tower)+tower.distanceTo(camera.position)
   const az=clamp(project(tower).x/innerWidth*2-1,-.86,.86)
   audio.markBell(x,near,az,path,i,reply)
 }
 const tend=stationKeeper(s)
 const signals=telegraph(s,m,{$,audio,save,toast,reply:i=>relay(i,true)})
 const visitor=encounter(H,s,fauna,audio,save)
 if(s.lane<0)audio.observe(false)
 function onEvent(name,i){
   if(name==='acquire'){
    fire=1.16;audio.play('order',pan,.843);audio.play('horn',pan,.761,ship.distanceTo(camera.position)/340.7);toast('白鹭号看见光了',1.92)
   }else if(name==='light'){
    relay(i)
    visitor.disturb(H.markers.buoys[i].point,2.36)
    signals.light(i)
    fire=.87;toast(s.polar?'应灯'+words[m.flashes[i]]+'下，再照回船舱':names[i]+'已回应，照回白鹭号',1.7)
   }else if(name==='miss'){
    rebuff=now
    audio.play('block',-.264,.49)
    toast('这盏不对，找每组闪'+words[m.flashes[plot.target]]+'下的红灯',2.01)
   }else if(name==='wait'){
    if(plot.target>=0)toast('红灯分组闪烁，照住每组闪'+words[m.flashes[plot.target]]+'下的那一盏',3.17)
    else toast('拖动光束，跟住白鹭号的暖色船舱',2.84)
   }else if(name==='safe'){
    audio.play('horn',pan,.931,ship.distanceTo(camera.position)/340.7);fire=1.51;lift=1.2
   }
   event(name,i)
 }
 function project(a,o=proj){
   o.copy(a).project(camera)
   o.x=(1+o.x)*innerWidth*.5;o.y=(1-o.y)*innerHeight*.5
   return o
 }
 function toShip(x,y){
   // Hit the silhouette between the two wheelhouses, not a single point
   // in the middle of the steam funnel.
   const dx=bow.x-stern.x,dy=bow.y-stern.y
   const u=clamp(((x-stern.x)*dx+(y-stern.y)*dy)/(dx*dx+dy*dy+.001))
   return Math.hypot(x-stern.x-dx*u,y-stern.y-dy*u)
 }
 function locate(x,y,active=true){
   const pixel=innerHeight/(2*Math.tan(camera.fov*Math.PI/360))
   let best=empty,dmin=1.001
   const pad=touch?24:15
   const rp=4.8*pixel/Math.max(2,ship.distanceTo(camera.position))
   const ds=toShip(x,y)/(pad+rp)
   if(ds<dmin){best=-1;dmin=ds}
   for(let i=0;i<3;i++){
    const pos=monitors[i+1]
    const d=Math.hypot(x-pos.x,y-pos.y)/(pad+pixel*2.46/H.markers.buoys[i].point.distanceTo(camera.position))
    // Inside the projected wheelhouse a nearby buoy must not steal
    // an already commanded follow. The lit lens keeps its own centre.
    const shipFirst=plot.target<0&&ds<.68
    if(d<dmin&&(!shipFirst||d+.218<ds)){dmin=d;best=i}
   }
   if(!active)return best
   if(best===-1){
     desired.copy(ship)
     commanded=s.pilot
   }else if(best>=0)desired.copy(H.markers.buoys[best].point)
   else{
     pointer.set(2*x/innerWidth-1,1-2*y/innerHeight)
     ray.setFromCamera(pointer,camera)
     const r=ray.ray
     const d=clamp(-r.origin.y/Math.min(-.018,r.direction.y),10,159)
     desired.copy(r.direction).multiplyScalar(d).add(r.origin)
     desired.y=clamp(desired.y,.29,27)
   }
   if(steer!==best&&best!==empty&&now>knock){audio.play('ring',x/innerWidth*2-1,.34);knock=now+.24}
   steer=best
   return best
 }
 function point(id,x,y,down=false){
   if(plot.target===-2)return down&&locate(x,y,false)===-1?hail():false
   if(lifetime<.36)return false
   if(down){
     if(pointerId!==null)return false
     pointerId=id;called++;s.moves++;plot.newCommand()
   }
   if(id!==pointerId)return false
   cursor.set(x/innerWidth,y/innerHeight)
   locate(x,y)
   if(down&&s.lane>0&&steer===empty&&desired.y<1.71){visitor.disturb(desired,2.143);audio.play('tick',clamp(2*x/innerWidth-1,-1,1),.73)}
   return true
 }
 function release(id){if(id===pointerId||id==null)pointerId=null}
 function cueLight(){
   assist=7
   const target=plot.target
   return target===-2?'已驶入避风水道。':target<0?'把光圈移到橙色船舱上。拖着它跟船走，移开后渡船会减速。':'把光圈移到标出的红灯上，等它变成常亮的绿灯。'
 }
 function aimAt(){
   const spot=H.U.lensAt.value
   const intro=openShot?lifetime-departure:lifetime
   if(intro<.94&&steer===empty&&!called){
    const turn=ease((intro+departure-.124)/(departure-.203))
    desired.set(lerp(-1.18,-4.8+Math.max(0,intro)*6.89,turn),lerp(7.36,1.756,turn),lerp(53.74,-63.82,turn))
   }
   if(plot.target===-2){steer=-1;desired.copy(ship)}
   else if(pointerId!==null)locate(cursor.x*innerWidth,cursor.y*innerHeight)
   else if(steer>=0)desired.copy(H.markers.buoys[steer].point)
   else if(steer===-1&&s.pilot-commanded<1.283)desired.copy(ship)
   course.subVectors(desired,spot)
   return [Math.atan2(course.x,-course.z),Math.atan2(course.y,Math.hypot(course.x,course.z)),Math.max(4,course.length())]
 }
 function train(dt){
   const [a,b,d]=aimAt()
   if(!reach){bearing=a;tilt=b;reach=d}
   const diff=angle(a-bearing)
   const max=(touch?3.179:3.381)*dt
   bearing+=clamp(diff*(1-Math.exp(-dt*13.31)),-max,max)
   tilt=approach(tilt,b,14.47,dt)
   reach=approach(reach,d,12.87,dt)
   const h=Math.cos(tilt)
   unit.set(h*Math.sin(bearing),Math.sin(tilt),-h*Math.cos(bearing))
   aim.copy(unit).multiplyScalar(reach).add(tower)
   lock=empty
   if(steer!==empty){
    const p=steer===-1?ship:H.markers.buoys[steer].point
    course.subVectors(p,tower)
    const dist=course.length()
    const gap=course.distanceTo(temp.copy(unit).multiplyScalar(dist))
    const allowed=1.97+dist*(steer===-1?.081:.049)
    if(gap<allowed&&Math.abs(reach-dist)<(steer===-1?12:6.82))lock=steer
   }
   const intensity=lock>=0?.84:lock===-1?.677:.631
   power=approach(power,intensity+fire*.211,5.37,dt)
   H.aimAt(aim,power*(1.+.713*callStrength))
 }
 function paint(){
   const q=project(aim,screen),target=plot.target
   const at=target>=-1?monitors[target+1]:monitors[0]
   const visual=target===-2
   ring.hidden=visual||lifetime<.413
   if(!ring.hidden){
    st(ring,q.x,q.y)
    const lit=lock===target
    const missed=!lit&&now-rebuff<1.08&&lock>=0
    const tone=lit?'hit':missed?'error':lock===empty?'free':'other'
    if(ring.dataset.tone!==tone)ring.dataset.tone=tone
    const progress=target===-1&&s.marks>0&&!s.reacquire?plot.sight:plot.hold
    $('focusArc').setAttribute('stroke-dashoffset',String((1-(lit?progress:0))*100))
   }
   cue.hidden=visual||!(assist>0||plot.lost>10.3)
   if(!cue.hidden)st(cue,at.x,at.y)
   const signalPhase=s.signalled?now-signalAt>1.24?2:1:0
   $('replyHome').hidden=!visual||!!s.signalled||s.pilot>51
   const pending=s.polar&&s.pass
   const gap=pending?m.flashes[pending.i]-pending.count:0
   const textId=gap+':'+signalPhase+':'+target+':'+Number(plot.lost>1.17)+':'+s.marks+':'+Number(s.pilot>30)+':'+Number(plot.speed<.05)
   if(textId!==tag){
    tag=textId
    const beacon=target>=0
    const title=visual?(signalPhase===2?'船灯回应了':signalPhase===1?'岸灯两闪':'已过礁门'):beacon?names[target]+'　·　每组闪'+words[m.flashes[target]]+'下':!s.marks?'找到白鹭号':s.pilot>30?'穿过礁门':'跟住白鹭号'
    const detail=visual?(signalPhase===2?'白鹭号正驶向十七栈桥':signalPhase===1?'等船上的灯亮起来':'船已接管航向。点船回灯，或稍等自动回应。'):beacon?'照住对应的红灯，直到它转绿':!s.marks?'点按船舱，把灯光留在船上':plot.lost>1.17?'光束偏了，重新照准船舱':'按住拖动光束，跟着船走'
    $('guideTitle').textContent=pending?'向'+names[pending.i]+'应灯':title
    $('guideNote').textContent=pending?'还差'+words[gap]+'下，随后照回船舱':detail
    $('pilotHud').classList.toggle('safe',visual)
    $('lampDots').textContent=beacon?'● '.repeat(m.flashes[target]).trim():''
    for(let k=0;k<3;k++){
     const node=$('gate'+k)
     node.className=s.marks>k+1?'passed':target===k?'current':''
    }
   }
   $('runway').style.transform='scaleX('+plot.progress.toFixed(5)+')'
 }
 function weather(dt,steady){
   if(now>skyAt){
    lightning=now;skyAt=now+14+r()*13.391
    const facing=H.camera.getWorldDirection(temp)
    const half=Math.atan(H.camera.aspect*Math.tan(H.camera.fov*Math.PI/360))
    const offset=(bolts%2?.493:-.39)+.141*(r()-.5)
    const az=Math.atan2(facing.x,-facing.z)+offset*half
    const fork=H.bolt.light(H.camera.position,az,778+r()*574,Math.floor(r()*6235161),steady||bolts%3===1)
    H.U.storm.value.copy(fork.direction)
    thunder=now+fork.distance/340.7;thunderPan=offset;bolts++
   }
   if(thunder>=0&&now>thunder){
    audio.play('thunder',thunderPan,.789)
    thunder=-1
   }
   const f=now-lightning
   const k=lightning<0||steady?0:Math.exp(-f*9.326)+.452*Math.exp(-Math.abs(f-.164)*21.39)
   return {strike:k,weather:1-.459*arc(s.pilot,33.26,52)+.051*Math.sin(now*.347)}
 }
 function update(t,dt,steady){
   lifetime+=dt;now=lifetime
   fire=Math.max(0,fire-dt);assist=Math.max(0,assist-dt)
   answer()
   callStrength+=signals.update(steady)
   const p=plot.pose
   if(tend(p,dt)){
     audio.play('order',pan,.831)
     audio.play('horn',pan,.431,ship.distanceTo(camera.position)/340.7)
     fire=1.063
   }
   if(s.pilot>=voyageT){
     // The last third of a second tracks the wheelhouse beyond the chart.
     // Keep the screws and wake tied to motion through the optical match.
     const forward=channelAt(voyageT)
     p.speed=forward.speed
     runout+=plot.excess*p.speed
     p.x-=Math.sin(p.yaw)*runout;p.z-=Math.cos(p.yaw)*runout
   }
   const view=tracking(s.pilot,p,innerWidth/innerHeight,steady,now)
   if(s.lane<0&&!steady&&s.breach!=null)whaleCamera(view,s.seconds-s.breach,s.pilot,innerWidth/innerHeight)
   if(openShot&&lifetime<departure)pullAway(view,tower,innerWidth/innerHeight,lifetime)
   const storm=s.polar?{polar:true,bank:s.lane,strike:0,mild:steady,comet:s.november==null?-10:s.pilot-s.november,weather:.711-.177*arc(s.pilot,31,49)+.036*Math.sin(now*.291)}:weather(dt,steady)
   const sector=1-arc(s.pilot,29,44)
   if(s.lane)storm.weather*=1+sector*(s.lane<0?-.191:.057)
   H.update(now+3.7,dt,{...p,...view,...storm,glow:s.polar?Math.max(.202,visitor.glass()*.674):visitor.glass(),counts:m.flashes,lit:Math.max(0,s.marks-1),flash:fire>0||answered>.09||!s.marks&&now%2.72<.739})
   visitor.tick(now+3.7,dt,storm.weather)
   const g=H.vessel.g
   ship.set(0,4.923,-1.179).applyMatrix4(g.matrixWorld)
   project(ship,monitors[0])
   project(temp.set(0,4.17,-8.18).applyMatrix4(g.matrixWorld),bow)
   project(temp.set(0,4.17,8.18).applyMatrix4(g.matrixWorld),stern)
   for(let i=0;i<3;i++)project(H.markers.buoys[i].point,monitors[i+1])
   pan=clamp(monitors[0].x*2/innerWidth-1,-1,1)
   const oldTarget=plot.target
   train(dt);plot.update(dt,lock)
   if(plot.target!==oldTarget){assist=0;event('change',plot.target)}
   paint()
   const range=ship.distanceTo(camera.position)
   if(lastRange>=0&&dt>.001)relative=approach(relative,(range-lastRange)/dt,4.14,dt)
   lastRange=range
   let breaker=-1
   for(const point of H.atmosphere.shared.surge.value){
     const pos=temp.set(point.x,point.y,point.z)
     const intensity=point.w*(.49+.65/(1+pos.distanceTo(camera.position)*.018))
     if(intensity>breaker){breaker=intensity;rocks.copy(pos)}
   }
   // Wheelhouses mask the valve gear when heard from either bow.
   g.worldToLocal(temp.copy(camera.position))
   const shelter=ease((Math.abs(temp.z)-6.6)/16)*(1-ease((Math.abs(temp.x)-.6)/9))*(1-ease((temp.y-7)/17))
   speaker.copy(ship).applyMatrix4(camera.matrixWorldInverse)
   rocks.applyMatrix4(camera.matrixWorldInverse)
   return {polar:!!s.polar,speed:p.speed,effort:p.helmWork||0,pan,shelter,distance:p.distance,range,weather:storm.weather,pressure:H.atmosphere.shared.pressure.value,slam:H.atmosphere.slam,lock,turn:angle(Math.atan2(desired.x-tower.x,tower.z-desired.z)-bearing),bearing,
    local:speaker.toArray(),rocks:rocks.toArray(),breaker,relative,throttle:s.pilot>=voyageT?1:plot.speed,pilot:s.pilot,locating:plot.target>=0}
 }
 function debug(){
  return {visitor:visitor.phase,points:monitors.map(p=>[p.x,p.y]),finder:[screen.x,screen.y],target:plot.target,held:plot.hold,lock,steer,pose:plot.pose,lifetime,sight:plot.sight}
 }
 return {update,point,release,hail,ack:signals.send,hint:cueLight,debug,plot,world:H}
}