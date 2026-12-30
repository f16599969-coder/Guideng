import * as T from 'three'
import {mesh,group,bezel,lathe,box,ball,polar} from './workshop.js'
import {TAU} from './mechanism.js'

// The inspection windows face radially outward. Working coordinates below
// match the carrier in winding.js, with Y running out toward the crystal.
export function bridges(base,M){
 for(const side of [-1,1]){
   const mount=group(base);mount.rotation.y=side*.519
   const panel=group(mount,0,.895,2.634);panel.rotation.x=Math.PI/2
   function finger(x,z,px,pz,r,t){
    const l=Math.hypot(px-x,pz-z),arm=group(panel,x,.212,z)
    arm.rotation.y=-Math.atan2(pz-z,px-x)
    const path=new T.Shape()
    path.moveTo(0,r)
    path.bezierCurveTo(.21*l,r*.95,.42*l,t*.39,l,t)
    path.lineTo(l,-t)
    path.bezierCurveTo(.69*l,-t*.379,.36*l,-r*.247,0,-r)
    path.closePath()
    const space=new T.ExtrudeGeometry(path,{depth:.011,bevelSize:.0016,bevelThickness:.002,bevelSegments:1,curveSegments:5})
    mesh(arm,space,M.old).rotation.x=-Math.PI/2
    bezel(arm,M.old,r*1.29,.076,-.025,0,0,.004,14)
    bezel(arm,M.dark,r*.88,.011,.012,0,0,.002,14)
    bezel(arm,M.steel,r*.724,.017,.016,0,0,.003,14)
    box(arm,M.black,r*1.138,.002,.005,0,.025,0,0).rotation.y=px*7
   }
   function journal(x,z,r){
    lathe(panel,M.pale,[[r*.597,-.008],[r,-.008],[r,.006],[r*.897,.011],[r*.71,.011],[r*.623,.007],[r*.597,-.008]],.219,22,x,z)
    lathe(panel,M.copper,[[r*.81,.011],[r*.77,.013],[r*.631,.013],[r*.565,.005]],.219,18,x,z)
   }
   finger(-.35,-.159,-.145,0,.034,.023)
   finger(-.368,.145,-.145,0,.031,.021)
   journal(-.145,0,.048)
   finger(.072,-.162,.148,0,.027,.016)
   finger(.32,.168,.148,0,.031,.018)
   journal(.148,0,.032)
   finger(.364,.102,.319,-.094,.02,.011)
   journal(.319,-.094,.026)
 }
}

// The ivory motifs stay on the original canvases. Thin inlaid collars are
// solid relief and receive the same key and window reflections as the case.
export function collars(dial,M,lo,hi){
 const mid=(lo+hi)/2,r=.362*(hi-lo)
 for(let i=0;i<8;i++){
    const [x,z]=polar(mid,i*TAU/8)
    const w=Math.min(.005,(hi-lo)*.01)
    lathe(dial,M.brass,[[r+w,0],[r,.0048],[r-w,0]],.038,36,x,z)
 }
}
// A pressed bead seated on a flat plate. Only the raised half of
// the section can be seen. Its underside is already part of the plate.
export function fillet(g,m,r,t,h,n=88){
 return lathe(g,m,[[r+t,h-.12*t],[r+.699*t,h+.717*t],[r,h+t],[r-.699*t,h+.717*t],[r-t,h-.12*t]],0,n)
}
export function ruby(face,M){
 const z=-2.466
 lathe(face,M.dark,[[.067,.279],[.089,.296],[.089,.306],[.083,.309],[.028,.312]],0,24,0,z)
 lathe(face,M.pale,[[.081,.296],[.091,.294],[.092,.308],[.078,.319],[.056,.315]],0,24,0,z)
 lathe(face,M.red,[[.07,.294],[.072,.318],[.054,.351],[.039,.36],[.001,.36]],0,12,0,z)
 for(let i=0;i<4;i++){
   const [x,y]=polar(.066,i*TAU/4+.73)
   ball(face,M.brass,.012,x,.332,z+y,8)
 }
}
