// Teeth are cut on the actual pitch circles. Angles are clockwise from
// -Z, opposite to a positive Three.js rotation around the Y axis.
import * as T from 'three'
const tau=Math.PI*2
const involute=x=>Math.tan(x)-x
export function cutter(radius,n){
 const step=tau/n,module=2*radius/n
 const pressure=21.5*Math.PI/180,base=radius*Math.cos(pressure)
 // Stub teeth leave clearance for the smallest ten-leaf pinion.
 const root=radius-1.111*module,tip=radius+.773*module
 const start=Math.max(root+.127*module,base)
 const offset=r=>step*.2464+involute(pressure)-involute(Math.acos(Math.min(1,base/r)))
 const flank=[[root,.359*step],[start,offset(start)],[radius,offset(radius)],[tip,offset(tip)]]
 return Array.from({length:n},(_,i)=>[
   ...flank.map(([r,a])=>[r,step*i-a]),
   ...flank.slice().reverse().map(([r,a])=>[r,step*i+a])
 ]).flat()
}
export function crown(radius,n,thickness){
 const path=cutter(radius,n),h=thickness*.5
 const vertices=[],indices=[],uv=[],normals=[]
 const bevel=Math.min(.0038,radius*.017),inner=radius*(n<14?.602:.683)
 const p=([r,a],y,dr=0)=>[(r-dr)*Math.sin(a),y,-(r-dr)*Math.cos(a)]
 const innerAt=([,a],y,dr=0)=>p([inner,a],y,-dr)
 function quad(a,b,c,d){
   const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2]
   const vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2]
   const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx
   const k=1/(Math.hypot(x,y,z)||1),i=vertices.length/3
   for(const v of [a,b,c,d]){
     vertices.push(...v)
     normals.push(x*k,y*k,z*k)
     uv.push(.43+(v[0]+v[1]*.22)*1.953,.412+(v[2]+v[1]*.83)*1.953)
   }
   indices.push(i,i+1,i+2,i,i+2,i+3)
 }
 for(let i=0;i<path.length;i++){
   const a=path[i],b=path[(i+1)%path.length]
   quad(p(a,-h),p(a,h-bevel),p(b,h-bevel),p(b,-h))
   quad(p(a,h-bevel),p(a,h,bevel),p(b,h,bevel),p(b,h-bevel))
   quad(p(a,h,bevel),innerAt(a,h),innerAt(b,h),p(b,h,bevel))
   quad(innerAt(a,h),innerAt(a,-h),innerAt(b,-h),innerAt(b,h))
   quad(innerAt(a,-h),p(a,-h),p(b,-h),innerAt(b,-h))
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(indices)
 return g
}
export function align(a,b,n,m){
 const dx=b.position.x-a.position.x,dz=b.position.z-a.position.z
 const bearing=Math.atan2(dx,-dz)
 // Where a tooth of the driver meets the line of centres, the driven
 // wheel must show a space. The sum of tooth phases stays at half pitch.
 return ((Math.PI-bearing*(n+m)-m*Math.PI)%tau)/m
}
