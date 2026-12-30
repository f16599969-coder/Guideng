import {crown} from './etch-gears.js'
import {benchFinishes} from './etch-surface.js'
import * as T from 'three'
import {readLight} from './radiance.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {TAU,prng,clamp} from './mechanism.js'
export const v=(x,y,z)=>new T.Vector3(x,y,z)
export function group(parent,x=0,y=0,z=0){
 const g=new T.Group()
 parent.add(g);g.position.set(x,y,z)
 return g
}
export const material=(color,roughness=.5,metalness=0,p={})=>new T.MeshStandardMaterial({color,metalness,roughness,...p})
export const basic=(color,p={})=>new T.MeshBasicMaterial({color,...p})
export function canvasMap(width,height,paint){
 const c=document.createElement('canvas')
 const actual=enamelSize(width,height)
 c.width=actual;c.height=width===height?actual:height
 const ctx=c.getContext('2d',{willReadFrequently:true})
 if(actual!==width)ctx.scale(actual/width,actual/width)
 paint(ctx,width,height)
 const tex=new T.CanvasTexture(c)
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=6
 return tex
}
export const decal=(map,o={})=>material(0xffffff,.52,.08,{map,...o})
import {asset,imageAsset,enamelSize} from './picture.js'
export {asset}
export async function stock(scene,renderer,compact=false){
 const textures={}
 const max=renderer.capabilities.getMaxAnisotropy()
 const names=['alloyc','alloyn','alloyr','hiden','hider','deskc','deskn','deskr','woodc','woodn','woodr','spectrum','etch-patina']
 const [env,harbor]=await Promise.all([readLight(asset('light-room.webp')),imageAsset('anchorage',true,true),...names.map(async n=>{
  const t=await imageAsset(n,n.endsWith('c'),true)
  t.anisotropy=Math.min(compact?3:6,max);t.wrapS=t.wrapT=T.RepeatWrapping
  textures[n]=t
 })])
 harbor.colorSpace=T.SRGBColorSpace
 scene.environment=env
 scene.environmentIntensity=1.05
 scene.environmentRotation.y=0
 function skin(prefix,x=1,y=1,strength=.5){
  const at=q=>{
   const t=textures[prefix+q]
   if(!t)return null
   const c=t.clone();c.repeat.set(x,y);return c
  }
  return {map:at('c'),normalMap:at('n'),roughnessMap:at('r'),normalScale:new T.Vector2(strength,strength)}
 }
 const brass=skin('alloy',1,1,.36),grain=skin('wood',1,1,.63)
 const metal=(color,r=.52,m=.9)=>material(color,r,m,brass)
 const M={
  brass:metal(0xf3b568,.389,.92),old:metal(0xc28e59,.581,.88),pale:metal(0xffdd93,.339,.95),copper:metal(0xcc7143,.52,.86),
  dark:metal(0x5c4131,.65,.84),iron:metal(0x373f42,.62,.74),steel:metal(0xabb6b3,.49,.9),black:metal(0x141d20,.72,.68),
  enamel:metal(0x073940,.51,.4),blue:metal(0x17343c,.64,.35),red:metal(0x9c3320,.5,.34),
  desk:material(0xcda789,.94,0,skin('desk',2.7,2.1,.96)),wood:material(0xdbab8c,.85,0,grain),lacquer:material(0xa98371,.76,.05,grain),
  leather:material(0x1b3c36,1,.03,skin('hide',2,1,.7)),cloth:material(0x2c1914,.97,0,skin('hide',1,1,.85)),
  cream:material(0xe4d6b3,.42,.12),bone:material(0xd4c096,.75,.03),void:material(0x100e0a,.85,.24),
  glass:new T.MeshPhysicalMaterial({color:0x96b9b9,metalness:.16,roughness:.12,transparent:true,opacity:.21,depthWrite:false,clearcoat:.72}),
  dim:material(0x2b271e,.25,.51),
  light:material(0xf9eacb,.3,.15,{emissive:0xffc471,emissiveIntensity:2.8}),
  mint:material(0x72eace,.24,.15,{emissive:0x55fec9,emissiveIntensity:1.6}),
  hit:new T.MeshBasicMaterial({visible:false}),
 }
 benchFinishes(M,textures['etch-patina'],compact)
 Object.defineProperty(M,'spectrum',{value:textures.spectrum})
 Object.defineProperty(M,'harbor',{value:harbor})
 return M
}
export function mesh(parent,geometry,mat,x=0,y=0,z=0){
 const m=new T.Mesh(geometry,mat)
 parent.add(m);m.position.set(x,y,z)
 m.castShadow=!!mat.visible&&!mat.transparent&&!mat.isMeshBasicMaterial
 m.receiveShadow=!mat.transparent
 return m
}
export function box(g,m,w,h,d,x=0,y=0,z=0,r=.012){
 return mesh(g,r?new RoundedBoxGeometry(w,h,d,1,Math.min(w/2,h/2,d/2,r)):new T.BoxGeometry(w,h,d),m,x,y,z)
}
export function cylinder(g,m,r,h,x=0,y=0,z=0,n=48,bot=r){
 return mesh(g,new T.CylinderGeometry(r,bot,h,n),m,x,y,z)
}
export function knob(g,m,r,h,x=0,y=0,z=0,n=40){
 const a=cylinder(g,m,r,h,x,y,z,n);a.rotation.x=Math.PI/2;return a
}
export function ball(g,m,r,x=0,y=0,z=0,n=16){
 return mesh(g,new T.SphereGeometry(r,n,Math.max(5,Math.round(n*.63))),m,x,y,z)
}
export function wire(g,m,pts,r=.012,seg=20,sides=7){
 const curve=new T.CatmullRomCurve3(pts.map(a=>v(...a)))
 return mesh(g,new T.TubeGeometry(curve,seg,r,sides,false),m)
}
export function rod(g,m,a,b,r=.01,sides=8){
 const u=v(...a),w=v(...b),dir=w.clone().sub(u),p=u.add(w).multiplyScalar(.5)
 const o=cylinder(g,m,r,dir.length(),p.x,p.y,p.z,sides)
 o.quaternion.setFromUnitVectors(v(0,1,0),dir.normalize())
 return o
}
export function loop(g,m,r,t,y=0,x=0,z=0,n=96){
 const o=mesh(g,new T.TorusGeometry(r,t,8,n),m,x,y,z)
 o.rotation.x=-Math.PI/2;return o
}
export function flat(g,m,w,h,x=0,y=0,z=0){
 const o=mesh(g,new T.PlaneGeometry(w,h),m,x,y,z)
 o.rotation.x=-Math.PI/2;o.castShadow=false
 return o
}
export function ring(g,m,inner,outer,y,n=128){
 const geo=new T.RingGeometry(inner,outer,n,1)
 const uv=geo.attributes.uv,pos=geo.attributes.position
 for(let i=0;i<uv.count;i++)uv.setXY(i,pos.getX(i)/outer*.5+.5,pos.getY(i)/outer*.5+.5)
 const o=mesh(g,geo,m,0,y,0);o.rotation.x=-Math.PI/2
 return o
}
// Turn a profile on a lathe. The discontinuities between chamfers are intentional.
export function lathe(g,m,profile,y=0,n=96,x=0,z=0){
 const geo=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),n)
 return mesh(g,geo,m,x,y,z)
}
export function bezel(g,m,r,h,y,x=0,z=0,t=.019,n=96){
 t=Math.min(h*.46,t,r*.24)
 return lathe(g,m,[[.0001,-h*.5],[r-t,-h*.5],[r,-h*.5+t],[r,h*.5-t],[r-t,h*.5],[.0001,h*.5]],y,n,x,z)
}
export function band(g,m,r,h,depth,y,n=96){
 const k=Math.min(h*.26,depth*.3,.024),a=h/2,i=r-depth
 return lathe(g,m,[[i,-a],[r-k,-a],[r,-a+k],[r,a-k],[r-k,a],[i+k,a],[i,a-k],[i,-a]],y,n)
}
export function polar(r,a){return [Math.sin(a)*r,-Math.cos(a)*r]}
export function screw(g,M,x,y,z,r=.046,spin=0){
 cylinder(g,M.dark,r*1.23,.008,x,y,z,16)
 cylinder(g,M.steel,r,.023,x,y+.013,z,16)
 box(g,M.void,r*1.53,.004,r*.29,x,y+.025,z,0).rotation.y=spin+Math.sin(x*19+z*79)*2
}
export function bolts(g,M,r,y,n,scale=.047,offset=.5){
 for(let i=0;i<n;i++){const [x,z]=polar(r,(i+offset)*TAU/n);screw(g,M,x,y,z,scale)}
}
export function reeded(g,m,r,y,h,count,w=.018){
 for(let i=0;i<count;i++){
  const a=TAU*i/count,[x,z]=polar(r,a)
  box(g,m,w,h,w*1.4,x,y,z,0).rotation.y=-a+.13
 }
}
export function cog(g,M,r,y,n=20,x=0,z=0,mat=M.old){
 const c=group(g,x,y,z)
 mesh(c,crown(r,n,.059),mat)
 for(let i=0;i<3;i++)box(c,mat,r*.124,.037,r*1.446,0,0,0,0).rotation.y=i*Math.PI/3
 const start=n<14?.663:.73
 const shoulder=r*start
 lathe(c,M.pale,[[shoulder+.002,.029],[shoulder,.032],[shoulder-.004,.029]],0,Math.max(24,n*2))
 cylinder(c,M.dark,r*.265,.065,0,0,0,18)
 cylinder(c,M.brass,r*.19,.073,0,.007,0,20)
 screw(c,M,0,.042,0,r*.116)
 return fuse(c)
}
// Batch *only direct, static children* by material. Animated groups and
// addressable surfaces stay separate. This deliberately does not merge hit tests.
export function fuse(g){
 const bins=new Map()
 for(const obj of [...g.children]){
  if(!obj.isMesh||obj.userData.dynamic||!obj.material.visible||obj.material.transparent)continue
  const k=obj.material.uuid+' '+obj.castShadow+' '+obj.receiveShadow
  if(!bins.has(k))bins.set(k,[])
  bins.get(k).push(obj)
 }
 for(const batch of bins.values()){
  if(batch.length<2)continue
  const geos=batch.map(o=>{
   o.updateMatrix()
   const q=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
   for(const k in q.attributes)if(!['position','normal','uv'].includes(k))q.deleteAttribute(k)
   q.applyMatrix4(o.matrix)
   g.remove(o);return q
  })
  const a=batch[0],out=mesh(g,mergeGeometries(geos),a.material)
  out.castShadow=a.castShadow;out.receiveShadow=a.receiveShadow
  geos.forEach(x=>x.dispose())
 }
 return g
}
export function dynamic(obj){obj.userData.dynamic=true;return obj}
export function glowMap(){
 return canvasMap(128,128,ctx=>{
  const grad=ctx.createRadialGradient(64,64,0,64,64,64)
  for(const [p,a] of [[0,1],[.1,.68],[.29,.28],[.55,.08],[1,0]])grad.addColorStop(p,'rgba(255,255,255,'+a+')')
  ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
 })
}
let lampMap=null
export function glow(g,x,y,z,size,color,opacity=.42){
 lampMap??=glowMap()
 const s=new T.Sprite(new T.SpriteMaterial({map:lampMap,color,opacity,blending:T.AdditiveBlending,transparent:true,depthWrite:false}))
 s.scale.set(size,size,1);s.position.set(x,y,z);g.add(s)
 return s
}
export function shade(g,x,y,z,w,h,a=.67){
 const map=canvasMap(128,128,(c)=>{
  const b=c.createRadialGradient(64,64,0,64,64,64)
  for(const [p,k] of [[0,.99],[.67,.95],[.83,.68],[.91,.27],[1,0]])b.addColorStop(p,'rgba(0,0,0,'+k+')')
  c.fillStyle=b;c.fillRect(0,0,128,128)
 })
 const o=flat(g,basic(0x000000,{map,transparent:true,depthWrite:false,opacity:a}),w,h,x,y,z)
 return o
}
