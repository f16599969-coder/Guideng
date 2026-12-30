import * as T from 'three'
import {buildClock} from './instrument.js'
import {buildRelay} from './relay.js'
import {port} from './port.js'
import {foundry,tighten} from './batch.js'

const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
// A material can have several programs (instancing, fog, colour space).
// Three r187 compileAsync tracks only its currentProgram. Poll every linked
// variant via KHR before the first uniform lookup, keeping diagnostics enabled.
// Without the extension, the driver can still block on a single program.
async function settle(renderer,programs){
 const gl=renderer.getContext()
 const parallel=renderer.extensions.has('KHR_parallel_shader_compile')
 if(parallel){
  const waiting=new Set(programs)
  while(waiting.size){
   for(const program of waiting)if(!program.program||program.isReady())waiting.delete(program)
   if(gl.isContextLost())return
   if(waiting.size)await frame()
  }
 }else await frame()
 let start=performance.now()
 for(const program of programs){
  if(gl.isContextLost())return
  if(!program.program)continue
  program.getUniforms()
  if(performance.now()-start>3.1){await frame();start=performance.now()}
 }
}

async function textures(R,scene){
 const needed=new Set()
 const add=t=>{if(t?.isTexture&&!t.isRenderTargetTexture&&!R.properties.get(t).__webglTexture)needed.add(t)}
 const collect=m=>{
  if(!m)return
  for(const v of Object.values(m))add(v)
  if(m.uniforms)for(const u of Object.values(m.uniforms))add(u.value)
 }
 scene.traverseVisible(o=>{if(Array.isArray(o.material))o.material.forEach(collect);else if(o.material)collect(o.material)})
 add(scene.environment)
 await frame()
 let start=performance.now()
 for(const t of needed){
  if(R.getContext().isContextLost())return
  R.initTexture(t)
  if(performance.now()-start>2.8){await frame();start=performance.now()}
 }
}

// Even direct-to-canvas quality modes have a linear reflection pass. Enqueue
// the linear and display groups separately to avoid saturating ANGLE's queue.
// No target may remain bound across an await, including during a resize.
export async function commission(renderer,scene,camera,plate,photo){
 const saved=renderer.getRenderTarget()
 const probe=photo.active?null:new T.WebGLRenderTarget(4,4,{depthBuffer:false})
 const output=[]
 try{
  renderer.setRenderTarget(probe||photo.beauty)
  renderer.compile(scene,camera)
  renderer.setRenderTarget(null)
  output.push(plate.compile(),photo.precompile())
 }finally{
  renderer.setRenderTarget(saved)
  probe?.dispose()
 }
 await Promise.all([...output,textures(renderer,scene),settle(renderer,renderer.info.programs.slice())])
 if(!photo.active&&!renderer.getContext().isContextLost()){
  const old=renderer.info.programs.length
  const before=renderer.getRenderTarget()
  try{
   renderer.setRenderTarget(null)
   renderer.compile(scene,camera)
  }finally{renderer.setRenderTarget(before)}
  await settle(renderer,renderer.info.programs.slice(old))
 }
}

export async function assemble(scene,work,recipe,hit,renderer){
 const rig=new T.Group()
 scene.add(rig)
 const clock=buildClock(rig,work,hit)
 await frame()
 const relay=buildRelay(rig,work,recipe,hit)
 await frame()
 const sea=port(rig,work,recipe,hit,renderer)
 await frame()
 foundry(rig,work)
 await frame()
 tighten(rig)
 return {rig,clock,relay,sea}
}

// Stage the actual renderable subtrees without reparenting anything. The target
// scene still provides the real light list, fog and environment on every batch.
export async function inletShaders(renderer,scene,camera){
 const target=renderer.getRenderTarget()
 const batch=new T.Group(),queue=[]
 batch.visible=false // compile materials, never collect the same lights twice
 function gather(o){
  if(o.isMesh||o.isPoints||o.isLine||o.isSprite){queue.push(o);return}
  for(const child of o.children)gather(child)
 }
 gather(scene)
 const programs=new Set()
 for(let offset=0;offset<queue.length;offset+=24){
  if(renderer.getContext().isContextLost())return
  const before=renderer.getRenderTarget()
  try{
   if(before!==target)renderer.setRenderTarget(target)
   batch.children=queue.slice(offset,offset+24)
   const used=renderer.compile(batch,camera,scene)
   for(const m of used){
    const variants=renderer.properties.get(m).programs
    if(variants)for(const p of variants.values())programs.add(p)
   }
  }finally{
   if(before!==target)renderer.setRenderTarget(before)
  }
  if(offset+24<queue.length)await frame()
 }
 await settle(renderer,programs)
}
