import * as T from 'three'
import {clamp} from './mechanism.js'
const side=256
export function ripple(renderer){
 const available=renderer.extensions.has('EXT_color_buffer_float')
 const targets=[0,1].map(()=>new T.WebGLRenderTarget(side,side,{
  type:available?T.HalfFloatType:T.UnsignedByteType,format:T.RGBAFormat,
  depthBuffer:false,generateMipmaps:false,magFilter:T.LinearFilter,minFilter:T.LinearFilter}))
 const u={src:{value:null},delta:{value:1/side},hull:{value:new T.Vector4()},bow:{value:new T.Vector2()},touch:{value:new T.Vector4()},clock:{value:0},clearAll:{value:true}}
 const step=new T.ShaderMaterial({depthWrite:false,depthTest:false,uniforms:u,
  defines:{PACKED:available?0:1},
  vertexShader:`varying vec2 U;void main(){U=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`
   varying vec2 U;
   uniform sampler2D src;
   uniform vec4 hull,touch;
   uniform vec2 bow;
   uniform float delta,clock;
   uniform bool clearAll;
   vec4 readAt(vec2 p){
    vec4 s=texture2D(src,p);
    #if PACKED == 1
      s.rg=(s.rg-128./255.)*.053;
    #endif
    return s;
   }
   float G(vec2 q){return exp(-dot(q,q));}
   float hash(vec2 p){vec3 s=fract(vec3(p.xyx)*.1031);s+=dot(s,s.yzx+31.93);return fract((s.x+s.y)*s.z);}
   void main(){
    vec2 x=vec2(delta,0.),pos=(U-.5)*4.72;
    float radius=length(pos);
    vec4 center=readAt(U);
    vec4 left=readAt(U-x),right=readAt(U+x),up=readAt(U+x.yx),down=readAt(U-x.yx);
    vec4 avg=(left+right+up+down)*.25;
    float lap=avg.r-center.r;
    // Second-order leapfrog. c = .48 grid cells per fixed tick. The land
    // boundary is damped to prevent undying interference from a static wall.
    float bound=(1.-smoothstep(2.182,2.305,radius))*smoothstep(.31,.48,radius);
    float h=center.r+(center.r-center.g)*.982+lap*.925;
    float foam=mix(center.b,avg.b,.143)*.981;
    float turbulence=mix(center.a,avg.a,.187)*.986;
    vec2 q=pos-hull.xy;
    vec2 ship=vec2(dot(q,vec2(-bow.y,bow.x)),dot(q,bow));
    float a=clamp(hull.z*.79,0.,1.35);
    float stem=G((ship-vec2(0.,.239))/vec2(.052,.068));
    float stern=G((ship+vec2(0.,.285))/vec2(.069,.072));
    float shoulder=G((vec2(abs(ship.x),ship.y)-vec2(.1,.083))/vec2(.025,.137));
    float wake=G((vec2(abs(ship.x),ship.y)-vec2(.129,-.193))/vec2(.036,.147));
    float sand=hash(floor(U*256.)+floor(clock*60.));
    h+=a*(.00148*stem-.00096*stern+.00043*shoulder);
    foam+=a*(stern*.52+stem*.277+shoulder*.22+wake*.108)*(.42+sand);
    turbulence+=a*(stem*.3+stern+.38*wake);
    // One impulse per touch. Symmetric ring with a hollow core.
    float d=distance(pos,touch.xy);
    h+=touch.z*(.009*exp(-d*d*373.)-.012*exp(-d*d*1683.));
    foam+=touch.z*.41*exp(-d*d*313.);
    turbulence+=touch.z*.22*exp(-d*d*114.);
    vec4 state=clearAll?vec4(0.):vec4(clamp(h,-.032,.032)*bound,center.r,clamp(foam,0.,1.),clamp(turbulence,0.,1.));
    #if PACKED == 1
     state.rg=128./255.+state.rg/.053;
    #endif
    gl_FragColor=state;
   }`})
 const plane=new T.Mesh(new T.PlaneGeometry(2,2),step),stage=new T.Scene(),cam=new T.Camera()
 plane.frustumCulled=false;stage.add(plane)
 let carry=0,write=0,fresh=true,at=0
 function solve(dt,x,z,yaw,v){
  carry+=dt
  if(!fresh&&carry<1/60)return targets[1-write].texture
  const was=renderer.getRenderTarget()
  let iter=0
  u.hull.value.set(x,z,v,0);u.bow.value.set(-Math.sin(yaw),-Math.cos(yaw))
  while((fresh||carry>=1/60)&&iter++<6){
   u.clearAll.value=fresh;u.clock.value=at;u.src.value=targets[1-write].texture
   renderer.setRenderTarget(targets[write]);renderer.render(stage,cam)
   if(!fresh){carry-=1/60;at+=1/60;u.touch.value.z=0}
   fresh=false;write=1-write
  }
  renderer.setRenderTarget(was)
  return targets[1-write].texture
 }
 return {solve,packed:!available,poke(x,z,strength){u.touch.value.set(x,z,strength,0)},reset(){fresh=true;carry=0;at=0},dispose(){targets.forEach(t=>t.dispose());step.dispose();plane.geometry.dispose()}}
}
