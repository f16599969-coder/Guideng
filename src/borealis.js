import * as T from 'three'
import {meteor} from './firefall.js'
import {prng,TAU} from './mechanism.js'

// Angular atlas for one sky. Rows encode apparent elevation, columns
// encode bearing. Several curtains project additively into one radiance
// field. A sheet leans towards the magnetic zenith as it rises.
// Kept separate from the water shader so both eyes of the planar reflection,
// skylight and the smaller waves see the same rays for the same direction.
const VS=`
uniform float clock,latitude;
attribute vec4 ribbon;
varying vec4 layer;
varying vec2 region;
void main(){
 float s=position.x,y=position.y,k=position.z;
 float bank=max(-latitude,0.);
 float shoal=max(latitude,0.);
 float speed=ribbon.z,t=clock*speed,z=t*.067;
 // The first arc is a coastal veil. Farther curtains drift the other
 // way. Phase shifts change the sky between watches, never the chart.
 float at=s;
 s+=bank*.046-shoal*.158;
 float one=s*5.72+k*2.54+z*.7;
 float two=s*12.93+k*3.58+sin(one)*.81-z;
 float wave=sin(one)*.79+sin(two)*.37;
 // A gently folded curtain with faster waves superposed on the lower
 // boundary. The folds compress and cross as the distance varies.
 // Compose three positive stretches instead of adding the slopes.
 // At a grazing fold the latter can invert adjacent triangles and
 // double-integrate a dashed caustic along a single texel column.
 float u=s+.092*sin(one+1.279);
 u+=.048*sin(u*12.93+3.58*k-z-1.26);
 u+=.006*sin(u*23.17+2.6*k+z);
 float h=ribbon.x+.064*wave+.0161*sin(two*1.45+z)+.00516*sin(two*2.507+k*.582+t*.274)+.015*cos(one*1.52+z*.74);
 float rolled=sin(s*22.22+t*.173+sin(one+z*.094)*2.74+2.41*k);
 float height=ribbon.y*(.9+.098*wave+.116*rolled);
 float dip=sin(s*10.341+t*.069+2.*k);
 float a=y*height;
 h+=a;
 u+=h*(.067-.158*u);
 float emission=.473+.401*sin(7.139*s+1.76*k-t*.098)+.152*sin(two+.473*t);
 emission*=.75+.25*sin(k+4.792*s-.078*t);
 layer=vec4(s,t,k,y);
 float part=smoothstep(-.09,.31,sin(at*7.392+1.318*k+.086*t+sin(two)*.27));
 float sweep=sin(at*3.681-.143*t+.774*k+.938*sin(one));
 float gap=smoothstep(-.96,-.108,sweep);
 float dim=mix(.11+.89*gap,.41+.59*part,bank)*(.739+.302*part);
 emission*=mix(.354+.73*dim,dim,shoal);
 emission*=1.+.27*bank+.284*shoal;
 // Thin at high altitude. Lift the leading eastward arc above the
 // foothills; the western arch remains broad.
 h+=shoal*(.049+.034*sin(one+.713)-y*.048)+.021*bank*sin(3.754*s+.07*t);
 u-=bank*.044-shoal*.151;
 region=vec2(.78+.127*rolled+.15*dip,ribbon.w*max(.026,emission));
 gl_Position=vec4(u/1.87,h*2./1.054-1.,0.,1.);
}`
const FS=`
varying vec4 layer;
varying vec2 region;
uniform float latitude;
float h(float p){return fract(sin(mod(p,383.13)*79.372)*1592.354);}
float n(float x){
 float u=floor(x),f=fract(x);
 return mix(h(u),h(u+1.),f*f*(3.-2.*f));
}
// A compressed fold may fit eight independent filaments across a
// texel. Integrate the two fine bands toward their mean only there.
float band(float q){
 return mix(n(q),.5,smoothstep(.717,1.973,fwidth(q)));
}
void main(){
 float s=layer.x,t=layer.y,row=layer.z,v=layer.w,shift=t*.098+row*1.153;
 float p=s+.0081*region.x+.00121*sin(v*1.7+t*.676);
 float drive=p*14.8+shift+row*8.;
 float curl=2.47*n(3.55*drive)+1.4*n(1.26*drive);
 float ripples=n(9.*drive+2.*curl+.74*t);
 float rays=band(p*413.+41.*row+t*2.43+curl*3.91);
 float hair=band(p*792.+t*.73+row*28.+curl*3.3);
 float striae=.34*ripples+.47*rays+.19*hair;
 float flow=.13+mix(striae,.417+.14*ripples,smoothstep(.19,.86,v))+.216*n(drive*4.26);
 float fall=max(.002,v+.022*(.55-ripples));
 float lift=smoothstep(.0,.061+.021*region.x,fall);
 float diffuse=exp(-fall*3.714)*smoothstep(.0,.033,fall);
 float flux=region.y*(.034+.966*region.x)*(.414+.774*n(drive));
 float ribs=lift*exp(-fall*(5.341-2.17*rays))*flow*flow;
 float cap=exp(-fall*18.77)*smoothstep(.0,.019,fall);
 float over=exp(-4.8*abs(fall-.421))*lift;
 vec3 emerald=vec3(.069,.99,.238);
 vec3 blue=vec3(.046,.679,.614);
 vec3 cyan=mix(emerald,blue,smoothstep(.06,.53,fall)+.147*(1.-region.x));
 // Low purple fringe on a green oxygen sheet; the much higher red
 // oxygen component diffuses over a broader band than the fine rays.
 float west=max(.0,-latitude);
 float east=max(.0,latitude);
 vec3 chord=mix(cyan,vec3(.084,.735,.782),east*.427);
 chord=mix(chord,vec3(.158,.96,.313),.232*west);
 vec3 light=chord*(ribs+.204*diffuse+.181*cap);
 float redZone=smoothstep(.18,.62,fall)*(1.-smoothstep(.694,1.,fall));
 vec3 red=vec3(.631,.058,.171)*(.123+.089*n(drive*3.09))*redZone;
 light+=vec3(.421,.073,.531)*over*(.173+.257*rays)*(.78+.62*east);
 light+=vec3(.618,.061,.491)*cap*(.241+.831*east)*(.64+.36*hair);
 light+=red*(.15+.457*west+1.96*east);
 light*=1.-.211*smoothstep(.19,.79,fall)*west;
 gl_FragColor=vec4(light*flux*(1.-smoothstep(.657,.998,fall)),1.);
}`
const SV=`
uniform float moment,scale;
attribute vec3 pigment;
varying vec3 L;
void main(){
 vec3 p=position;
 float alpha=.914+.079*sin(moment*(.63+p.z*.23)+p.x*532.)+.027*sin(moment*2.15);
 L=pigment*alpha;
 gl_PointSize=scale*max(1.55,p.z);
 gl_Position=vec4(p.x/1.87,p.y*2./1.054-1.,0.,1.);
}`
const SF=`
varying vec3 L;
void main(){
 vec2 p=gl_PointCoord-.5;
 gl_FragColor=vec4(L*exp(-18.*dot(p,p)),1.);
}`
const settings={blending:T.AdditiveBlending,transparent:true,side:T.DoubleSide,depthTest:false,depthWrite:false,toneMapped:false}
function bands(stage,U,lite){
 const segments=lite?672:1060,rows=lite?2:4
 const vertices=[],index=[],streams=[]
 for(const [k,r] of [
  [.137,.328,.741,1.019],
  [.107,.196,-.406,.462],
  [.227,.362,.893,.374],
  [.176,.216,.841,.481]
 ].entries()){
   const n=vertices.length/3
   for(let i=0;i<=segments;i++){
     const s=-1.987+3.974*i/segments
     const stride=rows+1
     for(let j=0;j<=rows;j++){
       const a=n+i*stride+j
       vertices.push(s,j/rows,k)
       streams.push(...r)
       if(i&&j)index.push(a-stride-1,a-stride,a-1,a-stride,a,a-1)
     }
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 g.setAttribute('ribbon',new T.Float32BufferAttribute(streams,4));g.setIndex(index)
 const m=new T.ShaderMaterial({...settings,uniforms:U,vertexShader:VS,fragmentShader:FS})
 m.forceSinglePass=true
 const item=new T.Mesh(g,m);item.frustumCulled=false;stage.add(item)
}
function stars(stage,U){
 const rng=prng(1037),pos=[],color=[]
 function add(x,y,size,tint,lum){
   pos.push(x,y,size)
   color.push(lum*(tint>.73?1:.656),lum*(.81+.19*tint),lum*(tint>.73?.612:1.23))
 }
 for(let i=0;i<6429;i++){
   const x=3.74*(rng()-.5)
   const y=Math.asin(rng()*.862)
   const bright=rng()**11
   add(x,y,1.58+bright*2.013,rng(),(.016+bright*.617)*(.57+.47*rng()))
 }
 // A few bright double stars and a patch of faint, blue cluster light.
 for(let i=0;i<29;i++){
   const r=.0483*rng()**1.3,a=TAU*rng()
   add(-.2175+Math.cos(a)*r,.186+Math.sin(a)*r*.62,1.83+rng(),.34,.096+rng()*.271)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('pigment',new T.Float32BufferAttribute(color,3))
 const m=new T.ShaderMaterial({...settings,uniforms:U,vertexShader:SV,fragmentShader:SF})
 m.forceSinglePass=true
 const item=new T.Points(g,m);item.frustumCulled=false;stage.add(item)
}
export function polarDome(R,lite){
 const width=lite?1380:2448,height=Math.round(width*1.054/3.74)
 const surface=new T.WebGLRenderTarget(width,height,{type:T.UnsignedByteType,depthBuffer:false,minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true})
 const stage=new T.Scene(),camera=new T.Camera()
 const U={latitude:{value:0},clock:{value:0},moment:{value:0},scale:{value:lite?.87:1.043}}
 const black=new T.Color()
 bands(stage,U,lite);stars(stage,U)
 const flare=meteor(stage,settings,width)
 let previous=-99
 function paint(time,age=-10,mild=false,lane=0){
   if(lane===U.latitude.value&&(age<0||age>.78)&&time>=previous&&time-previous<(lite?.041:.023))return surface.texture
   previous=time;U.latitude.value=lane
   U.clock.value=time+(lane<0?0:lane>0?43.842:18.576);U.moment.value=time
   flare(age,mild)
   const target=R.getRenderTarget(),alpha=R.getClearAlpha(),clear=R.autoClear
   R.getClearColor(black)
   try{
    R.autoClear=false;R.setRenderTarget(surface)
    R.setClearColor(0,1);R.clear(true,false,false)
    R.render(stage,camera)
   }finally{R.autoClear=clear;R.setClearColor(black,alpha);R.setRenderTarget(target)}
   return surface.texture
 }
 return {paint}
}
