import * as T from 'three'
import {humpback} from './humpback.js'
import {asset,v} from './workshop.js'
import {readLight} from './radiance.js'
import {imageAsset} from './scans.js'
import {ease,lerp,clamp,TAU,approach} from './mechanism.js'
import {level} from './swell.js'
// Additional negatives at three fixed camera stations. The camera and
// specimens share the same world, reflected by the same ocean as the voyage.
export const sessions=[
 {name:'追光',where:'十七栈桥',time:'03:16',subject:'夜光尾流',brief:'拍下白鹭号和它划开的蓝光。',note:'点一下船边的海水。涟漪碰上尾流，试着把它们一起拍下来。',length:19,from:[20.64,5.173,14.84],to:[6.14,5.344,-14.82],lens:34.1,rain:.684},
 {name:'鲸息',where:'西堤',time:'05:37',subject:'破水喷息',brief:'等鲸浮出水面，把喷息和脊背一起拍下。',note:'注意水面先鼓起的那一小块。喷出的水雾只停留一瞬。',length:17.82,from:[6.22,3.37,-5.24],to:[-5.34,1.392,-23.56],lens:47,rain:.476},
 {name:'尾印',where:'小灯船',time:'06:11',subject:'尾鳍斑纹',brief:'拉近镜头，把有白斑的两片尾鳍拍全。',note:'尾鳍的斑纹像指纹一样。认出它，就知道它曾回来。',length:17.62,from:[2.4,2.48,-7.19],to:[7.983,1.534,-23.61],lens:48,rain:.431}
]
// Extrema in hull space. Mast truck height includes the actual rake
// of both spars. The flag corner is a live deformed vertex.
const outline=[[0,4.25,0],[0,2.86,-11.48],[0,2.86,11.48],[0,9.61,.34],
 [0,10.512,-7.91],[0,10.512,7.91],[0,.08,10.38],[0,.08,-10.38],
 [-2.77,.04,0],[2.77,.04,0],[-1.79,.6,8.53],[1.79,.6,-8.53],
 [1.79,.6,8.53],[-1.79,.6,-8.53],[0,.01,13.64],[2.964,0,4.56],[-2.964,0,4.56]]
