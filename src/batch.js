import * as T from 'three'
// Collect the fixed parts of a local subassembly. Keep all interactive parents
// in place, so raycasts, hinges and contacts use their true local coordinates.
const mat=new T.Matrix4(),origin=new T.Matrix4()
// Write each source vertex once. The earlier pipeline expanded every
// triangle, transformed it, merged the arrays, then hashed all vertices to
// recover the same edge indexing. Preserve seams without that round trip.
const local=new T.Matrix4(),normal=new T.Matrix3(),xyz=new T.Vector3()
function bounded(src,n){
 // Never clamp emissive values or negative data. Only the physically
 // bounded arrays belonging to static batches are candidates.
 const out=new Uint16Array(src.length)
 for(let i=0;i<src.length;i++){
    const x=src[i]
    if(!(x>=0&&x<=1))return new T.BufferAttribute(src,n)
    out[i]=Math.round(x*65535)
 }
 return new T.BufferAttribute(out,n,true)
}
function joined(items,finish=false){
 let count=0,indices=0
 for(const o of items){
   const g=o.geometry,n=g.attributes.position.count
   count+=n;indices+=g.index?.count??n
 }
 const positions=new Float32Array(count*3),uv=new Float32Array(count*2),normals=new Float32Array(count*3)
 const faces=count>=65535?new Uint32Array(indices):new Uint16Array(indices)
 const rgb=finish?new Float32Array(count*3):null,alloy=finish?new Float32Array(count*2):null
 let next=0,edge=0
 for(const o of items){
   const g=o.geometry,p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,m=g.index?.array
   const tint=o.material.color
   if(finish){o.updateMatrix();local.copy(o.matrix)}
   else local.multiplyMatrices(origin,o.matrixWorld)
   normal.getNormalMatrix(local)
   const count=p.count
   for(let j=0;j<count;j++){
     const k=next+j
     xyz.fromBufferAttribute(p,j).applyMatrix4(local).toArray(positions,k*3)
     if(n)xyz.fromBufferAttribute(n,j).applyNormalMatrix(normal).toArray(normals,k*3)
     if(u){uv[k*2]=u.getX(j);uv[k*2+1]=u.getY(j)}
     if(finish){
       tint.toArray(rgb,k*3)
       alloy[2*k]=o.material.roughness;alloy[2*k+1]=o.material.metalness
     }
   }
   if(m)for(let j=0;j<m.length;j++)faces[edge++]=next+m[j]
   else for(let j=0;j<count;j++)faces[edge++]=next+j
   next+=count
   o.removeFromParent()
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(positions,3))
 geo.setAttribute('normal',new T.BufferAttribute(normals,3))
 geo.setAttribute('uv',new T.BufferAttribute(uv,2))
 if(finish){
   geo.setAttribute('color',bounded(rgb,3))
   geo.setAttribute('finish',bounded(alloy,2))
 }
 geo.setIndex(new T.BufferAttribute(faces,1))
 return geo
}
function* joinGroups(base,independent){
 const excluded=new Set(independent)
 const bins=new Map()
 function gather(o){
  if(excluded.has(o)||o.userData.dynamic||!o.visible||o.isInstancedMesh)return
  if(o.isMesh&&o.material.visible&&!o.material.transparent&&!o.material.isShaderMaterial){
    const k=o.material.uuid+' '+o.castShadow+' '+o.receiveShadow
    if(!bins.has(k))bins.set(k,[])
    bins.get(k).push(o)
  }else if(!o.isMesh)for(const c of o.children)gather(c)
 }
 gather(base)
 base.updateWorldMatrix(true,true)
 const inverse=base.matrixWorld.clone().invert()
 yield 0
 for(const a of bins.values()){
  if(a.length<2)continue
  origin.copy(inverse)
  const out=new T.Mesh(joined(a),a[0].material)
  out.castShadow=a[0].castShadow;out.receiveShadow=a[0].receiveShadow
  base.add(out)
  yield a.length
 }
}
export function weld(base,independent=[]){
 for(const _ of joinGroups(base,independent)){}
}
// The open-sea model has several thousand brass fixings and window
// frames. Yield between material groups, never inside a geometry copy.
export async function weldInStages(base,breathe){
 let now=performance.now()
 for(const _ of joinGroups(base,[])){
  if(performance.now()-now>4.9){
    await breathe('ship weld slice')
    now=performance.now()
  }
 }
}
// One draw per shared geometry/material. Transforms are recomputed only when
// a participant actually moves. Nearby hit volumes are never instanced.
export function stamps(base,geo,material,count,{cast=true,receive=true}={}){
 const batch=new T.InstancedMesh(geo,material,count)
 batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
 batch.castShadow=cast;batch.receiveShadow=receive
 batch.count=0;batch.frustumCulled=false;base.add(batch)
 batch.userData.dynamic=true
 return {
  batch,
  begin(){batch.count=0},
  set(o,m){
   if(m)mat.multiplyMatrices(m,o)
   else mat.copy(o)
   batch.setMatrixAt(batch.count++,mat)
  },
  done(){batch.instanceMatrix.needsUpdate=true}
 }
}
// The same alloy maps cover most of the instrument. Tint, metalness and
// roughness are vertex attributes, so a rigid assembly takes one submission.
// Indices are compacted afterwards; no interpolation crosses a material seam.
export function foundry(base,M){
 const alloy=M.brass.clone()
 alloy.vertexColors=true
 alloy.color.set(0xffffff)
 alloy.roughness=alloy.metalness=1
 alloy.onBeforeCompile=shader=>{
  shader.vertexShader='attribute vec2 finish; varying vec2 vFinish;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFinish=finish;')
  shader.fragmentShader='varying vec2 vFinish;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor *=vFinish.x;').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor *=vFinish.y;')
 }
 const groups=[]
 base.traverse(o=>{if(o.isGroup)groups.push(o)})
 for(const g of groups){
  for(const cast of [true,false]){
   const batch=g.children.filter(c=>c.isMesh&&!c.userData.dynamic&&!c.isInstancedMesh&&c.material?.map===M.brass.map&&c.material.visible&&!c.material.transparent&&c.visible&&c.castShadow===cast&&c.receiveShadow)
   if(batch.length<2)continue
   const obj=new T.Mesh(joined(batch,true),alloy)
   obj.receiveShadow=true;obj.castShadow=cast
   g.add(obj)
     }
 }
}
export function tighten(g){
 g.traverse(o=>{
   if(o.isMesh&&o.geometry&&o.material.visible&&o.geometry.index==null&&!o.userData.dynamic&&!o.isInstancedMesh){
    // Duplicate vertices after material packing occur at identical corner
    // attributes. Reindex exactly; hard edges and UV seams are retained.
    const geo=o.geometry,a=geo.getAttribute('position')
    if(!a||a.count<168||geo.getAttribute('tangent'))return
    if(geo.attributes.uv&&geo.attributes.normal&&Object.values(geo.attributes).every(a=>a.array instanceof Float32Array)){
     const attrs=Object.values(geo.attributes),keys=new Map(),items=[],indices=[]
     const asInt=attrs.map(q=>new Uint32Array(q.array.buffer))
     for(let i=0;i<a.count;i++){
      let h=0
      for(let t=0;t<attrs.length;t++){
       const n=attrs[t].itemSize,data=asInt[t],j=i*n
       for(let k=0;k<n;k++)h=Math.imul(h^data[j+k],16777619)
      }
      const idx=keys.get(h)
      let found=idx!==undefined
      if(found){
        const old=items[idx]
        for(let t=0;t<attrs.length;t++){
         const n=attrs[t].itemSize,data=asInt[t],j=i*n,b=old*n
         for(let k=0;k<n;k++)if(data[j+k]!==data[b+k]){found=false;break}
        }
      }
      if(!found){keys.set(h,items.length);indices.push(items.length);items.push(i)}
      else indices.push(idx)
     }
     if(items.length>.93*a.count)return
     const out=new T.BufferGeometry()
     for(const [k,attr] of Object.entries(geo.attributes)){
       const size=attr.itemSize,arr=new Float32Array(size*items.length)
       for(let t=0;t<items.length;t++)for(let j=0;j<size;j++)arr[t*size+j]=attr.array[items[t]*size+j]
       out.setAttribute(k,new T.BufferAttribute(arr,size))
     }
     out.setIndex(indices);o.geometry=out
    }
   }
 })
}
