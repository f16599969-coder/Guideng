import * as T from 'three'
// True off-centre reflection with an oblique near plane. Preserve final view
// offsets so the projected sample still matches an asymmetric mobile camera.
export function mirrorPass(renderer,plane){
 const mat=new T.Matrix4(),refl=new T.PerspectiveCamera(),target=new T.WebGLRenderTarget(4,4,{type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,depthBuffer:true})
 const V=T.Vector3,dir=new V(),up=new V(),normal=new V(0,1,0),pos=new V(),p=new T.Plane(),k=new T.Vector4(),q=new T.Vector4()
 function reflect(scene,camera,h=0,cap=1280,margin=.006){
   if(camera.position.y<h+.025)return
   const canvas=renderer.domElement,dpr=Math.min(1,cap/Math.max(canvas.width,canvas.height))
   target.setSize(Math.max(1,Math.round(canvas.width*dpr)),Math.max(1,Math.round(canvas.height*dpr)))
   pos.copy(camera.position);pos.y=2*h-pos.y
   dir.set(0,0,-1).applyQuaternion(camera.quaternion);dir.y*=-1
   up.set(0,1,0).applyQuaternion(camera.quaternion);up.y*=-1
   refl.position.copy(pos);refl.up.copy(up);refl.lookAt(pos.add(dir));refl.updateMatrixWorld()
   refl.projectionMatrix.copy(camera.projectionMatrix)
   mat.multiplyMatrices(refl.projectionMatrix,refl.matrixWorldInverse)
   p.set(normal,-h+margin).applyMatrix4(refl.matrixWorldInverse)
   k.set(p.normal.x,p.normal.y,p.normal.z,p.constant)
   const m=refl.projectionMatrix.elements
   q.set((Math.sign(k.x)+m[8])/m[0],(Math.sign(k.y)+m[9])/m[5],-1,(1+m[10])/m[14])
   k.multiplyScalar(2/k.dot(q))
   m[2]=k.x;m[6]=k.y;m[10]=k.z+1-.0003;m[14]=k.w
   refl.projectionMatrixInverse.copy(refl.projectionMatrix).invert()
   const shadows=renderer.shadowMap.autoUpdate,prev=renderer.getRenderTarget(),visible=plane.visible
   try{
    plane.visible=false;renderer.shadowMap.autoUpdate=false
    renderer.setRenderTarget(target);renderer.render(scene,refl)
   }finally{plane.visible=visible;renderer.setRenderTarget(prev);renderer.shadowMap.autoUpdate=shadows}
 }
 return {texture:target.texture,mat,refl,target,reflect,dispose(){target.dispose()}}
}