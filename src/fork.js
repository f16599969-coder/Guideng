import * as T from 'three'
import {prng,lerp,clamp} from './mechanism.js'
import {v} from './workshop.js'
// A flash is a single luminous return path. Dim branches die in the air.
// Camera-space strips have a finite subpixel response, even at 1.3 km.
// They lie beyond the 777 m scenery frustum, in front of the distant sky.
const vs=`
 attribute vec3 nextPosition;
 attribute vec3 data;
 varying vec3 discharge;
 uniform float pixels;
 void main(){
   vec4 a=projectionMatrix*viewMatrix*vec4(position,1.);
   vec4 b=projectionMatrix*viewMatrix*vec4(nextPosition,1.);
   vec2 dir=normalize((a.xy/a.w-b.xy/b.w)*vec2(projectionMatrix[1][1]/projectionMatrix[0][0],1.)+.00000001);
   vec2 ortho=vec2(-dir.y*projectionMatrix[0][0]/projectionMatrix[1][1],dir.x);
   float side=sign(data.x),tail=abs(data.x)>1.5?-1.:1.;
   a.xy+=ortho*a.w*(side*tail)*(.007+.0087*data.y+1.81/pixels);
   a.xy+=vec2(dir.x*projectionMatrix[0][0]/projectionMatrix[1][1],dir.y)*a.w*.00042;
   // Keep the physical end-points for parallax, including in the planar
   // reflection. Cap only their far-plane depth to the sky shell.
   a.z=min(a.z,a.w*.999997);
   gl_Position=a;discharge=vec3(side,data.yz);
 }`
const fs=`
 uniform float glow,peak;
 varying vec3 discharge;
 void main(){
   float u=abs(discharge.x),amp=discharge.y,alt=discharge.z;
   float cover=smoothstep(-.005,.041,alt)*(1.-smoothstep(.62,.994,alt));
   float core=exp(-u*u*(86.+106.*(1.-amp)));
   float scatter=exp(-u*6.71);
   float power=cover*glow*(mix(.11,1.,peak)*core*(4.12+.972*amp)+scatter*.41);
   gl_FragColor=vec4(vec3(.672,.849,1.)*power*amp,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`
const copy=(a,i,x)=>{a[i]=x.x;a[i+1]=x.y;a[i+2]=x.z}
// Silhouette elevation measured from the equirectangular cloud plate.
// A descending channel disappears behind that ridge, above the water.
function skyline(az){
 const stops=[[0,183],[69,174],[121,193],[193,177],[276,202],[315,208],[378,197],[411,199],[429,207],[465,204],[496,201],[539,212],[604,203],[653,192],[726,201]]
 const x=726*(1-Math.abs((.536+az*.453+2)%2-1))
 let i=1
 while(i+1<stops.length&&x>stops[i][0])i++
 const [x0,y0]=stops[i-1],[x1,y1]=stops[i]
 return clamp((.8176-lerp(y0,y1,(x-x0)/(x1-x0))/264)/1.264,.008,.153)
}
export function stormFlash(scene){
 const count=520,g=new T.BufferGeometry(),uniforms={pixels:{value:810},glow:{value:0},peak:{value:0}}
 const attribute=name=>{
  const a=new T.BufferAttribute(new Float32Array(count*4*3),3).setUsage(T.DynamicDrawUsage)
  g.setAttribute(name,a)
  return a.array
 }
 const a=attribute('position'),b=attribute('nextPosition'),data=attribute('data'),idx=[]
 for(let i=0;i<count;i++){const k=i*4;idx.push(k,k+1,k+2,k+1,k+2,k+3)}
 g.setIndex(idx);g.setDrawRange(0,0)
 const lamp=new T.Mesh(g,new T.ShaderMaterial({uniforms,vertexShader:vs,fragmentShader:fs,depthWrite:false,transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true}))
 lamp.renderOrder=-23;lamp.frustumCulled=false;lamp.visible=false;lamp.userData.dynamic=true;scene.add(lamp)
 let age=-1,foot=v(0,0,0),branchCount=0
 function reset(){age=-1;lamp.visible=false;g.setDrawRange(0,0)}
 function light(from,azimuth,meters,seed,cloud=false){
    const r=prng(seed)
    const across=v(Math.cos(azimuth),0,Math.sin(azimuth)),downwind=v(Math.sin(azimuth),0,-Math.cos(azimuth))
    const bias=(r()-.5)*.131
    const contact=from.y+meters*(skyline(azimuth+bias)-.0171),height=meters*(.238+r()*.129)
    const start=from.clone().addScaledVector(downwind,meters)
    start.y=contact+height
    const floor=start.clone().addScaledVector(across,meters*bias)
    floor.y=contact
    foot=floor
    branchCount=0;age=0
    function emit(p,q,power){
      if(branchCount>=count)return
      const n=branchCount++*12
      const h0=(p.y-contact)/height,h1=(q.y-contact)/height
      for(let i=0;i<4;i++){
       const k=n+i*3,tail=i>=2
       copy(a,k,tail?q:p);copy(b,k,tail?p:q)
       data[k]=(i%2?1:-1)*(tail?2:1);data[k+1]=power;data[k+2]=tail?h1:h0
      }
    }
    function fork(p,q,bdepth,intensity){
      const road=[p]
      const span=p.distanceTo(q)
      function fractal(a,b,passes,noise){
        if(!passes){road.push(b);return}
        const h=.38+r()*.24
        const mid=a.clone().lerp(b,h)
        mid.addScaledVector(across,(r()-.5)*noise)
        mid.addScaledVector(downwind,(r()-.5)*noise*.784)
        mid.y+=noise*(r()-.5)*.331
        fractal(a,mid,passes-1,noise*.532)
        fractal(mid,b,passes-1,noise*.532)
      }
      fractal(p,q,6-2*bdepth,span*(bdepth?.321:.298))
      for(let i=1;i<road.length;i++)emit(road[i-1],road[i],intensity*(bdepth?1.04-i/road.length:.9+.1*r()))
      if(bdepth>=2)return
      const attempts=bdepth?1+Math.floor(3*r()):5+Math.floor(r()*5)
      for(let k=0;k<attempts;k++){
        const j=Math.floor((.039+.76*r())*road.length)
        const h=span*(.073+r()*.329),side=r()>.52?-1:1
        const to=road[j].clone().addScaledVector(across,h*side*(.57+r()*.59))
        to.y=Math.max(contact+.007*span,to.y-h*(.44+r()*.794))
        to.addScaledVector(downwind,h*(r()-.5))
        fork(road[j],to,bdepth+1,intensity*(.241+.384*r()))
      }
    }
    if(!cloud)fork(start,floor,0,1)
    g.setDrawRange(0,branchCount*6)
    for(const a of Object.values(g.attributes)){a.needsUpdate=true}
    lamp.visible=!cloud
    return {distance:floor.distanceTo(from),direction:start.sub(from).normalize(),point:floor.clone(),segments:branchCount}
 }
 function tick(dt,strike,weather){
   if(age<0||!lamp.visible)return
   if(age>.562||strike<.0021){lamp.visible=false;return}
   uniforms.pixels.value=clamp(innerHeight,360,2160)
   uniforms.glow.value=strike*(.889+.241*weather)
   uniforms.peak.value=Math.max(Math.exp(-age*19.),.78*Math.exp(-Math.abs(age-.164)*49.))
   age+=dt
 }
 return {tick,light,reset,lamp,get foot(){return foot},get age(){return age},get count(){return branchCount}}
}