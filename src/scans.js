import * as T from 'three'
import {asset,material} from './workshop.js'
import {clamp} from './mechanism.js'

import {imageAsset} from './picture.js'
export {imageAsset}
export function unpack(data){
 const view=new DataView(data),parts=[]
 let start=0
 while(start<data.byteLength){
  const n=view.getUint32(start,true),len=view.getUint32(start+4,true)
  if(n>65535||!n||len%3||start+48+14*n+2*len>data.byteLength)throw Error('Invalid coastal mesh')
  const lo=[],hi=[]
  for(let i=0;i<10;i++)(i<5?lo:hi).push(view.getFloat32(start+8+4*i,true))
  const positions=new Float32Array(n*3),normals=new Float32Array(n*3),uv=new Float32Array(n*2)
  start+=48
  for(let i=0;i<n;i++,start+=14){
   for(let a=0;a<5;a++){
    const v=lo[a]+(hi[a]-lo[a])*view.getUint16(start+2*a,true)/65535
    if(a<3)positions[i*3+a]=v
    else uv[i*2+a-3]=v
   }
   const u=view.getInt16(start+10,true)/32767,v=view.getInt16(start+12,true)/32767
   const z=1-Math.abs(u)-Math.abs(v)
   const x=z>=0?u:(1-Math.abs(v))*(u<0?-1:1)
   const y=z>=0?v:(1-Math.abs(u))*(v<0?-1:1)
   const l=Math.sqrt(x*x+y*y+z*z)
   normals[3*i]=x/l;normals[3*i+1]=y/l;normals[3*i+2]=z/l
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(positions,3))
  geo.setAttribute('normal',new T.BufferAttribute(normals,3))
  geo.setAttribute('uv',new T.BufferAttribute(uv,2))
  geo.setIndex(new T.BufferAttribute(new Uint16Array(data,start,len),1))
  geo.computeBoundingBox();geo.computeBoundingSphere()
  parts.push(geo)
  start+=len*2
 }
 return parts
}
export async function scan(name){
 const [data,col,nor,arm,emission]=await Promise.all([
  fetch(asset(name+'.bin')).then(r=>r.arrayBuffer()),
  imageAsset(name+'c',true),imageAsset(name+'n'),imageAsset(name+'r'),
  name==='signal'?imageAsset(name+'e',true):null
 ])
 const parts=unpack(data)
 const mat=material(0xffffff,.79,1,{map:col,roughnessMap:arm,metalnessMap:arm,aoMap:arm,normalMap:nor})
 mat.normalScale.set(.84,-.84)
 if(emission){mat.emissiveMap=emission;mat.emissive.set(0xffd37e);mat.emissiveIntensity=5}
 function make(parent,override=mat){
  const base=new T.Mesh(parts[0],override)
  base.castShadow=true;base.receiveShadow=true;parent.add(base)
  for(let i=1;i<parts.length;i++)base.add(new T.Mesh(parts[i],override))
  return base
 }
 return {make,parts,mat,col,nor,arm}
}
export async function shoalMaps(){
 const [sky,marker,signal,boulder,cliff,plates,bumps,coatings]=await Promise.all([
  imageAsset('squall',true,true),scan('marker'),scan('signal'),scan('boulder'),scan('cliff'),imageAsset('platingc',true,true),imageAsset('platingn',false,true),imageAsset('platingr',false,true)
 ])
 const levels=[boulder.parts[0]],detail=new Uint16Array(await fetch(asset('ledge.bin')).then(r=>r.arrayBuffer()))
 let next=0
 while(next<detail.length){
  const n=detail[next++],geo=new T.BufferGeometry()
  if(!n||n%3||next+n>detail.length)throw Error('Invalid ledge indices')
  for(const [channel,attr] of Object.entries(levels[0].attributes))geo.setAttribute(channel,attr)
  geo.setIndex(new T.BufferAttribute(detail.subarray(next,next+n),1))
  geo.boundingBox=levels[0].boundingBox;geo.boundingSphere=levels[0].boundingSphere
  levels.push(geo);next+=n
 }
 if(levels.length!==4)throw Error('Invalid ledge levels')
 return {sky,marker,signal,boulder,cliff,plates,bumps,coatings,levels}
}
