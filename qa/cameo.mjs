// Camera motion and acquisition clearance. Compare the former late dive
// with the new early approach under a 0–15 second interruption at gate 3.
import * as T from 'three'
import {tracking,whaleCamera} from '../src/rescue.js'
import {channelAt} from '../src/channel.js'
import {ease} from '../src/mechanism.js'
import assert from 'node:assert/strict'
const v=new T.Vector3(),C=new T.PerspectiveCamera()
const old=(view,a,t,r)=>{
 const step=(v,a,b)=>ease((v-a)/(b-a))
 const k=step(a,4.49,10.16)*(1-step(a,11.39,16.46))*step(t,21.41,24.14)
 const narrow=1-step(r,.83,1.63)
 const blend=(p,q)=>p.map((x,i)=>x*(1-k)+q[i]*k)
 return {...view,from:blend(view.from,[-7.173,4.093+narrow*2.26,29.76+narrow*8.312]),to:blend(view.to,[-4.398,5.61,-9.54]),fov:view.fov+k*(1.957+narrow*6.37)}
}
function run(n,cam){
 let buffer=1,facing=0,gate=0,travel=0,ferry=0,off=0,at
 const dt=1/60
 for(const r of [320/568,390/844,1.25,16/9,844/390,32/9])
 for(const halt of [0,3,7,11,15]){
   let prior
   for(let i=0;i<24/dt;i++){
     const a=i*dt,p=16.72+.851*(a-Math.min(halt,Math.max(0,a-7.52)))
     const boat=channelAt(p,1,-1)
     const shot=cam(tracking(p,boat,r,false,27+a),a,p,r)
     C.aspect=r;C.position.set(...shot.from);C.lookAt(...shot.to);C.rotateZ(shot.roll)
     C.fov=shot.fov;C.updateProjectionMatrix();C.updateMatrixWorld()
     const project=(x,y,z)=>v.set(x,y,z).project(C).clone()
     const B=project(boat.x,4.91,boat.z)
     const G=project(2,2.79,1.27)
     const target=p>=22.1&&p<24.2?G:B
     const clearance=Math.min(...[1-Math.abs(target.x),1-Math.abs(target.y)])*.5
     buffer=Math.min(buffer,clearance);if(clearance<.023)off++
     if(prior){
        travel=Math.max(travel,C.position.distanceTo(prior.o)/dt)
        facing=Math.max(facing,C.quaternion.angleTo(prior.q)/dt*180/Math.PI)
        const speed=pt=>Math.hypot(pt.x,pt.y)/dt*.5
        const speedB=speed(prior.B.sub(B))
        if(speedB>ferry){ferry=speedB;at=[a,p,r,halt]}
        if(target===G)gate=Math.max(gate,speed(prior.G.sub(G)))
     }
     prior={B,G,o:C.position.clone(),q:C.quaternion.clone()}
   }
 }
 console.log(n,{buffer,travel,facing,ferry,gate,off,at})
 return {gate,ferry,off}
}
const before=run('short',old)
const after=run('long',whaleCamera)
assert.equal(after.off,0)
assert.ok(after.gate<before.gate)
