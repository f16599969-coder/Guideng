import {fillet} from './etch-plates.js'
import {relaySleeve,pad} from './etch-hinges.js'
import {align} from './etch-gears.js'
import {surfacePass,chasing} from './etch-surface.js'
import * as T from 'three'
import {group,mesh,box,cylinder,ball,bezel,band,loop,flat,ring,rod,wire,glow,material,basic,polar,screw,bolts,reeded,cog,fuse,dynamic,canvasMap} from './workshop.js'
import {stamps,weld} from './batch.js'
import {plate,rose,ticks,label,circle,stroke,gold,ivory,emblem} from './engrave.js'
import {TAU,approach,connect,angle,clamp,ease} from './mechanism.js'
export const pitch=.716
export function buildRelay(scene,M,mission,hit){
 const axle=group(scene,0,1.588,-2.512)
 const g=group(axle,0,1.105-1.588,2.512)
 g.scale.set(.93,.76,.93)
 // The return face is a working harbour chart. The straight-edged
 // strap hinges pass through slots inside the brass collar.
 for(const s of [-1,1]){
   const strap=group(axle,.362*s)
   const arm=wire(strap,M.old,[[0,-.076,.022],[0,-.146,.222],[0,-.381,.413],[0,-.477,.536],[0,-.477,.726]],.044,10,6)
   arm.scale.x=1.84
   relaySleeve(strap,M,s)
 }
 weld(axle,[g])
 const back=group(g,0,-.086,0)
 back.rotation.x=Math.PI
 const typhoon=canvasMap(1536,1536,(c,w,h)=>{
   c.fillStyle='#123737';c.fillRect(0,0,w,h);c.translate(768,768)
   const bronze='#b9975c'
   for(let i=-6;i<7;i++){
     stroke(c,[[115*i,-768],[115*i,768]],'#2e5150',1)
     stroke(c,[[-768,115*i],[768,115*i]],'#2e5150',1)
   }
   for(let i=1;i<9;i++)circle(c,0,0,i*77,null,'#52736a',1.8)
   for(const r of [622,631,692,741,746])circle(c,0,0,r,null,bronze,2)
   ticks(c,360,736,708,694,bronze,5,1.51)
   for(let i=0;i<24;i++){
    label(c,String(i*15).padStart(3,'0'),0,-662,23,gold,'Georgia, serif')
    c.rotate(TAU/24)
   }
   rose(c,0,-9,383)
   for(const [k,i] of [4,5,2,0,7,6,1,3].entries()){
    const x=Math.sin(k*TAU/8)*493,y=-Math.cos(k*TAU/8)*493
    circle(c,x,y,81,'#0b2e31',bronze,2)
    circle(c,x,y,72,null,bronze,1)
    emblem(c,i,x,y,93,ivory)
   }
   // Broken plot line and tiny brass sounding marks.
   c.setLineDash([7,8]);stroke(c,[[-623,10],[-412,-198],[-250,-179],[10,120],[354,214],[527,126]],'#f9b280',2.7)
   for(const [x,y] of [[-412,-198],[-250,-179],[10,120],[354,214]])circle(c,x,y,5,'#ffca83')
   c.setLineDash([]);c.fillStyle='#123736';c.fillRect(-201,544,402,75)
   label(c,'霧  岬  港   ·   十  七',0,585,34,gold)
 })
 const chart=ring(back,chasing(material(0xffffff,.48,.24,{map:typhoon}),M,0,.42,2.24),.0001,2.239,.003)
 chart.castShadow=false
 fillet(back,M.brass,2.243,.012,.004)
 bezel(g,M.enamel,2.279,.166,0)
 band(g,M.old,2.255,.114,.094,.125)
 loop(g,M.pale,2.235,.012,.184)
 const drive=[]
 for(let side of [-1,1]){
  for(let parity of [-1,1]){
   const tooth=Math.hypot(.295,.302)/31
   const c=cog(g,M,18*tooth,.178,18,side*1.668,parity*.841,M.brass)
   const d=cog(g,M,13*tooth,.18,13,side*1.963,parity*.539,M.copper)
   drive.push([c,1,0],[d,-18/13,align(c,d,18,13)])
  }
 }
 const light=material(0xffc175,.39,.35,{emissive:0xff8219,emissiveIntensity:1.84})
 const src=[[4,-1],[3,1],[15,1]]
 const lamps=src.map(([i,s],k)=>{
  const x=s*1.832,z=((i>>2)-1.5)*pitch
  rod(g,M.old,[x,.243,z],[s*1.412,.243,z],.077,10)
  cylinder(g,M.dark,.196,.121,x,.16,z,28)
  loop(g,M.pale,.165,.027,.231,x,z,32)
  const bulb=dynamic(ball(g,k?M.dim:M.light,.139,x,.229,z))
  bulb.scale.y=.7
  return bulb
 })
 flat(g,plate('霧 岬   ·   幹 線',612,156),1.41,.353,0,.109,-1.771)
 flat(g,plate('E L E C T R I C     ·    Ⅰ    Ⅱ',790,148),1.52,.283,0,.11,1.785)
 for(let s of [-1,1])for(let p of [-1,1])screw(g,M,s*1.146,.095,p*1.631,.069)
 // Each rotor stays addressable, but the visible moving parts share geometry.
 const batches=[],blank=new T.Group(),armFrame=new T.Matrix4(),pivot=new T.Matrix4()
 const part=(source,count=16,alt=null)=>{
  source.updateMatrix()
  const m=source.matrix.clone(),primary=stamps(g,source.geometry,source.material,count)
  const hot=alt?stamps(g,source.geometry,alt,count):null
  batches.push(primary);if(hot)batches.push(hot)
  return (pose,lit=false)=>(lit&&hot?hot:primary).set(m,pose)
 }
 const dial=part(bezel(blank,M.iron,.324,.136,0,0,0,.027,44))
 const edge=part(fillet(blank,M.old,.292,.014,.067,40))
 const track=part(box(blank,M.copper,.118,.048,.359,0,.091,-.181,.014),40)
 const guide=part(box(blank,M.old,.046,.019,.359,0,.118,-.181,.005),40,light)
 const hub=part(cylinder(blank,M.old,.113,.056,0,.113,0,22))
 const gem=ball(blank,M.dim,.078,0,.137,0,14);gem.scale.y=.59
 const lens=part(gem,16,M.light)
 const rotors=mission.tiles.map((mask,i)=>{
  const x=(i%4-1.5)*pitch,z=((i>>2)-1.5)*pitch
  const socket=group(g,x,.109,z),axis=group(socket,0,.083,0)
  box(socket,M.dark,.702,.035,.702,0,0,0,.032)
  box(socket,M.old,.674,.028,.674,0,.021,0,.03)
  const arms=[]
  for(let d=0;d<4;d++){
   if(mask&(1<<d))arms.push(new T.Matrix4().makeRotationY(-d*TAU/4))
  }
  const tap=box(socket,M.hit,.717,.226,.716,0,.133,0,0)
  hit(tap,'tile',i,[x*.93,1.272,z*.93])
  socket.updateMatrix()
  return {axis,arms,x,z,live:false,countdown:0,target:0}
 })
 weld(g,drive.map(d=>d[0]))
 let net,cache='',lower=0,dirty=true
 function draw(){
   for(const instance of batches)instance.begin()
   for(const {axis,arms,live} of rotors){
     axis.updateMatrix()
     pivot.multiplyMatrices(axis.parent.matrix,axis.matrix)
     dial(pivot);edge(pivot);hub(pivot);lens(pivot,live)
     for(const a of arms){
       armFrame.multiplyMatrices(pivot,a)
       track(armFrame);guide(armFrame,live)
     }
   }
   for(const instance of batches)instance.done()
   dirty=false
 }
 function refresh(s,reset=false){
   if(reset||cache!==s.turns.join('')){
    cache=s.turns.join('');net=connect(mission.tiles,s.turns)
    // Trace travel from the source. A wave reaches the glass beads in
    // electrical order, not in the construction order of the tile array.
    const order=[...net.live]
    rotors.forEach((piece,i)=>{
     const {axis}=piece
     const on=net.live.has(i)
     if(reset||!on){
       piece.live=on;piece.countdown=0;dirty=true
     }else if(!piece.live)piece.countdown=.086+.023*order.indexOf(i)
     if(reset)axis.rotation.y=-s.turns[i]*Math.PI/2
     piece.target=-s.turns[i]*Math.PI/2
    })
   }
 }
 function init(s,recipe=mission){
   surfacePass(axle,M)
   if(mission!==recipe){
    mission=recipe
    for(let i=0;i<16;i++){
     const a=rotors[i].arms
     a.length=0
     for(let d=0;d<4;d++)if(mission.tiles[i]&(1<<d))a.push(new T.Matrix4().makeRotationY(-d*TAU/4))
    }
   }
   lower=s.part>=3?1:0
   axle.rotation.x=-1.728*lower
   refresh(s,true)
   draw()
 }
 function tick(s,t,dt,lift){
   lower=s.part>=3?clamp(lower+dt/2.42):0
   axle.visible=lift>.002
   if(!axle.visible)return lower
   const angleOpen=ease((lower-.035)/.465)
   axle.rotation.x=-1.728*angleOpen-.77*pad((lower-.035)/.465)
   if(lower>.621)return lower
   refresh(s)
   for(const p of rotors){
    const gap=angle(p.target-p.axis.rotation.y)
    if(Math.abs(gap)>.00008){
     p.axis.rotation.y+=gap*(1-Math.exp(-dt*19));dirty=true
     p.axis.position.y=.083+.011*Math.min(1,Math.abs(Math.sin(gap*2)))
    }
    if(p.countdown>0&&(p.countdown-=dt)<=0){p.live=true;dirty=true}
   }
   if(dirty)draw()
   lamps[1].material=net.lamps[0]&&rotors[3].live?M.mint:M.dim
   lamps[2].material=net.lamps[1]&&rotors[15].live?M.mint:M.dim
   for(const [gear,k,phase] of drive)gear.rotation.y=phase+k*(t*.239+s.wound*.1)
   return lower
 }
 return {g,axle,init,tick,get opening(){return lower},get net(){return net},rotors}
}
