import * as T from 'three'
import {group,mesh,box,cylinder,ball,knob,bezel,lathe,band,loop,flat,ring,rod,wire,glow,material,canvasMap,polar,screw,bolts,reeded,cog,fuse,dynamic} from './workshop.js'
import {plate,rose,label,ticks,stroke,circle,ivory,gold} from './engrave.js'
import {mod,TAU,lerp,ease,approach,angle,clamp} from './mechanism.js'
import {weld} from './batch.js'
const half=Math.PI/2
// Two cut-through wings, connected spine and continuous rolled lip. The
// throat takes the winding torque; the inside aperture is worn brighter.
function bow(rotor,M){
 const body=new T.Shape()
 body.moveTo(0,.146)
 for(const k of [1,-1]){
  body.bezierCurveTo(.154*k,.134*k,.203*k,.328*k,.405*k,.306*k)
  body.bezierCurveTo(.617*k,.282*k,.681*k,.157*k,.681*k,0)
  body.bezierCurveTo(.681*k,-.235*k,.49*k,-.331*k,.361*k,-.298*k)
  body.bezierCurveTo(.206*k,-.272*k,.148*k,-.128*k,0,-.146*k)
  const h=new T.Path()
  h.moveTo(.164*k,0)
  h.bezierCurveTo(.19*k,-.089*k,.278*k,-.181*k,.391*k,-.18*k)
  h.bezierCurveTo(.508*k,-.179*k,.561*k,-.093*k,.561*k,0)
  h.bezierCurveTo(.561*k,.123*k,.478*k,.185*k,.375*k,.18*k)
  h.bezierCurveTo(.271*k,.174*k,.189*k,.077*k,.164*k,0)
  body.holes.push(h)
  const arc=h.getSpacedPoints(60).map(p=>new T.Vector3(p.x,p.y,0))
  const curve=new T.CatmullRomCurve3(arc.slice(0,-1),true)
  mesh(rotor,new T.TubeGeometry(curve,64,.0097,6,true),M.pale,0,0,.571)
 }
 const geo=new T.ExtrudeGeometry(body,{depth:.078,bevelSegments:4,bevelSize:.023,bevelThickness:.028,curveSegments:14})
 const uv=geo.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*.73+.4,uv.getY(i)*.73+.25)
 mesh(rotor,geo,M.brass,0,0,.469)
 const outer=body.getSpacedPoints(132).map(p=>new T.Vector3(p.x,p.y,0))
 const outerPath=new T.CatmullRomCurve3(outer.slice(0,-1),true)
 mesh(rotor,new T.TubeGeometry(outerPath,160,.009,5,true),M.pale,0,0,.575)
 for(const side of [-1,1]){
  for(const s of [-1,1]){
   wire(rotor,M.dark,[[.108*side,.157*s,.576],[.265*side,.238*s,.576],[.406*side,.259*s,.576],[.523*side,.227*s,.576],[.601*side,.147*s,.576]],.006,15,5)
   wire(rotor,M.pale,[[.113*side,.149*s,.576],[.254*side,.216*s,.576],[.42*side,.233*s,.576],[.532*side,.191*s,.576]],.006,12,4)
   ball(rotor,M.pale,.019,.302*side,.232*s,.583,8)
  }
  for(let i=-3;i<=3;i++)box(rotor,M.old,.05,.009,.005,.619*side-i*i*.0014*side,.024*i,.576,0).rotation.z=i*.083*side
 }
 const rim=group(rotor,0,0,.575);rim.rotation.x=half
 bezel(rim,M.copper,.154,.049,.012)
 loop(rim,M.pale,.137,.012,.041,0,0,36)
 reeded(rim,M.old,.151,.027,.022,39,.01)
 const pin=canvasMap(320,320,(c,w,h)=>{
   c.fillStyle='#23353a';c.fillRect(0,0,w,h)

   rose(c,160,160,136)
   circle(c,160,160,143,null,gold,4)
 })
 ring(rim,material(0xffffff,.38,.39,{map:pin}),0,.129,.042,40)
 ball(rim,M.pale,.026,0,.043,0)
 weld(rotor)
}
function drum(M,carrier,x,y){
 const rot=group(carrier,x,y,.027)
 const teeth=16,R=.34
 const shape=new T.Shape()
 for(let i=0;i<teeth;i++){
  for(const [j,k] of [[0,.93],[.76,1.128],[.96,1.109]]){
   const a=-(i+j)*TAU/teeth,b=polar(R*k,a)
   if(!i&&!j)shape.moveTo(...b);else shape.lineTo(...b)
  }
 }
 shape.closePath()
 mesh(rot,new T.ExtrudeGeometry(shape,{depth:.051,bevelEnabled:true,bevelSize:.005,bevelThickness:.007,bevelSegments:1}),M.copper,0,0,0)
 const dog=group(carrier,.329,.452,.06)
 knob(dog,M.black,.053,.112)
 knob(dog,M.steel,.04,.125)
 rod(dog,M.pale,[0,0,0],[-.269,-.144,0],.027,5)
 box(dog,M.iron,.069,.09,.046,-.243,-.106,0,.011).rotation.z=-.749
 wire(carrier,M.steel,[[.422,.298,.041],[.317,.47,.042],[.161,.497,.046],[.122,.43,.058]],.01,14,6)
 fuse(dog)
 return {rot,dog}
}
export function winding(g,M,hit){
 const cabin=group(g,0,.845,2.646)
 const ringFace=group(cabin);ringFace.rotation.x=half
 for(const [m,r,z,h] of [[M.dark,.593,.025,.11],[M.old,.564,.096,.075],[M.dark,.528,.149,.061],[M.enamel,.504,.185,.023]]){
  bezel(ringFace,m,r,h,z,0,0,.012,64)
 }
 loop(ringFace,M.pale,.533,.012,.173,0,0,64)
 loop(ringFace,M.old,.404,.011,.198,0,0,64)
 for(let i=0;i<32;i++){
  const [x,z]=polar(.463,i*TAU/32)
  box(ringFace,i%4?M.brass:M.pale,i%4?.014:.023,.015,i%4?.045:.067,x,.196,z,0).rotation.y=-i*TAU/32
 }
 const count=group(cabin,0,0,.213);count.rotation.x=half
 const teeth=mesh(count,new T.RingGeometry(.415,.439,192,1),M.mint)
 teeth.rotation.set(-half,0,half,'XYZ')
 teeth.userData.dynamic=true
 const pod=group(cabin,0,0,.216)
 const {rot,dog}=drum(M,pod,0,0)
 const rotor=group(cabin,0,0,.28)
 const barrel=group(rotor);barrel.rotation.x=half
 lathe(barrel,M.old,[[.008,.027],[.27,.027],[.291,.043],[.291,.094],[.279,.103],[.241,.11],[.23,.125],[.196,.143],[.132,.24],[.129,.316],[.162,.328],[.171,.344],[.173,.397],[.156,.403],[.127,.42],[.127,.56],[.001,.56]],0,68)
 for(const [r,z,t] of [[.29,.088,.009],[.247,.119,.006],[.133,.247,.011],[.134,.293,.011],[.164,.337,.012],[.164,.382,.011]])loop(barrel,M.pale,r,t,z,0,0,48)
 reeded(barrel,M.brass,.289,.06,.049,72,.012)
 for(let j=0;j<4;j++){
  const [x,z]=polar(.204,TAU*(j+.5)/4)
  screw(barrel,M,x,.138,z,.022)
 }
 bow(rotor,M)
 const pick=knob(cabin,M.hit,.766,.65,0,0,.6)
 hit(pick,'key',0,[0,.845,3.421])
 weld(cabin,[rot,dog,rotor,teeth])
 function tick(wind,s,t,dt){
   rotor.rotation.z=-wind
   teeth.geometry.setDrawRange(0,Math.floor(wind/TAU*96)*6)
   rot.rotation.z=-wind
   const k=mod(wind*16/TAU+.14,1)
   dog.rotation.z=-.158*ease(k)**1.5
 }
 return {rotor,teeth,tick,anim:[dog,rot]}
}
export function carriage(g,M){
 const boxes=[]
 let spring=0
 for(const side of [-1,1]){
   const mount=group(g);mount.rotation.y=side*.519
   const panel=group(mount,0,.895,2.634);panel.rotation.x=Math.PI/2
   // Enclosed inspection aperture with working crown wheels, under glass.
   box(panel,M.dark,.987,.124,.625,0,.008,0,.047)
   box(panel,M.old,.936,.108,.585,0,.069,0,.034)
   box(panel,M.black,.859,.051,.504,0,.111,0,.035)
   for(const s of [-1,1]){
    box(panel,M.brass,.942,.065,.041,0,.16,s*.265,.01)
    box(panel,M.brass,.04,.066,.548,s*.449,.159,0,.01)
    for(const k of [-1,1])screw(panel,M,s*.43,.196,k*.252,.025)
   }
   const big=cog(panel,M,.184,.165,22,-.145,0,M.brass)
   const small=cog(panel,M,.109,.166,13,.148,0,M.copper)
   const fast=cog(panel,M,.085,.164,10,.319,-.094,M.pale)
   for(const x of [-.145,.148])loop(panel,M.old,x<0?.116:.071,.007,.203,x,0,32)
   const trans=box(panel,M.glass,.84,.018,.48,0,.258,0,.009)
   trans.castShadow=false
   for(const s of [-1,1])box(panel,M.pale,.017,.058,.475,s*.417,.21,0,.004)
   boxes.push({big,small,fast,side})
 }
 return {branches:boxes.flatMap(o=>[o.big,o.small,o.fast]),tick(wind,t,s,dt){
  if(s.wound===32)spring+=dt*(.126+.075*Math.sin(t*4*Math.PI))
  for(const {big,small,fast,side} of boxes){
   const k=wind*.73+spring
   big.rotation.y=side*k
   small.rotation.y=-side*k*22/13+.119
   fast.rotation.y=side*k*2.2+.172
  }
 }}
}
