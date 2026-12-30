import * as T from 'three'
import {group,mesh,rod,box,cylinder,canvasMap,material,knob} from './workshop.js'
import {prng,TAU,clamp} from './mechanism.js'
import {weld} from './batch.js'

// Period fitting. The bridge fore and aft each have a binnacle,
// engine order telegraph and a brake wheel. Behind the glass there
// are only fittings and things left on the way in from East Island.
function wheelroom(root,s,M){
 const fixed=group(root,0,4.873,4.579*s)
 if(s>0)fixed.rotation.y=Math.PI
 const spoke=group(fixed,-.32,1.219,-.886)
 spoke.rotation.x=.183
 cylinder(spoke,M.brass,.077,1.263,0,-.566,.01,8,.141)
 box(spoke,M.dark,.321,.138,.392,0,-.039,.041,.02)
 knob(spoke,M.old,.128,.333,0,0,.138,13)
 mesh(spoke,new T.TorusGeometry(.461,.036,6,34),M.copper,0,0,.291)
 mesh(spoke,new T.TorusGeometry(.44,.009,4,31),M.pale,0,0,.291)
 for(let i=0;i<9;i++){
   const x=Math.cos(i*TAU/9),y=Math.sin(i*TAU/9)
   rod(spoke,M.dark,[0,0,.291],[.561*x,.561*y,.291],.026,6)
   rod(spoke,M.old,[.426*x,.426*y,.291],[.48*x,.48*y,.291],.042,6)
 }
 knob(spoke,M.pale,.123,.046,0,0,.323,9)
 const tele=group(fixed,.641,0,-.831)
 cylinder(tele,M.iron,.11,1.292,0,.69,0,8,.199)
 knob(tele,M.copper,.259,.153,0,1.362,0,14)
 knob(tele,M.pale,.22,.017,0,1.362,.089,14)
 for(const k of [-1,1]){
  rod(tele,M.dark,[0,1.33,.122],[.246*k,1.69,.122],.027,5)
  knob(tele,M.brass,.061,.11,.246*k,1.69,.122,7)
 }
 // A small working table and a chart tube over the narrow rear door.
 box(fixed,M.iron,.481,1.012,1.261,1.362,.524,-.353,0)
 box(fixed,M.old,.554,.087,1.336,1.323,1.04,-.386,.012)
 box(fixed,M.pale,.316,.026,.617,1.332,1.108,-.535,0).rotation.y=.106
 cylinder(fixed,M.brass,.101,.172,1.234,1.157,.012,8)
 for(const d of [-1,1]){
    rod(fixed,M.black,[.914*d,2.036,-1.15],[.914*d,2.097,.429],.023,5)
    for(const z of [-1.039,.25])rod(fixed,M.old,[.914*d,2.177,z],[.914*d,2.061,z],.033,6)
    // Thin door reveal turns a featureless bright panel into a recessed light.
    box(fixed,M.old,.041,1.104,.046,1.77*d,1.561,.394,0)
    box(fixed,M.dark,.051,1.111,.057,1.769*d,1.561,1.037,0)
    for(const y of [1.048,1.382,2.077])box(fixed,M.dark,.053,.039,.685,1.77*d,y,.716,0)
    box(fixed,M.copper,.02,.944,.014,1.761*d,1.529,.814,0)
    rod(fixed,M.old,[1.769*d,.969,.258],[1.769*d,.788,.258],.023,6)
 }
}
function passage(root,s,M,r){
 const port=group(root,0,2.214,0)
 for(const k of [-1,1]){
    const x=2.021*s
    // Access panel at either end. A ring pull puts a human scale on the door.
    const door=group(port,x,0,6.553*k)
    box(door,M.dark,.048,1.976,.363,.073*s,1.266,0,0)
    for(const y of [.673,1.029,1.498])box(door,M.old,.041,.027,.336,.102*s,y,0,0)
    mesh(door,new T.TorusGeometry(.069,.013,5,13),M.pale,.117*s,1.159,.01).rotation.y=Math.PI/2
 }
 for(let i=0;i<8;i++){
   const z=(i-3.5)*1.594
   if(Math.abs(z)<1||r()<.13)continue
   const rack=group(port,(.96+r()*.41)*s,1.632,z+.24)
   const w=.379+.314*r(),a=.251+r()*.119,h=.254+r()*.218
   const color=[M.iron,M.red,M.old,M.dark,M.enamel][Math.floor(r()*5)]
   const tilt=.116*(r()-.5)
   rack.rotation.y=tilt
   // A few hard leather trunks, each with a rim, two belts and a handle.
   box(rack,color,w,h,a,0,h*.5,0,0)
   box(rack,M.old,w+.012,.019,a+.015,0,h*.776,0,0)
   for(const side of [-1,1]){
     box(rack,M.dark,.028,h+.016,a+.016,side*w*.352,h*.5,0,0)
     box(rack,M.dark,.016,.056,.026,side*.073,h+.022,0,0)
   }
   box(rack,M.old,.176,.022,.027,0,h+.048,0,0)
   // The table immediately inboard of a window holds an enamel
   // flask, or the blue tin and lid from the post office.
   if(i===1||i===4||i===6){
     const tray=group(port,1.612*s,.755,z-.083)
     box(tray,M.dark,.453,.053,.627,0,0,0,0)
     const color=(i===6?M.enamel:M.red)
     cylinder(tray,color,.107,.458,0,.243,0,10)
     cylinder(tray,M.dark,.071,.07,0,.51,0,9)
     cylinder(tray,M.brass,.109,.053,0,.468,0,9)
     mesh(tray,new T.TorusGeometry(.094,.012,5,12),M.pale,0,.285,.119).rotation.y=Math.PI/2
   }
 }
 // Cut a narrower light on each entrance. The vertical brass rail
 // catches the lamp but the lower panel stays in shadow.
 for(const d of [-1,1]){
   box(port,M.dark,.042,.052,.302,s*2.181,1.744,d*.246,0)
   box(port,M.brass,.036,.014,.223,s*2.167,.803,d*.246,0)
   box(port,M.old,.037,.178,.016,s*2.17,1.431,d*.247,0)
 }
}
function plates(root,M){
 const bitmap=canvasMap(640,148,(c,w,h)=>{
  c.fillStyle='#e0cea3';c.fillRect(0,0,w,h)
  c.fillStyle='#274248';c.fillRect(5,5,w-10,h-10)
  c.fillStyle='#d2bc86';c.fillRect(13,13,w-26,h-26)
  c.fillStyle='#132229';c.textAlign='center';c.textBaseline='middle'
  c.font='600 89px "Harbour Song","SimSun",serif'
  c.fillText('东 岛　 雾 岬 港',w*.5,h*.53,w-82)
  c.strokeStyle='#692c1c';c.lineWidth=5
  for(const s of [-1,1]){
    c.beginPath();c.moveTo(236-20*s,76-11*s);c.lineTo(236+20*s,76-11*s)
    c.lineTo(236+10*s,76-21*s);c.stroke()
  }
  for(const x of [24,616]){c.fillStyle='#594425';c.beginPath();c.arc(x,h*.5,7,0,TAU);c.fill()}
 })
 const enamel=material(0xffffff,.53,.329,{map:bitmap,emissive:0x917446,emissiveMap:bitmap,emissiveIntensity:.347})
 const signs=group(root)
 for(const s of [-1,1]){
   const mount=group(root,2.506*s,4.426,0)
   for(const d of [-1,1])rod(mount,M.iron,[0,.24,.83*d],[0,0,.83*d],.019,5)
   box(mount,M.dark,.047,.448,1.88,0,0,0,.019)
   mesh(signs,new T.PlaneGeometry(1.832,.412),enamel,2.531*s,4.426,0).rotation.y=s*Math.PI/2
 }
 weld(signs)
}

