import * as T from 'three'
import {mesh,group,v} from './workshop.js'
import {swellShader} from './swell.js'
import {horizon} from './overcast.js'
import {mirrorPass} from './mirror.js'
import {TAU,clamp} from './mechanism.js'
// Three-channel wave spectrum in a periodic domain. The vertex solution
// carries the long waves and horizontal compression through to the foam.
const VS=`
uniform float tempo,weather;
varying vec3 P;
varying vec2 derivative,undisplaced;
varying float compression;
void sea(vec2 dir,vec4 wave,float chop,vec2 x,float q,inout vec3 d,inout vec2 slope,inout float fold){
 float phase=wave.x*dot(dir,x)-tempo*wave.y+wave.w;
 float h=wave.z*q;
 float c=cos(phase)*h;
 float s=sin(phase)*h;
 d.xz+=chop*c*dir;
 d.y+=s;
 slope+=wave.x*c*dir;
 fold+=wave.x*s*chop;
}
void main(){
 vec3 disp=vec3(0.);vec2 gradient=vec2(0.);
 vec2 x=position.xz;float fold=0.;
 float q=weather*(1.-smoothstep(177.,441.,length(cameraPosition.xz-x)));
 ${swellShader}
 derivative=gradient;
 compression=fold;undisplaced=x;
 P=position+disp;
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`
const FS=horizon+`
uniform sampler2D mirror;
uniform mat4 projectWater;
uniform vec2 helm;
uniform vec4 curved,vessel,lamps[3],ripples[4],cetacean;
uniform float luciferin;
uniform vec3 beamDirection,lensAt;
uniform vec3 cliffs;
uniform float power;
varying vec3 P;
varying vec2 derivative,undisplaced;
varying float compression;
float sat(float t){return clamp(t,0.,1.);}
float sq(float t){return t*t;}
float gaussian(vec2 v){return exp(-dot(v,v));}
float GGX(vec3 V,vec3 N,vec3 L,float a){
 vec3 H=normalize(V+L);
 float nv=max(.026,dot(N,V));
 float nl=max(.001,dot(N,L));
 float d=clamp(dot(N,H),0.,1.);
 float dotLH=clamp(dot(L,H),0.,1.);
 float d2=a*a/(3.14159265*sq(d*d*(a*a-1.)+1.));
 float G=nl/(nl*(1.-a*.51)+a*.51);
 float F=.0205+.9795*pow(1.-dotLH,5.);
 return d2*G*F/(4.*nv);
}
vec3 lamp(vec3 V,vec3 N,vec3 p,vec3 radiance,float rough){
  vec3 ray=p-P;
  float d=length(ray);
  vec3 l=ray/max(d,.001);
  float n=GGX(V,N,l,rough);
  return radiance*min(6.,n+.015*sat(dot(N,l)))/(1.+d*d*.17);
}
vec3 detail(vec2 p){
 return texture2D(spray,p).rgb-.5;
}
float ridge(float x,float c,float width){
 float a=(x-c)/width;return exp(-a*a);
}
void main(){
 vec3 X=cameraPosition-P;
 float range=length(X);
 vec3 V=X/range;
 float dist=smoothstep(4.,75.,range);
 vec2 p=undisplaced;
 vec2 drift=vec2(.06,-.077)*tempo;
 const mat2 A=mat2(.35,.93675,-.93675,.35);
 const mat2 B=mat2(-.781,.624,-.624,-.781);
 vec3 a=detail((p+drift*5.2)*.0236);
 vec3 b=detail(A*(p+drift*3.1)*.0511);
 vec3 c=detail(B*(p+drift*.79)*.148);
 vec3 e=detail(p*.384+vec2(-.056,.105)*tempo);
 vec2 capillary=a.xy*.451+A*b.rg*.32+B*c.rg*.187+e.rg*.123;
 float noise=.5+a.b*.47+b.b*.41+c.b*.54+e.r*.31;
 float amp=1./max(.51,1.-compression);
 vec2 g=derivative*amp+capillary*weather;
 float flicker=0.;
 if(luciferin>.0){
    for(int i=0;i<4;i++){
     vec4 point=ripples[i];
     float age=tempo-point.z;
     if(point.w<=0.||age<0.||age>4.17)continue;
     vec2 u=P.xz-point.xy;
     float r=length(u);
     float d=r-age*2.047;
     float wake=exp(-d*d*1.27-age*.826)*point.w;
     g+=u/max(r,.001)*sin(d*9.)*wake*.257;
     flicker+=wake*(.721+.362*cos(d*11.3));
    }
 }
 vec3 N=normalize(vec3(-g.x,1.,-g.y));
 float nv=clamp(dot(N,V),.01,1.);
 vec3 reflected=reflect(-V,N);reflected.y=max(.004,reflected.y);
 float fresnel=.0204+.9796*pow(1.-nv,5.);
 vec4 mp=projectWater*vec4(P,1.);
 vec2 coord=mp.xy/mp.w*.5+.5;
 vec2 ofs=(viewMatrix*vec4(N.x,0.,N.z,0.)).xy*vec2(.119,.282);
 ofs.y+=g.y*.34;
 vec2 mi=coord+.47*ofs;
 float weight=smoothstep(.0,.08,min(min(mi.x,1.-mi.x),min(mi.y,1.-mi.y)));
 float spread=.006+.017*weather+min(.029,.098*length(g))+.008*(1.-nv);
 vec3 fullSky=horizonCone(reflected,spread);
 vec3 bounce=texture2D(mirror,clamp(mi,.001,.999)).rgb;
 vec3 spec=mix(fullSky,bounce,.73*weight);
 // Longer blue-green path through the backlit parts of the swell.
 float crest=smoothstep(.05,1.23,P.y+.23*a.z);
 float forward=pow(sat(dot(-V,moon)),6.);
 float body=.51+sat(.68*crest+.84*forward*crest+.39*noise);
 float tilt=sat(.45+.44*dot(N,moon));
 vec3 water=vec3(.0032,.0192,.027)*body*tilt;
 water+=crest*vec3(.0011,.023,.024)*pow(sat(1.-nv),3.)*(.38+forward*1.6);
 water+=strike*vec3(.012,.022,.05)*tilt;
 vec3 color=mix(water,spec,sat(.09+fresnel*.83));
 color+=vec3(.871,.976,1.076)*min(1.62,.31*GGX(V,N,normalize(moon),.087))*.387*(1.-sunrise)*(1.-north*.934);
 if(north>.01){
   color+=spec*vec3(.057,.156,.129)*(1.-tilt*.62);
   color+=vec3(.0,.015,.013)*crest;
 }
 if(sunrise>.001){
   vec3 light=normalize(firstSun+vec3(0.,(sunrise-1.)*.031,0.));
   float glint=min(6.41,.313*GGX(V,N,light,.064));
   float soft=pow(sat(dot(reflected,light)),46.);
   color+=vec3(1.,.513,.178)*sunrise*sunrise*(glint+soft*.213);
   color+=body*vec3(.008,.014,.017)*sunrise;
 }
 if(strike>.017){
   vec3 flash=normalize(vec3(storm.x,storm.y*.62,storm.z));
   color+=vec3(.682,.854,1.27)*strike*min(1.78,.37*GGX(V,N,flash,.113))*.416;
 }
 // Reflection and cone footprint of the real projector.
 vec3 D=normalize(P-lensAt);
 float shaft=smoothstep(.982,.9994,dot(D,beamDirection))*power;
 vec3 amber=vec3(1.,.521,.174);
 color+=lamp(V,N,lensAt,amber*(134.+416.*shaft)*power,.131);
 color+=amber*(.082*shaft*tilt+.04*shaft*noise);
 float foam=smoothstep(.21,.529,compression+.16*(noise-.35)+a.b*.13);
 float shallow=1.-smoothstep(6.,16.2,length((P.xz-cliffs.xy)*vec2(.88,1.)));
 float wall=1.-smoothstep(1.8,8.4,abs(P.y*.148+P.z-cliffs.y+2.1));
 shallow=max(shallow,wall*(1.-smoothstep(-30.,-12.,P.x)));
 float disturbed=shallow*(.58+.28*sin(P.z*.432+tempo*1.07)+noise*.43);
 foam+=disturbed;
 // Ship-local Kelvin wake and propeller wash. Its bearings are independent
 // of the viewer. The turbulent patch travels seaward behind the transom.
 vec2 bow=vec2(-sin(vessel.z),-cos(vessel.z));
 vec2 toHull=P.xz-vessel.xy;
 float offset=dot(toHull,vec2(-bow.y,bow.x));
 float lateral=abs(offset);
 float along=dot(toHull,bow);
 float wake=sat(vessel.w*.247);
 float L=max(0.,7.87-along);
 // Reconstruct a cubic centreline through the recent propeller positions.
 // The contact occlusion and window lights keep the actual hull tangent.
 float u0=sat((-along-8.46)/7.);
 float u1=sat((-along-15.46)/7.);
 float u2=sat((-along-22.46)/7.);
 vec3 delta=curved.xyz-vec3(0.,curved.xy);
 float bend=dot(vec3(u0,u1,u2),delta);
 bend+=.5*u0*(1.-u0)*(-delta.x+u0*(2.*delta.x-delta.y));
 bend+=.5*u1*(1.-u1)*mix(delta.x-delta.y,delta.y-delta.z,u1);
 bend+=.5*u2*(1.-u2)*mix(delta.y-delta.z,delta.z,u2);
 float displaced=abs(offset-bend);
 float tailGain=mix(wake,sat(curved.w),smoothstep(7.,15.,-along));
 float contours=smoothstep(-30.,6.,along)*(1.-smoothstep(5.,10.46,along));
 float side=2.04+1.424*(1.-exp(-L*.32))+.085*L;
 float boundary=ridge(displaced,side+b.b*.6,.74+.013*L)*contours;
 float vline=(ridge(displaced,1.+L*.326+a.b,.69)+.43*ridge(displaced,1.+L*.34-1.79,.72))*contours;
 float foamTail=ridge(displaced,a.b*2.,1.87+L*.076)*smoothstep(7.,13.,L)*(1.-smoothstep(12.,44.,L));
 float front=gaussian(vec2(lateral*.39,(along-8.48)*.467));
 foam+=tailGain*(.82*boundary+.54*vline+.7*foamTail+front*.621);
 // All the little windows merge to a linear source in the distance.
 float beam=.03+2.78*(1.-exp(-max(0.,11.46-abs(along))*.237));
 float gap=length(max(vec2(0.),vec2(lateral-beam,abs(along)-11.46)));
 float proximity=exp(-max(.0,lateral-beam)*.761)*smoothstep(.0,3.55,10.134-abs(along));
 float shade=exp(-gap*2.691);
 color*=1.-.434*proximity;
 color+=amber*(proximity*(.056+noise*.181));
 color+=lamp(V,N,vec3(vessel.x,3.,vessel.y),amber*17.,.218);
 color*=1.-.861*shade;
 for(int i=0;i<3;i++){
  vec4 beacon=lamps[i];
  color+=lamp(V,N,vec3(beacon.x,beacon.z,beacon.y),mix(vec3(1.,.084,.019),vec3(.176,1.,.621),max(0.,beacon.w))*11.31*abs(beacon.w),.146);
  vec2 anchor=i==0?vec2(-5.,-51.):i==1?vec2(22.,-28.):vec2(2.,1.27);
  float d=length(P.xz-anchor);
  foam+=ridge(d,1.49+b.b*.51,.397)*(.433+.266*crest);
 }
 // Two oblique boils expand behind the transom. Distinguish screw
 // thrust from the long, vanishing trail after the ship brakes.
 if(helm.x>.002){
   float aft=-along-10.83;
   vec2 q=vec2(offset-.237*aft*helm.y,aft);
   float outflow=max(0.,aft);
   float swirl=abs(q.x+.355*a.b+.346*b.b)-.83-.176*outflow;
   float jet=exp(-swirl*swirl/(.615+.214*outflow))*smoothstep(-.31,1.5,aft)*(1.-smoothstep(3.,8.427,aft));
   float boils=.762+.443*sin(-tempo*5.37+aft*2.96+b.b*4.14+q.x*helm.y);
   float thrust=jet*helm.x*boils;
   foam+=thrust;
   flicker+=thrust*.783;
 }
 float thick=foam*(.57+.72*noise+a.b*.57+e.b*.37);
 float foamAlpha=smoothstep(.097,.846,thick);
 vec3 froth=(vec3(.198,.334,.404)+vec3(.33,.31,.238)*shaft+vec3(.33,.54,.773)*strike)*(.54+.39*tilt);
 color=mix(color,froth*(.57+.48*noise)*(1.-shade*.502),foamAlpha);
 if(luciferin>.0){
   // Mechanically excited plankton: short luminous streaks congregate
   // along breaking crests, prop wash, recent droplets and the flukes.
   vec2 path=P.xz-cetacean.xy;
   vec2 axis=vec2(sin(cetacean.z),cos(cetacean.z));
   vec2 trail=vec2(dot(path,vec2(axis.y,-axis.x)),dot(path,axis));
   float bloom=cetacean.w*exp(-.27*trail.x*trail.x-.024*trail.y*trail.y);
   float agitation=foam*.658+flicker*1.23+bloom*.956;
   agitation+=tailGain*(.604*boundary+.461*vline+.63*foamTail+.58*front);
   float shoaling=texture2D(spray,p*.019+drift*.014).b;
   vec3 grit=texture2D(spray,vec2(p.x+.92*e.b,p.y+.54*b.r)*.586+tempo*.018).rgb;
   float clusters=smoothstep(.11,.854,agitation*(.241+1.14*shoaling+.48*grit.x));
   // Variable coverage, with clusters of cells drifting differently to
   // the short waves. Roll off contrast as the cells fall below a pixel.
   float dust=smoothstep(.584,.852,grit.z+e.b*.417+noise*.162);
   float broken=smoothstep(.322,.745,.27*shoaling+.47*noise+.19*grit.x+.079+e.b*.435);
   float pulses=1.-smoothstep(23.,72.,range);
   float cells=smoothstep(.279,.681,.5+a.z*.761+b.z*.687+e.y*.57);
   float textureGain=mix(.861,(.15+1.41*broken)*(.3+.994*cells),pulses);
   float spark=clusters*(.026+.813*dust+.12*grit.y)*textureGain+.087*agitation*shoaling;
   float disc=smoothstep(.635,.914,grit.y+e.x*.482+.142*b.b);
   float contact=sat((foamTail+boundary+.73*vline+front*.76)*flicker*1.87)*tailGain;
   float pinholes=(.28+.72*pulses)*clusters*disc*mix(.064,1.86,broken)*cells;
   float plankton=luciferin*(1.-.91*shade);
   float whiteout=sat(agitation*1.37+flicker);
   color*=1.-vec3(.702,.421,.217)*whiteout*plankton;
   color+=vec3(.001,.467,1.861)*plankton*spark*(.83+1.27*sat(nv));
   color+=vec3(.0,.412,.968)*plankton*flicker*(.241+smoothstep(.49,.797,grit.r));
   color+=vec3(.194,1.36,1.874)*plankton*(pinholes*.751+contact*(.21+.53*disc+.46*broken));
 }
 // Integrate small unresolved capillary waves into the distant horizon.
 color=aerial(color,range);
 if(range>155.)color=mix(color,horizonPlate(-V),smoothstep(155.,393.,range));
 gl_FragColor=vec4(max(color,vec3(0.)),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
function grid(n,m){
 // Radially increasing cell sizes. Keep all wave phases in world space.
 const geo=new T.PlaneGeometry(2,2,n,m)
 geo.rotateX(-Math.PI/2)
 const p=geo.attributes.position
 for(let i=0;i<p.count;i++){
   const a=p.getX(i),b=p.getZ(i),depth=(1-b)*.5
   const x=a*63+a**5*176+a**27*475
   const z=84-depth*133-Math.pow(depth,6)*371-Math.pow(depth,30)*391
   p.setXYZ(i,x,0,z)
 }
 geo.computeBoundingSphere()
 return geo
}
export function openWater(scene,renderer,U,lite){
 const body=new T.Mesh(grid(lite?174:306,lite?142:254))
 body.castShadow=false;body.receiveShadow=false;body.frustumCulled=false
 const pass=mirrorPass(renderer,body)
 const uniforms={...U,mirror:{value:pass.texture},projectWater:{value:pass.mat}}
 body.material=new T.ShaderMaterial({uniforms,vertexShader:VS,fragmentShader:FS,side:T.DoubleSide})
 scene.add(body)
 function reflect(camera,quality){
   pass.reflect(scene,camera,0,lite||quality==='lite'?544:1296,.263)
 }
 return {body,pass,reflect}
}
