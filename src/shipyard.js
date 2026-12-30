import * as T from 'three'
import {inletShaders} from './commission.js'
import {makeHarbor} from './harbor.js'
// Yield during the high-detail mesh build. Program compilation and uploads
// share the intervening frames. Never leave an offscreen framebuffer bound
// when giving control back to the main loop.
const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
function record(label,t){
 if(__STUDIO__)(window.calibration??=[]).push([label,+t.toFixed(2),+(performance.now()-t).toFixed(2)])
}
async function upload(R,scene){
 const needed=new Set()
 const add=t=>{if(t?.isTexture&&!t.isRenderTargetTexture&&!R.properties.get(t).__webglTexture)needed.add(t)}
 const collect=m=>{
  if(!m)return
  for(const t of Object.values(m))add(t)
  if(m.uniforms)for(const u of Object.values(m.uniforms))add(u.value)
 }
 scene.traverseVisible(o=>{if(Array.isArray(o.material))o.material.forEach(collect);else collect(o.material)})
 add(scene.environment)
 for(const t of needed){
  await frame()
  const start=performance.now()
  R.initTexture(t)
  if(__STUDIO__)record(t.name||('upload '+t.image?.width+' #'+t.id),start)
 }
}
export async function prepareInlet(R,stock,photo,lite){
 let start=performance.now()
 const breathe=async (name='vessel')=>{
   if(__STUDIO__)record(name,start)
   await frame()
   start=performance.now()
 }
 const world=await makeHarbor(R,stock,photo,lite,breathe)
 world.update(0,0,{})
 const current=R.getRenderTarget(),out=photo.precompile()
 let shaders
 try{
   R.setRenderTarget(world.sea.pass.target)
   shaders=inletShaders(R,world.scene,world.camera)
 }finally{R.setRenderTarget(current)}
 if(__STUDIO__)record('compile submission',start)
 await Promise.all([out,shaders,upload(R,world.scene)])
 if(__STUDIO__)record('compile and uploads',start)
 await frame()
 // ANGLE creates some input layouts, samplers and shadow variants only
 // on a draw, even after shader linking. Finish this before the first cut.
 const scratch=new T.WebGLRenderTarget(16,16,{type:photo.beauty.texture.type,depthBuffer:true})
 const before=R.getRenderTarget()
 const hot=performance.now()
 try{
   R.setRenderTarget(scratch)
   R.render(world.scene,world.camera)
 }finally{
   R.setRenderTarget(before)
   scratch.dispose()
 }
 if(__STUDIO__)record('offscreen draw',hot)
 await frame()
 world.reset()
 return world
}

export async function primeStation(R,H,study){
 // A hidden SkinnedMesh compiles an entirely different shader path from
 // the ship. Exercise both droplet draw calls before uncovering the lens.
 const start=performance.now(),current=R.getRenderTarget()
 const mat=H.scene.environment
 const patch=new T.WebGLRenderTarget(16,16,{type:H.sea.pass.texture.type,depthBuffer:true})
 try{
   study.start(2,11.317)
   study.frame(0,true)
   study.W.group.traverse(o=>{o.visible=true})
   let ready
   try{
    R.setRenderTarget(patch)
    ready=R.compileAsync(H.scene,H.camera)
   }finally{R.setRenderTarget(current)}
   await ready;await frame()
   try{
    R.setRenderTarget(patch)
    R.render(H.scene,H.camera)
   }finally{R.setRenderTarget(current)}
   await frame()
   // The electrical light inside the wheelhouse is a child of the vessel.
   // A study hides the ferry, so the night watch needs a second program
   // for every lit transparent spray and skinned material. Queue both the
   // linear reflection path and direct-to-canvas variant before departure.
   H.scene.environment=mat;H.vessel.g.visible=true
   try{
     R.setRenderTarget(patch)
     ready=inletShaders(R,H.scene,H.camera)
   }finally{R.setRenderTarget(current)}
   await ready
   if(!R.getContext().isContextLost()){
     await frame()
     try{
      R.setRenderTarget(patch)
      R.render(H.scene,H.camera)
     }finally{R.setRenderTarget(current)}
     await frame()
     if(!H.photo.active)await inletShaders(R,H.scene,H.camera)
   }
 }finally{
   patch.dispose()
   study.close();H.scene.environment=mat
 }
 if(__STUDIO__)window.opticsCost=+(performance.now()-start).toFixed(2)
 return study
}
