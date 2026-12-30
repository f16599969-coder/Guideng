import * as T from 'three'
import {TAU,clamp,ease} from './mechanism.js'
import {cylinder,band,rod,wire,bezel,ball,mesh,loop,material,lathe,group,dynamic,polar} from './workshop.js'

// Small annular prisms in crown glass. The air-to-glass exit and incident
// directions are evaluated at the machined surfaces; the small internal
// source is analytic, so the lens also survives the planar reflection pass.
function glass(power){
 const m=material(0x466969,.119,.369,{transparent:true,opacity:.786,depthWrite:false})
 m.onBeforeCompile=shader=>{
   shader.uniforms.candle=power
   shader.vertexShader=`varying vec3 shellP;
    varying vec3 eyeLocal;
    varying vec3 normLocal;
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      shellP=position;
      eyeLocal=transpose(mat3(modelMatrix))*(cameraPosition-modelMatrix[3].xyz)-position;
      normLocal=normal;
    `)
   shader.fragmentShader=`uniform float candle;
    varying vec3 shellP;
    varying vec3 eyeLocal;
    varying vec3 normLocal;
    `+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      vec3 eye=normalize(eyeLocal),face=normalize(normLocal);
      vec3 inward=refract(-eye,face,1./1.5168);
      vec3 radial=normalize(vec3(shellP.x,.0000001,shellP.z));
      vec3 exitRay=refract(inward,radial,1.5168);
      float along=max(0.,-dot(shellP,exitRay));
      vec3 closest=shellP+along*exitRay;
      float edge=pow(1.-abs(dot(eye,face)),3.3);
      float v=abs(shellP.y);
      float reed=mod(v+.009,.018)/.018;
      float lip=1.-smoothstep(.011,.094,abs(reed-.183));
      // Photometry averaged over a fine mantle and the annular reflectors.
      vec3 focal=closest*vec3(22.,11.,22.);
      float mantle=exp(-dot(focal,focal)*1.833);
      float fan=pow(max(0.,dot(eye,radial)),9.12);
      float ring=.153+.664*abs(face.y)+.13*lip;
      vec3 amber=vec3(1.,.581,.213);
      totalEmissiveRadiance=(amber*candle*(ring*.43+fan*(.68+1.16*ring)+mantle*3.81)+vec3(.129,.26,.293)*edge);
      diffuseColor.a=clamp(.47+edge*.43+.22*lip+.27*mantle,.37,.974);
    `)
 }
 return m
}
export function lensTrain(lens,carriage,M){
 const power={value:1},facets=[]
 // Bands have a sharp return lip. The top and bottom caps are blind, so
 // the miniature lamp never projects into the roof or hollow pedestal.
 for(let i=-7;i<=7;i++){
   const y=.018*i,s=Math.sign(i),a=y/.136
   const r=.122-.026*a*a
   const tooth=Math.abs(a)*.006+.005
   if(!i)facets.push([.116,y-.009],[.124,y-.004],[.125,y],[.124,y+.004],[.116,y+.009])
   else{
     const path=[[r-.009,y-.009*s],[r+tooth,y-.008*s],[r+tooth-.0007,y-.005*s],[r+.004,y+.007*s],[r-.009,y+.009*s]]
     if(s<0)path.reverse()
     facets.push(...path)
   }
 }
 const sheet=dynamic(lathe(carriage,glass(power),facets,0,56))
 sheet.renderOrder=2;sheet.frustumCulled=false
 for(const s of [-1,1]){
  bezel(carriage,M.dark,.101,.009,.143*s,0,0,.003,44)
  loop(carriage,M.pale,.103,.004,.138*s,0,0,44)
  band(carriage,M.old,.093,.019,.013,.151*s,37)
  loop(carriage,M.iron,.119,.0023,.081*s,0,0,46)
  loop(carriage,M.old,.124,.0025,.049*s,0,0,46)
  for(let i=0;i<12;i++){
    const a=TAU*i/12
    const [x,z]=polar(.097,a)
    ball(carriage,M.brass,.0045,x,s*.149,z,6)
  }
 }
 for(let j=0;j<4;j++){
   const a=TAU*(j+.5)/4,profile=[]
   for(let i=-3;i<=3;i++){
     const [x,z]=polar(.137-.033*i*i/9,a)
     profile.push([x,.047*i,z])
   }
   wire(carriage,M.brass,profile,.004,14,5)
 }
 const stand=group(lens)
 cylinder(stand,M.iron,.038,.102,0,-.095,0,18,.06)
 for(let k=0;k<5;k++)loop(stand,M.brass,.04,.003,-.097+.011*k,0,0,27)
 cylinder(stand,M.pale,.047,.022,0,-.056,0,26)
 const bulb=dynamic(ball(lens,M.light,.041,0,.008,0,24));bulb.scale.y=1.606
 return {bulb,power,stand,sheet}
}