const A=(t,l,r)=>ease((t-l)/(r-l))
export async function observatory(H,lite){
 const [sky,light]=await Promise.all([imageAsset('daybreak',true,true),readLight(asset('light-morning.webp'))])
 const W=humpback(H.scene,H.U,lite),original=H.scene.environment
 const F=H.camera,P=H.U,ray=new T.Raycaster(),plane=new T.Plane(v(0,1,0),0)
 const pos=v(),center=v(),aim=v(),side=v(),u=v()
 const shot={subject:'',part:0,alive:0,good:false,tip:'',score:0,frame:[],zoom:1,phase:0}
 const lens={pan:0,tilt:0,zoom:1}
 let chapter=0,ready=false,position=0,pan=0,tilt=0,zoom=1,marks=0,cycle=-1
 let field=null,dial=0,lap=0,lastTouch=-10,wasLit=false,lastChime=-10
 const sounds=[],pools=P.ripples.value
 function home(){
   lens.pan=lens.tilt=0;lens.zoom=1
 }
 function close(){
   H.scene.environment=original
   H.vessel.g.visible=true
   H.atmosphere.rain.visible=H.atmosphere.smoke.visible=H.atmosphere.wash.visible=H.atmosphere.sheet.visible=true
   H.reset();W.reset()
   P.apricot.value=P.skyline.value
   ready=false
   sounds.length=0
 }
 function start(which,off=0){
   chapter=which
   H.reset();W.reset()
   home();pan=tilt=0;zoom=1;marks=0
   lastTouch=lastChime=-10;wasLit=false;shot.halo=false
   H.scene.environment=which===2?light:original
   H.vessel.g.visible=which===0
   P.apricot.value=sky
   H.atmosphere.smoke.visible=H.atmosphere.wash.visible=H.atmosphere.sheet.visible=which===0
   H.atmosphere.rain.visible=false
   ready=true;cycle=-1;position=dial=off;lap=0;sounds.length=0
 }
 function drag(dx,dy){
   lens.pan=clamp(lens.pan-dx*.821/(Math.min(innerWidth,innerHeight)*zoom),-.926,.921)
   lens.tilt=clamp(lens.tilt+dy*.756/(Math.min(innerWidth,innerHeight)*zoom),-.471,.491)
 }
 function scale(n){lens.zoom=clamp(n,.73,3.91)}
 function water(x,y){
   if(!ready||P.luciferin.value<.01)return false
   ray.setFromCamera({x:x*2/innerWidth-1,y:1-y*2/innerHeight},F)
   if(!ray.ray.intersectPlane(plane,u)||pos.distanceTo(u)>63)return false
   for(let j=0;j<3;j++){
     plane.constant=-level(u.x,u.z,P.tempo.value,P.weather.value)
     if(!ray.ray.intersectPlane(plane,u))break
   }
   plane.constant=0
   if(position-lastTouch<.13)return false
   // The shutter can be used through the bright spray but only open water
   // receives the impulse. A sprite (lens flare) has no solid silhouette.
   if(H.vessel.g.visible){
     ray.far=ray.ray.origin.distanceTo(u)
     const shield=ray.intersectObject(H.vessel.g,true).some(({object})=>{
       if(!object.isMesh||object.material?.opacity===0)return false
       for(let o=object;o;o=o.parent)if(!o.visible)return false
       return true
     })
     ray.far=Infinity
     if(shield)return false
   }
   lastTouch=position
   pools[marks++%pools.length].set(u.x,u.z,P.tempo.value,1.91)
   sounds.push(['tick',clamp(x*2/innerWidth-1,-.96,.96),1.18])
   return true
 }
 // Intersect the player's expanding disturbance with the visible arm
 // of the Kelvin wake. Geometry and ring speed match the water shader.
 // Do not award an image for a collision out of view or behind the hull.
 function interplay(){
   const b=P.vessel.value,dx=-Math.sin(b.z),dz=-Math.cos(b.z)
   const face=(-dz*(pos.x-b.x)+dx*(pos.z-b.y))>0?1:-1
   const sx=-dz*face,sz=dx*face
   const clock=P.tempo.value
   for(const ring of pools){
    const age=clock-ring.z
    if(ring.w<=0||age<.113||age>2.736)continue
    const px=ring.x-b.x,pz=ring.y-b.y,rad=age*2.047
    const aft=px*dx+pz*dz,lat=px*sx+pz*sz
    if(aft>7.26+rad||aft< -15.39-rad||lat<1.61||lat>8.68+rad)continue
    // Sample along both the bow wave and the outer wake. The shader
    // adds a small term in noise space, within this tolerance in metres.
    for(let t=Math.max(-15.39,aft-rad-.33);t<Math.min(aft+rad+.33,7.26);t+=.421){
      const L=7.87-t
      for(let j=0;j<2;j++){
       const h=j===0?2.04+1.424*(1-Math.exp(-L*.32))+.085*L:1.+L*.326
       if(h<3.1||Math.abs(Math.hypot(t-aft,h-lat)-rad)>.633)continue
       const x=b.x+dx*t+sx*h,z=b.y+dz*t+sz*h
       u.set(x,level(x,z,clock,P.weather.value),z).project(F)
       if(u.x>-.947&&u.x<.947&&u.y>-.91&&u.y<.6&&u.z>0&&u.z<1)return u.x
      }
    }
   }
   return null
 }
 function normalize(x){
   side.copy(x).project(F)
   return [(side.x+1)/2,(1-side.y)/2,side.z]
 }
 function grade(phase,body,salience){
   const isShip=!chapter,isTail=chapter===2,view=innerWidth/innerHeight
   let screen=[]
   if(isShip){
     const model=H.vessel.g
     model.updateMatrixWorld(true)
     for(const bb of outline){
       screen.push(normalize(u.set(...bb).applyMatrix4(model.matrixWorld)))
     }
     screen.push(normalize(H.vessel.ensign(u).applyMatrix4(model.matrixWorld)))
   }else if(isTail){
     screen=[normalize(body.tail),normalize(body.left),normalize(body.right)]
   }else{
     screen=[normalize(body.blow),normalize(u.copy(body.blow).add(side.set(.48,2.548,.17))),normalize(body.back)]
   }
   const [x,y]=screen[0],inside=screen.every(([x,y,z])=>x>.016&&x<.984&&y>.023&&y<.97&&z<1&&z>0)
   const width=Math.abs(screen[1][0]-screen[2][0])
   let adjust='把整个主体收入取景框'
   if(!inside){
     const left=screen.some(a=>a[0]<.016),right=screen.some(a=>a[0]>.984)
     const up=screen.some(a=>a[1]<.023),down=screen.some(a=>a[1]>.97)
     adjust=left&&right||up&&down?'拉远一点，别裁到主体':up?(isShip?'镜头往上，拍全桅杆':'镜头往上'):down?'镜头往下':left?'镜头往左':right?'镜头往右':adjust
   }
   const height=isShip?y-screen[3][1]:isTail?width*view*.46:y-screen[1][1]
   // Plate coverage is evaluated at exposure in the real projection.
   // Portrait and widescreen have an equivalent framing tolerance.
   const footprint=isShip||isTail?width*Math.max(1,view/2.04):height
   const threshold=isShip?.247:isTail?.332:Math.min(.117,.142*view)
   const sweet=isShip?.652:isTail?.592:Math.min(.336,.282*view)
   const centered=clamp(1-Math.hypot(x-.5,.71*(y-(isShip?.533:.567)))*1.93)
   const weight=clamp(1-Math.abs(footprint-sweet)/(sweet*1.221))
   const distance=clamp((footprint-threshold)/threshold)
   const available=salience>.251
   shot.good=inside&&available&&footprint>=threshold
   shot.score=shot.good?Math.round(43+24*salience+15*centered+13*weight+5*distance):0
   if(isShip&&shot.good){
     // Keep a mast / tower tangent or a nicked roof from yielding a
     // top-ranked plate. Intentional close-ups remain collectable.
     const roof=normalize(u.set(-31.8,26.71,-39.6)),lantern=normalize(P.lensAt.value)
     const beacon=normalize(H.markers.buoys[1].point)
     const corner=Math.max(screen[1][0],screen[2][0])
     const sliver=roof[0]>.01&&roof[0]<.99&&roof[1]<.016&&lantern[1]>-.05
     const overlap=beacon[0]<.998&&beacon[0]>.5&&Math.abs(corner-beacon[0])<.049
     const penalty=Number(sliver)*4+Number(overlap)*3
     shot.score=Math.max(1,shot.score-penalty)
     shot.ceiling=100-penalty
   }else shot.ceiling=100
   shot.tip=!available?isShip?'等白鹭号驶入画面':isTail?'等它潜下去，尾鳍会离开水面':'等破水时的喷息':!inside?adjust:footprint<threshold?'拉近一点，拍清细节':'就是现在'
   if(isShip&&!shot.good&&phase>6.71&&phase<10.47&&Math.abs(lens.pan)+Math.abs(lens.tilt)<.038&&lens.zoom<1.09)
     shot.tip=innerWidth<590?'轻点船旁海水':'等船入镜，轻点船旁海水'
   shot.subject=sessions[chapter].subject;shot.frame=screen;shot.phase=phase;shot.alive=salience
   shot.part=chapter;shot.zoom=zoom
 }
 function frame(dt,gentle=false,studio=null){
   if(!ready)return
   const cfg=sessions[chapter]
   const motion=gentle?0:1,view=innerWidth/innerHeight
   const camStep=dt
   if(studio){
     if(studio.jump!=null){
       // Reset only the scene's dynamic history. Keep the physical lens.
       position=dial=clamp(studio.jump,0,cfg.length-.01)
       H.reset();W.reset();sounds.length=0;marks=0;lastTouch=lastChime=-10;wasLit=false;cycle=0
       H.vessel.g.visible=chapter===0
       H.atmosphere.smoke.visible=H.atmosphere.wash.visible=H.atmosphere.sheet.visible=chapter===0
       studio.jump=null
     }
     if(!studio.play)dt=0
   }
   position+=dt
   const k=Math.floor(position/cfg.length)
   if(k!==cycle){
     if(cycle>=0){H.reset();W.reset();lap++}
     cycle=k
   }
   const previous=dial
   dial=position%cfg.length
   const t=position+3.518+chapter*6.87
   const stock=studio?.sky||0,polar=stock===2||stock===3
   const wave=(stock===4?.891:stock===1?.384:cfg.rain)+.041*Math.sin(t*.728)
   const delay=chapter===1?3.617:chapter===2?1.471:0
   const phase=dial-delay
   const aurora=stock===1?1:stock?0:chapter===2?.93+.07*A(phase,5,12):chapter===1?.181:0
   const blue=polar?.368:stock?0:chapter===0?1:chapter===1?.536:0
   H.scene.environment=aurora>.72?light:original
   const power=chapter===2?.071:chapter===0?.627:.321
   const speed=chapter===0?3.842:0
   const x=chapter===0?50.71-dial*speed:157.1
   const z=chapter===0?-14.319-Math.sin(dial*.169)*1.023:-197.26
   const yaw=Math.PI*.5-.0449*Math.cos(dial*.169)
   const f=1.46/Math.min(1.46,view)
   pan=approach(pan,lens.pan,21,camStep)
   tilt=approach(tilt,lens.tilt,21,camStep)
   zoom=approach(zoom,lens.zoom,14,camStep)
   pos.fromArray(cfg.from);center.fromArray(cfg.to)
   const fromSea=chapter===2
   pos.y+=motion*(fromSea?.161*level(pos.x,pos.z,t,.81):.0071*Math.sin(t*1.98))
   if(fromSea)pos.x+=motion*.092*Math.sin(t*.61)
   const azimuth=Math.atan2(center.x-pos.x,pos.z-center.z)+pan
   const incline=Math.atan2(center.y-pos.y,Math.hypot(center.x-pos.x,pos.z-center.z))+tilt
   aim.set(Math.sin(azimuth),Math.tan(incline),-Math.cos(azimuth)).multiplyScalar(26).add(pos)
   const fov=360/Math.PI*Math.atan(Math.tan((24.37/cfg.lens)*.5)*f/zoom)
   const spin=t*.197+.216
   const target=chapter===0?[x,3.79,z]:[-31.8+Math.sin(spin)*68,3.21,-39.6+Math.cos(spin)*68]
   H.update(t,dt,{weather:wave,rain:stock===4,polar,bank:stock===2?-1:1,sunrise:aurora,glow:blue,x,z,yaw,speed,power,lit:3,markerGain:chapter===0?.52:.14,aim:target,roll:motion*(fromSea?.005:.00076)*Math.cos(t*1.2),from:pos.toArray(),to:aim.toArray(),fov})
   let whale=null,activity=0
   const quiet=chapter!==0
   if(quiet){
     const fluke=chapter===2
     const base=fluke?Math.PI+.214:1.742
     const speed=1.467-.903*A(phase,9.29,10.83)
     const arc=1.467*phase-.903*Math.max(0,phase-10.06)
     const atX=fluke?11.083+Math.sin(base)*arc:-11.374+Math.sin(base)*arc
     const atZ=fluke?-15.471+Math.cos(base)*arc:-23.03+Math.cos(base)*arc
     whale=W.tick(t,dt,{x:atX,z:atZ,yaw:base,phase,weather:wave,speed})
     P.cetacean.value.set(atX,atZ,base,phase<0||phase>16?0:whale.show*.687+whale.splash*.63)
     activity=phase<0||phase>16?0:fluke?whale.fluke:A(phase,3.03,3.43)*(1-A(phase,3.86,4.66))
     if(dial>=previous&&dt>0){
       for(const [cue,time,point] of [['spray',3.047,whale.blow],['wash',8.797,whale.back],['drain',9.637,whale.tail],['dive',11.717,whale.tail]]){
        if(dial>=delay+time&&previous<delay+time){
          const site=fluke?'boat':{wall:side.set(-25,1.1,-35).applyMatrix4(F.matrixWorldInverse).toArray()}
          sounds.push([cue,...u.copy(point).applyMatrix4(F.matrixWorldInverse).toArray(),site])
        }
       }
     }
   }else{
    activity=A(phase,3.4,7.15)*(1-A(phase,14.71,18.29))
    if(previous<8.41&&dial>=8.41)sounds.push(['horn',.086,.43])
   }
   const local=u.set(x,5,z).applyMatrix4(F.matrixWorldInverse).toArray()
   const rocks=u.set(-25,1,-35).applyMatrix4(F.matrixWorldInverse).toArray()
   field={watch:true,polar,pilot:12,local,rocks,range:Math.hypot(...local),pan:-.13,throttle:speed*.215,pressure:0,relative:0,weather:wave,speed,breaker:.633+.18*Math.sin(t*.7),slam:0,silentShip:quiet,openWater:fromSea}
   grade(phase,whale,activity)
   const touch=chapter===0&&position-lastTouch<2.8?interplay():null
   if(touch!==null&&!wasLit&&position-lastChime>1.61){
     lastChime=position
     sounds.push(['confluence',touch,1])
   }
   wasLit=touch!==null
   shot.halo=shot.good&&wasLit
   if(shot.halo){
     shot.score=Math.min(shot.ceiling,shot.score+4)
     shot.tip='叠光　·　按快门'
   }
   shot.lap=lap;shot.progress=dial/cfg.length
   shot.fade=lap>0?Math.max(1-A(dial,0,.23),A(dial,cfg.length-.21,cfg.length)):A(dial,cfg.length-.21,cfg.length)
   return shot
 }
 return {start,close,home,drag,scale,frame,water,lens,shot,W,sounds,get station(){return sessions[chapter]},get audio(){return field},get active(){return ready}}
}
