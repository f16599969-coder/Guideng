import * as T from 'three'
import {shoalMaps} from './scans.js'
import {stormFlash} from './fork.js'
import {propwash} from './propwash.js'
import {polarDome} from './borealis.js'
import {heavens} from './overcast.js'
import {readLight} from './radiance.js'
import {asset} from './workshop.js'
import {squall} from './weather.js'
import {openWater} from './ocean.js'
import {tower,primeTower} from './watchtower.js'
import {locker} from './locker.js'
import {freeboard} from './freeboard.js'
import {steamFerry} from './eider.js'
import {group,mesh,box,cylinder,ball,glow,material,wire,v,rod,polar,canvasMap} from './workshop.js'
import {weld,tighten,foundry} from './batch.js'
import {level,waveBody,swellShader} from './swell.js'
import {pilotStations} from './soundings.js'
import {prng,angle,clamp,ease,lerp,TAU} from './mechanism.js'

const coastX=-31.8,coastZ=-39.6,towerHeight=13.13,towerBase=2.69
const origin=v(coastX,towerBase+1.445*towerHeight,coastZ)
function damp(mat,U){
 mat.roughness=.819;mat.normalScale.set(.976,-.976);mat.color.set(0xf5f5f5)
 mat.aoMapIntensity=.846
 // Four samples of the six dominant swells at the same fixed patch of rock.
 // The lag terms are compile-time constants. No history textures or state to reset.
 const crests=swellShader.split('\n').slice(0,6).join('\n')
 mat.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{tempo:U.tempo,weather:U.weather,sunrise:U.sunrise,north:U.north,stoneGrain:U.spray})
   shader.vertexShader=`
    uniform float tempo,weather;
    varying vec4 vWash;
    void sea(vec2 dir,vec4 wave,float chop,vec2 x,float q,inout vec4 d,vec2 slope,float fold){
      float phase=wave.x*dot(x,dir)-tempo*wave.y+wave.w;
      vec4 lag=wave.y*vec4(0.,.41,.92,1.63);
      d+=wave.z*(sin(phase)*cos(lag)+cos(phase)*sin(lag));
    }
   `+shader.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    {
      vec2 x=(cameraPosition+transpose(mat3(viewMatrix))*mvPosition.xyz).xz;
      vec4 disp=vec4(0.);vec2 gradient=vec2(0.);float q=weather,fold=0.;
      ${crests}
      vWash=disp*q;
    }
   `)
   shader.fragmentShader=`
    uniform sampler2D stoneGrain;
    uniform float weather,sunrise,north,tempo;
    varying vec4 vWash;
   `+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    mat3 toWorld=transpose(mat3(viewMatrix));
    vec3 worldP=cameraPosition-toWorld*vViewPosition;
    vec3 rockN=normalize(toWorld*vNormal)*(gl_FrontFacing?1.:-1.);
    float shelf=smoothstep(.22,.94,rockN.y);
    float windward=max(0.,dot(rockN.xz,vec2(.2,-.98)));
    vec2 grainUV=worldP.xz+worldP.y*vec2(.64,-.72);
    vec3 grain=texture2D(stoneGrain,grainUV*.061).rgb-.5;
    vec3 grit=texture2D(stoneGrain,worldP.zx*.268+worldP.y*.36).rgb-.5;
    // Occluded creases hold water. Exposed ridges drain sooner.
    float pocket=smoothstep(.018,.265,1.-texelRoughness.r+grain.r*.95+grit.g*.32);
    float runup=.091+weather*(.297*windward+.146*shelf)+.377*grain.g+.197*grit.b;
    vec4 water=smoothstep(vec4(-.21),vec4(.17),vWash+runup-worldP.y);
    float memory=max(.804*water.y,max(.567*water.z,.326*water.w));
    float film=max(water.x,memory*(.72+.28*shelf));
    float rain=weather*(1.-.79*sunrise-.64*north);
    float pool=pocket*shelf*(.399*rain+.463*memory);
    // Thin return flow follows the rock face only after a wetted
    // ledge emerges. The lagged surface height and the drainage paths
    // are fixed in world space, including the reflected view.
    vec2 gutter=worldP.xz+vec2(.084,.137)*worldP.y;
    float draining=max(.0,memory-water.x);
    float grooves=texture2D(stoneGrain,gutter*.31+grit.rg*.031).b;
    float trough=smoothstep(.52,.839,grooves+.241*pocket);
    // Finer capillary stripes run down with gravity while the tide recedes.
    vec2 run=vec2(gutter.x*.377-gutter.y*.391,worldP.y*.172+tempo*.128);
    float streak=texture2D(stoneGrain,run+grain.rg*.021).r;
    float falling=draining*trough*smoothstep(.118,.783,streak)*(.99-.817*shelf);
    float froth=smoothstep(.164,.62,memory)*smoothstep(.068,.563,draining)*trough;
    float surf=falling*1.31+froth*.417;
    float ridge=smoothstep(.072,.576,worldP.y+.273*grain.r-vWash.x)*(1.-pocket*.81);
    float wetness=clamp(.054+.21*rain+film*.718+pool+.469*grain.b+.212*grit.g-.391*ridge+.451*falling,0.,1.);
    float dry=clamp(roughnessFactor+.363-.212*pocket+.43*grain.g+.233*grit.r+.081*ridge,.447,.968);
    roughnessFactor=mix(dry,.238+.164*grit.b,wetness);
    roughnessFactor=mix(roughnessFactor,.214,falling);
    float salt=smoothstep(.43,1.48,worldP.y+grain.b*.89+grit.r*.61)*(1.-wetness);
    diffuseColor.rgb*=(1.143-.377*wetness)*(1.+.34*grain.r+.37*grit.b);
    diffuseColor.rgb*=mix(vec3(.79,.937,1.),vec3(1.23,1.417,1.58),salt);
   `).replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    normal=normalize(mix(normal,nonPerturbedNormal,.23*pool+.126*film+.269*falling));
   `).replace('#include <lights_physical_fragment>',`
    #include <lights_physical_fragment>
    // Normal-incidence reflectance of a layer of water is about .02.
    material.specularColor*=1.-.494*wetness;
    material.specularColorBlended=mix(material.specularColor,diffuseColor.rgb,metalnessFactor);
   `).replace('#include <lights_fragment_end>',`
    #include <lights_fragment_end>
    // Short-range diffuse return from the adjacent water, strongest on the flanks.
    vec3 returnColor=mix(vec3(.486,.792,1.112),vec3(.839,.802,.727),sunrise);
    returnColor*=1.+north*vec3(-.34,.196,-.078);
    float edgeLight=(.715-.15*north-.371*sunrise)*(1.-shelf)*(1.-smoothstep(.5,3.,worldP.y));
    reflectedLight.indirectDiffuse+=(diffuseColor.rgb/(1.+22.*diffuseColor.rgb))*returnColor*edgeLight;
    vec3 foamLight=mix(vec3(.14,.213,.246),vec3(.279,.235,.216),sunrise);
    reflectedLight.indirectDiffuse+=foamLight*surf*(.257+.521*streak+.821*grit.b)*(.841-.46*north);
   `)
 }
 return mat
}
function terrain(scene,S,U,M,lite){
 const r=prng(3924)
 const wall=S.cliff.make(scene,damp(S.cliff.mat,U))
 // Bury the edge of the scan below the tidal shelf. No exposed scan boundary.
 const rim=wall.geometry.attributes.position
 for(let i=0;i<rim.count;i++){
   const x=rim.getX(i),y=rim.getY(i),z=rim.getZ(i)
   const coast=.79-.41*Math.sin(.067*x)+Math.cos(x*.42)*.079+.048*Math.sin(x*.91)+.036*Math.sin(x*2.531)
   const h=y*coast*(1-ease((x-21)/18))
   rim.setXYZ(i,x,h+(z*.194)*ease(y/6),z+2.61*Math.cos(x*.117))
 }
 rim.needsUpdate=true
 wall.geometry.computeBoundingSphere();wall.geometry.computeBoundingBox()
 wall.position.set(-69.1,-2.291,-40.8);wall.scale.set(1.123,.92,1.21)
 wall.rotation.y=.128
 wall.material.side=T.DoubleSide
 const count=117
 const rocks=new T.InstancedMesh(S.boulder.parts[0],damp(S.boulder.mat,U),count)
 rocks.castShadow=true;rocks.receiveShadow=true
 const o=new T.Object3D()
 let index=0
 function place(x,y,z,radius,height,yaw,roll=0){
    o.rotation.set(roll,yaw,r()*.486-.188,'YXZ')
    o.position.set(x,y,z)
    o.scale.set(radius*16.44,height*27.41,radius*10.4)
    o.updateMatrix();rocks.setMatrixAt(index++,o.matrix)
 }
 for(let i=0;i<51;i++){
   const a=(i+r())*TAU/51,d=r()**.74*13.5
   const x=coastX+d*Math.sin(a),z=coastZ+d*Math.cos(a)
   const h=1.784+3.78*(1-d/14.)
   place(x,-1.04,z,2.56+r()*4.31,h*(.854+r()*.64),r()*3.14,r()*.621-.31)
 }
 for(let i=0;i<19;i++){
   place(-42-r()*32,-1.16,-33-r()*7,2+r()*6,2.7+r()*1.87,r()*TAU,.17)
 }
 for(let i=0;i<17;i++){
   const x=47.49+r()*17
   place(x,-1.3,-36.1+r()*8,2+r()*3.1,2.36+r()*1.53,r()*TAU,.036)
 }
 for(let i=0;i<15;i++){
   const x=-9.85-r()*11.47,z=18.1+r()*14.
   place(x,-1.274,z,1.75+r()*4.27,1.96+r()*1.76,r()*TAU,.33*r())
 }
 for(let i=0;i<15;i++){
   const x=12.51+r()*11.3,z=20.73+r()*16.
   place(x,-.81,z,1.49+r()*3.93,1.21+r()*1.23,r()*TAU,.19)
 }
 rocks.count=index;rocks.computeBoundingSphere()
 // The survey remains available to the breakwater simulation. Draw small
 // fixed groups with independent frusta. Never swap a visible silhouette
 // due to a bobbing camera, a reflection or a shadow pass.
 const bands=[[0,51,1],[51,70,2],[70,87,2],[87,102,0],[102,117,0]]
 const cluster=bands.map(([first,end])=>{
   const batch=new T.InstancedMesh(S.levels[0],rocks.material,end-first)
   batch.castShadow=batch.receiveShadow=true
   for(let i=first;i<end;i++){
     rocks.getMatrixAt(i,o.matrix)
     batch.setMatrixAt(i-first,o.matrix)
   }
   batch.computeBoundingSphere();scene.add(batch)
   return batch
 })
 let bias=-99
 function detail(q){
   const b=q==='max'?-2:q==='fine'?-1:lite||q==='lite'?1:0
   if(bias===b)return
   bias=b
   for(let i=0;i<bands.length;i++)cluster[i].geometry=S.levels[clamp(bands[i][2]+b,0,3)]
 }
 detail()
 return {rocks,wall,cluster,detail}
}
function beacon(scene,M,U){
 const head=tower(scene,M)
 head.q.position.set(coastX,towerBase,coastZ);head.q.scale.setScalar(towerHeight)
 head.light.intensity=47;head.light.distance=27
 head.spot.position.set(0,0,-.217)
 head.spot.angle=.102;head.spot.penumbra=.76;head.spot.distance=148;head.spot.intensity=24138
 const signal=glow(head.q,0,1.445,0,1.51,0xffb35c,.45)
 const rail=group(scene,coastX,towerBase,coastZ)
 cylinder(rail,M.iron,5.62,2.23,0,-.47,0,48,6.68)
 for(let k=0;k<36;k++){
   const a=k*TAU/36
   const [x,z]=polar(5.51,a),[u,w]=polar(5.51,a+TAU/36)
   if(k<17||k>19)rod(rail,M.iron,[x,.51,z],[x,1.621,z],.038,6)
   if(k>=16&&k<20)continue
   for(const h of [1.089,1.58])rod(rail,M.iron,[x,h,z],[u,h,w],.033,5)
 }
 weld(rail)
 head.cone.visible=false
 const projector=head.cone.parent
 function beam(pos,power,t){
   const dir=U.beamDirection.value
   dir.subVectors(pos,origin).normalize()
   const distance=origin.distanceTo(pos)
   const bearing=Math.atan2(dir.x,-dir.z)
   head.beam.rotation.y=-bearing
   head.spot.target.position.set(0,dir.y,-Math.hypot(dir.x,dir.z)).multiplyScalar(6)
   head.spot.intensity=29342*power
   head.light.intensity=34*power
   head.bulb.material=power>.18?M.light:M.dim
   head.haze.material.opacity=1.01*power
   head.haze.scale.setScalar(1.18)
   signal.material.opacity=.46*power
   projector.rotation.x=Math.asin(dir.y)
   projector.scale.set(1.37,1.75,clamp(distance/(2.09*towerHeight),.77,5.4))
   const u=head.cone.material.uniforms
   u.a.value=.912*power;u.t.value=t;u.density.value=1.98
   U.extent.value=Math.min(140,distance*1.065+2.3)
   U.power.value=power
   head.tick(t,0,pos)
 }
 return {head,beam,rail}
}
function lightkeeper(scene,S,U,M){
 const root=group(scene)
 const buoys=[]
 const positions=pilotStations
 for(let i=0;i<3;i++){
   const [x,z]=positions[i]
   const mark=i===1?S.marker:S.signal
   const pivot=group(root,x,0,z)
   const model=mark.make(pivot,mark.mat.clone())
   model.scale.setScalar(i===1?1:2.049)
   model.material.color.set(0xe9af87)
   const h=i===1?5.787:1.672
   const lens=i===1?cylinder(model,M.light,.182,.431,0,h,0,18):ball(model,M.light,.098,0,h,0,12)
   if(i===1){
     const cap=group(model)
     cylinder(cap,M.iron,.236,.071,0,5.54,0,18)
     cylinder(cap,M.iron,.236,.065,0,6.014,0,18)
     cylinder(cap,M.red,.096,.083,0,6.082,0,18,.233)
     for(let j=0;j<6;j++){
      const [x,z]=polar(.203,j*TAU/6)
      cylinder(cap,M.iron,.012,.485,x,h,z,5)
     }
     weld(cap)
   }
   const aura=glow(model,0,h,0,i===1?6.15:2.58,0xff4b22,.745)
   const body=waveBody(2.31,2.47,6.13,.841)
   buoys.push({x,z,lens,aura,h,body,model,pivot,point:v(),pulse:0})
 }
 const red=material(0xff5429,.226,.08,{emissive:0xff431b,emissiveIntensity:7.73})
 function tick(dt,time,lit,weather,counts){
   for(let i=0;i<3;i++){
    const buoy=buoys[i]
    const [h,tilt,bank]=buoy.body.tick(dt,buoy.x,buoy.z,0,time,weather)
    buoy.pivot.position.y=h-.073
    buoy.pivot.rotation.set(tilt,0,bank,'YXZ')
    buoy.model.rotation.y=time*.047+i*TAU/3
    const k=(time+i*.218+40*3.07)%3.07
    const count=counts?.[i]??[2,1,3][i]
    const pulse=k% .531
    const power=k<count*.531?(.05+ease(pulse/.042)*(1-ease((pulse-.234)/.076))):.05
    const active=i<lit
    buoy.aura.material.color.set(active?0x44ffc6:0xff5626)
    buoy.aura.material.opacity=active?.88:power
    buoy.pulse=active?1:power
    buoy.lens.material=active?M.mint:power>.5?red:M.dim
    buoy.model.material.emissiveIntensity=power*3.64
    if(buoy.model.material.emissiveMap)buoy.model.material.emissive.set(active?0x1fffc8:0xff6b3e)
    const P=buoy.lens.getWorldPosition(buoy.point)
    U.lamps.value[i].set(P.x,P.z,P.y,active?1:-power)
   }
 }
 return {tick,buoys}
}
export async function makeHarbor(renderer,M,photo,lite,breathe=()=>Promise.resolve()){
 const [S,illumination]=await Promise.all([shoalMaps(),readLight(asset('light-inlet.webp')),primeTower(lite)]);await breathe('scans & tower preparations')
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(37,1,.182,777)
 let curtains=null
 const U={aurora:{value:S.sky},north:{value:0},skyline:{value:S.sky},apricot:{value:S.sky},sunrise:{value:0},luciferin:{value:0},blueHour:{value:0},
  ripples:{value:Array.from({length:4},()=>new T.Vector4(0,0,-1e4,0))},
  cetacean:{value:new T.Vector4(0,0,0,0)},spray:{value:M.spectrum},tempo:{value:0},strike:{value:0},extent:{value:80},weather:{value:1},power:{value:1},
  origin:{value:origin},storm:{value:v(-.18,.267,-.98)},cliffs:{value:v(coastX,coastZ,0)},
  lamps:{value:Array.from({length:3},()=>new T.Vector4())},lensAt:{value:origin},beamDirection:{value:v(1,-.173,.62)},
  helm:{value:new T.Vector2()},curved:{value:new T.Vector4()},vessel:{value:new T.Vector4()}}
 const wake=propwash(U)
 const sky=heavens(scene,U),env={texture:illumination}
 scene.environment=illumination;scene.environmentIntensity=1.17
 await breathe('sky')
 scene.background=new T.Color(0x314859);scene.fog=new T.FogExp2(0x344b62,.00421)
 const hemi=new T.HemisphereLight(0xafd4fc,0x415671,.384)
 scene.add(hemi)
 const sun=new T.DirectionalLight(0xd3e8ff,1.25)
 sun.position.set(36,46,-78)
 sun.castShadow=true;sun.shadow.mapSize.setScalar(lite?1024:2048)
 Object.assign(sun.shadow.camera,{left:-61,right:45,top:40,bottom:-42,near:.5,far:201})
 sun.shadow.normalBias=.023;sun.shadow.bias=-.00029;sun.shadow.radius=1.63
 scene.add(sun)
 const front=new T.DirectionalLight(0x97beef,.529)
 front.position.set(-5,17,44);scene.add(front)
 const terrainSet=terrain(scene,S,U,M,lite);await breathe('rock clusters')
 const towerSet=beacon(scene,M,U);await breathe('beacon')
 const markers=lightkeeper(scene,S,U,M)
 const sea=openWater(scene,renderer,U,lite);await breathe('buoys and water grid')
 const vessel=await steamFerry(scene,M,S,breathe)
 const plating=freeboard(vessel,U)
 await breathe('weathering')
 const interiors=locker(vessel,M,U)
 await breathe('vessel and plating')
 const atmosphere=squall(scene,U,vessel,lite)
 const bolt=stormFlash(scene)
 const body=waveBody(5.74,17.8,3.59,.841)
 vessel.g.scale.setScalar(1)
 const power=new T.PointLight(0xffb675,19.1,21,2)
 power.position.set(0,5.599,.39);vessel.g.add(power)
 await breathe('air and effects');foundry(scene,M);await breathe('materials batch');tighten(scene);await breathe('mesh deduplication')
 const aim=v(),look=v(),earlyHemi=new T.Color(0xffe8d4),sunGold=new T.Color(0xffbb75)
 const earlyFill=new T.Color(0xf6dbc7),earlyFog=new T.Color(0x9c8990),earlyBearing=v(23,14,-89)
 let time=0,skyBank=0
 function update(t,dt,opt={}){
   time=t;U.tempo.value=t
   const weather=opt.weather??.97,strike=opt.strike||0
   const morning=clamp(opt.sunrise||0),blue=clamp(opt.glow||0)
   const polar=opt.polar?1:0
   if(polar){
     curtains??=polarDome(renderer,lite)
     U.aurora.value=curtains.paint(t,opt.comet,opt.mild,opt.bank??0)
   }
   atmosphere.rain.visible=opt.rain??!polar
   if(U.sunrise.value!==morning||U.luciferin.value!==blue||U.north.value!==polar||polar&&skyBank!==opt.bank){
     skyBank=opt.bank
     U.north.value=polar
     U.sunrise.value=morning;U.luciferin.value=blue;U.blueHour.value=blue
     hemi.color.set(0xafd4fc).lerp(earlyHemi,morning)
     sun.color.set(0xd3e8ff).lerp(sunGold,morning)
     sun.position.set(36,46,-78).lerp(earlyBearing,morning)
     front.color.set(0x97beef).lerp(earlyFill,morning)
     scene.environmentIntensity=1.17+morning*.29
     scene.fog.color.set(0x344b62).lerp(earlyFog,morning)
     scene.fog.density=.00421-.00085*morning
     if(polar){
       const east=opt.bank===1,west=opt.bank===-1
       hemi.color.set(east?0xe39baa:west?0x84ffd5:0x9bcfe1)
       front.color.set(east?0x828cd9:west?0x68b2bf:0x689ecc)
       sun.color.set(east?0xb8bdfa:west?0x94ffe2:0xa7d7ea)
       scene.environmentIntensity=.85
       scene.fog.color.set(0x25434d)
     }
   }
   U.strike.value=strike;U.weather.value=weather
   const x=opt.x??18.82,z=opt.z??-33.17,yaw=opt.yaw??1.957,speed=opt.speed??4.2
   const [heave,pitch,bank]=body.tick(dt,x,z,yaw,t,weather,(opt.lat||0)*.067)
   vessel.g.position.set(x,heave+.138,z)
   vessel.g.rotation.set(pitch,yaw,bank,'YXZ')
   U.helm.value.set(opt.helmWork||0,opt.deflection||0)
   // Waves at the bow respond to flow past the plates. The ship's
   // chart position and wake history continue to use ground speed.
   const through=Number.isFinite(opt.waterForward)?Math.max(0,opt.waterForward):speed
   U.vessel.value.set(x,z,yaw,through)
   wake.tick(t,dt,opt)
   plating.tick(t,dt,weather)
   interiors.tick(dt,speed)
   markers.tick(dt,t,opt.lit||0,weather,opt.counts)
   atmosphere.tick(t,dt)
   bolt.tick(dt,strike,weather)
   vessel.tick(t,dt,speed,!!opt.flash,0,1,atmosphere.shared.wind.value,weather)
   aim.fromArray(opt.aim||[x,3.71+heave,z])
   towerSet.beam(aim,opt.power??1,t)
   hemi.intensity=.361+strike*.72+.41*morning;sun.intensity=1.35+strike*1.872+2.79*morning
   if(opt.markerGain!=null)for(let i=0;i<3;i++){
     markers.buoys[i].aura.material.opacity*=opt.markerGain;U.lamps.value[i].w*=opt.markerGain
   }
   if(polar){
     const pulse=.5+.5*Math.sin(.356*t+.985)
     hemi.intensity=.303+.104*pulse
     sun.intensity=.796+.149*pulse
   }
   const a=innerWidth/innerHeight
   camera.aspect=a;camera.fov=opt.fov||36.2
   camera.position.fromArray(opt.from||[0,6.39,46])
   look.fromArray(opt.to||[0,6.43,-39])
   camera.lookAt(look);camera.rotateZ(opt.roll||0)
   camera.updateProjectionMatrix();camera.updateMatrixWorld()
 }
 function aimAt(p,power){towerSet.beam(p,power,time)}
 function reset(){
   body.reset();plating.reset();interiors.reset();wake.reset()
   for(const ring of U.ripples.value)ring.w=0
   U.cetacean.value.w=0
   for(const {body} of markers.buoys)body.reset()
   atmosphere.reset();bolt.reset()
 }
 function draw(quality){
   terrainSet.detail(quality)
   renderer.info.reset()
   atmosphere.group.visible=false;sea.reflect(camera,quality);atmosphere.group.visible=true
   photo.render(scene,camera,time,0,U)
 }
 return {scene,camera,sky,sea,photo,atmosphere,bolt,markers,terrainSet,vessel,towerSet,U,env,update,draw,reset,aimAt}
}
