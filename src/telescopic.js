import * as T from 'three'
import {group,mesh,cylinder,ball,bezel,loop,lathe,rod,wire,glow,polar} from './workshop.js'
import {lensTrain} from './dioptre.js'
import {shaft} from './beacon.js'
import {keeperBase} from './keepsake-landing.js'
import {weld} from './batch.js'
import {TAU,ease,lerp} from './mechanism.js'

// Clockwork replica. Every tube is an annulus. Its lip stops at the tube
// below it, leaving the lower .042 inside the sleeve. No scaled buildings.
export function pocketTower(parent,M){
 const q=group(parent),well=group(q)
 const sleeves=keeperBase(q,well,M)
 const gallery=group(q)
 bezel(gallery,M.black,.357,.028,-.018,0,0,.005,52)
 bezel(gallery,M.old,.353,.019,.002,0,0,.006,52)
 loop(gallery,M.pale,.349,.008,.012,0,0,64)
 bezel(gallery,M.black,.204,.027,.023,0,0,.008,48)
 const rail=group(gallery)
 loop(rail,M.brass,.322,.009,.152,0,0,64)
 loop(rail,M.iron,.324,.006,.084,0,0,64)
 for(let i=0;i<16;i++){
   const a=i*TAU/16,[x,z]=polar(.323,a)
   cylinder(rail,M.iron,.006,.148,x,.079,z,7)
   ball(rail,M.old,.009,x,.155,z,6)
 }
 weld(rail);weld(gallery,[rail])
 const roof=group(gallery),finial=group(roof)
 cylinder(roof,M.black,.238,.035,0,.009,0,48)
 lathe(roof,M.enamel,[[.271,.026],[.275,.049],[.246,.062],[.234,.084],[.184,.141],[.126,.174],[.063,.197],[.004,.203]],0,48)
 for(let i=0;i<12;i++){
   const a=i*TAU/12
   wire(roof,M.old,[[.275,.041],[.244,.069],[.206,.121],[.131,.176],[.064,.195]].map(([d,y])=>[Math.sin(a)*d,y,-Math.cos(a)*d]),.004,9,5)
 }
 loop(roof,M.old,.271,.009,.047,0,0,62)
 ball(roof,M.pale,.032,0,.201,0,12)
 cylinder(finial,M.old,.007,.218,0,.103,0,8);ball(finial,M.pale,.012,0,.226,0,8)
 weld(roof,[finial]);weld(finial)
 const panes=[]
 for(let j=0;j<3;j++){
   const r=.208-.014*j
   const p=group(gallery)
   const shell=mesh(p,new T.CylinderGeometry(r,r,.151,8,1,true),M.glass,0,.075,0)
   shell.userData.dynamic=true
   for(let i=0;i<8;i++){
     const a=i*TAU/8,[x,z]=polar(r,a),[u,v]=polar(r,a+TAU/8)
     rod(p,M.dark,[x,0,z],[x,.15,z],.006,6)
     if(j===1)rod(p,M.dark,[x,0,z],[u,.15,v],.0027,4)
   }
   loop(p,M.old,r,.004,.145,0,0,44)
   weld(p);panes.push(p)
 }
 const lens=group(gallery)
 const beam=group(lens),optics=group(beam)
 const train=lensTrain(lens,optics,M)
 const bulb=train.bulb
 weld(train.stand)
 const light=new T.PointLight(0xffc065,.41,3.1,2);lens.add(light)
 const haze=glow(lens,0,0,0,.827,0xffbe52,.75)
 const cone=shaft(beam,M.spectrum)
 const spot=new T.SpotLight(0xffd083,4.83,3.385,.174,.86,2)
 beam.add(spot,spot.target)
 spot.position.set(0,-.116,-.246)
 spot.target.position.set(0,-1.351,-1.835)
 weld(beam,[cone])
 // Keep the height of each piece constant. Lower the optics through
 // the floor socket, then envelop them with overlapping glass rings.
 function deploy(p){
  const e=ease((p-.03)/.761)
  for(let i=0;i<5;i++)sleeves[i].position.y=lerp(-.15+i*.009,.094+.21*i,e)
  gallery.position.y=lerp(.133,1.208,e)
  const g=ease((p-.509)/.409)
  rail.position.y=-.139*(1-ease((p-.481)/.344))
  roof.position.y=lerp(.026,.431,g)
  for(let i=0;i<3;i++)panes[i].position.y=lerp(-.128+i*.004,.019+.131*i,g)
  finial.position.y=lerp(-.026,.22,ease((p-.804)/.196))
  lens.position.y=lerp(-.142,.237,g)
  haze.visible=cone.visible=p>.927
  return gallery.position.y+lens.position.y
 }
 return {q,train,bulb,haze,light,spot,cone,beam,deploy,gallery,sleeves,roof}
}