// Lightweight fabric panels hang from rods inside the corridor.
// The eyelets are fixed. Lower edges lag the ship's roll and the draught.
function curtains(g,U){
 const p=[],n=[],coords=[],idx=[],colors=[]
 const r=prng(6305)
 for(const side of [-1,1]){
  for(let k=-5;k<=5;k++){
   if(!k||k===5*side||r()<.294)continue
   const phase=r()*TAU,direction=r()<.538?-1:1
   const base=k*1.183
   const w=.26+r()*.396
   const res=10
   for(let j=0;j<=6;j++){
    const v=j/6,draw=1.-.54*Math.sin(v*2.924)
    for(let i=0;i<=res;i++){
      const u=i/res,pleat=phase+u*TAU*2.933
      const z=base+direction*(.447-u*w*draw+.07*(1-draw))
      const y=2.214+2.062-v*(1.207+.041*Math.cos(pleat)+.1*u)
      const x=side*(1.776+.066*Math.cos(pleat)*(.54+.46*draw))
      const q=p.length/3
      p.push(x,y,z)
      n.push(side*.686,0,-direction*Math.sin(pleat))
      coords.push(u,v,phase)
      if(i&&j)idx.push(q-res-2,q-res-1,q-1,q,q-1,q-res-1)
    }
   }
  }
 }
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.Float32BufferAttribute(p,3))
 geom.setAttribute('normal',new T.Float32BufferAttribute(n,3))
 geom.setAttribute('drape',new T.Float32BufferAttribute(coords,3))
 geom.setIndex(idx)
 const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{tempo:U.tempo,breeze:{value:0},swing:{value:0},spectrum:U.spray,strike:U.strike},
   vertexShader:`
   attribute vec3 drape;
   uniform float tempo,breeze,swing;
   varying vec3 V;
   void main(){
     float v=drape.y,amp=drape.y*drape.y;
     vec3 q=position;
     float b=sin(tempo*3.54+drape.z-.342*position.z)+.53*sin(tempo*4.15+drape.z*1.646);
     q.z+=amp*(.027*b*breeze+.023*breeze);
     q.x+=amp*(swing+.017*sin(tempo*3.13+drape.z+2.8*v));
     V=vec3(drape.x,drape.y,drape.z);
     gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
   }`,
   fragmentShader:`
   varying vec3 V;
   uniform sampler2D spectrum; uniform float strike;
   void main(){
     vec3 tone=mix(vec3(.039,.0202,.013),vec3(.043,.038,.029),.5+.5*sin(V.z));
     float radiance=.726+.232*sin(V.x*18.43+V.z)+.12*V.x+.21*texture2D(spectrum,V.xy).b;
     float seam=smoothstep(.813,.927,V.x)-smoothstep(.937,.985,V.x);
     tone+=vec3(.049,.016,.003)*V.x+.042*vec3(.258,.371,.842)*strike;
     tone*=radiance*(.471+.72*sin(V.y*3.14159))*(1.+.591*seam);
     gl_FragColor=vec4(tone,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`})
 const cloth=new T.Mesh(geom,mat)
 cloth.castShadow=cloth.receiveShadow=false
 g.add(cloth)
 let x=0,vx=0
 function tick(dt,velocity){
  const target=clamp(g.rotation.z,-.093,.093)*.637
  const steps=Math.max(1,Math.ceil(dt*70)),h=dt/steps
  for(let j=0;j<steps;j++){
    vx+=h*((target-x)*35.14-vx*5.26)
    x+=h*vx
  }
  mat.uniforms.swing.value=x
  mat.uniforms.breeze.value=clamp(.53+velocity*.137)
 }
 return {tick,reset(){x=vx=0}}
}
export function locker(vessel,M,U){
 const root=group(vessel.g)
 const r=prng(433121)
 for(const s of [-1,1]){
    wheelroom(root,s,M)
    passage(root,s,M,r)
 }
 plates(root,M)
 weld(root)
 const shade=curtains(vessel.g,U)
 return shade
}
