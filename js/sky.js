// Sky dome, sun/moon light, fog, reflections and weather.
import * as THREE from 'three';import {U} from './world.js';import {clamp,lerp,smooth,damp} from './util.js';
export class Sky{
 constructor(scene,renderer,q){this.scene=scene;this.r=renderer;this.time=15.5;this.rain=0;this.rainT=260;this.inside=0;
  this.u={uSun:{value:new THREE.Vector3(0,1,0)},uT:{value:0},uDay:{value:1},uDusk:{value:0},uRain:{value:0}};
  const mat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:this.u,vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
  fragmentShader:`varying vec3 d;uniform vec3 uSun;uniform float uT,uDay,uDusk,uRain;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.07+11.;a*=.5;}return s;}
void main(){vec3 v=normalize(d);float y=max(v.y,0.),s=max(dot(v,uSun),0.);
 vec3 day=mix(vec3(.62,.76,.90),vec3(.10,.28,.62),pow(y,.45));vec3 ngt=mix(vec3(.055,.06,.11),vec3(.008,.012,.035),pow(y,.4));
 vec3 c=mix(ngt,day,uDay);float az=pow(clamp(dot(normalize(vec3(v.x,0.001,v.z)),normalize(vec3(uSun.x,0.001,uSun.z)))*.5+.5,0.,1.),2.);
 vec3 dk=mix(vec3(1.25,.48,.16),vec3(.62,.24,.40),smoothstep(.0,.28,y));dk=mix(dk,vec3(.16,.20,.42),smoothstep(.18,.75,y));c=mix(c,mix(dk*.55+vec3(.08,.06,.12),dk,az),uDusk*.92);
 c+=vec3(1.,.85,.6)*(pow(s,900.)*14.+pow(s,24.)*.22+pow(s,5.)*.10)*clamp(uDay+uDusk,0.,1.)*(1.-uRain);
 if(v.y>.0){vec2 p=v.xz/(v.y+.14);float f=fb(p*.9+uT*.004);float cl=smoothstep(mix(.50,.18,uRain),mix(.82,.55,uRain),f)*smoothstep(0.,.16,v.y);float sh=fb(p*.9+uT*.004+uSun.xz*.14);
  vec3 cc=mix(vec3(.05,.055,.08),vec3(.98),uDay);cc=mix(cc,vec3(1.15,.55,.42),uDusk*.8);cc*=mix(1.,.62,smoothstep(.45,.85,sh));cc=mix(cc,vec3(.34,.37,.41)*(.12+.88*uDay),uRain);c=mix(c,cc,cl*.88);
  float st=step(.9975,h(floor(v.xz/(v.y+.3)*190.)))*(1.-uDay)*(1.-uDusk)*(1.-cl);c+=st*.7;}
 c=mix(c,vec3(dot(c,vec3(.33)))*.72,uRain*.75);if(v.y<0.)c=mix(c,c*vec3(.35,.36,.38),smoothstep(0.,-.25,v.y));gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});
  this.dome=new THREE.Mesh(new THREE.SphereGeometry(10,32,20),mat);this.dome.frustumCulled=false;this.dome.renderOrder=-10;scene.add(this.dome);
  this.envScene=new THREE.Scene();this.envDome=new THREE.Mesh(this.dome.geometry,mat);this.envScene.add(this.envDome);this.pm=new THREE.PMREMGenerator(renderer);this.envT=-99;
  this.sun=new THREE.DirectionalLight('#fff',3);this.sun.castShadow=q.shadow>0;this.sun.shadow.mapSize.set(q.shadow||512,q.shadow||512);const c=this.sun.shadow.camera;const S=q.shadowR||75;c.left=c.bottom=-S;c.right=c.top=S;c.near=10;c.far=420;this.S=S;this.sun.shadow.bias=-.0004;this.sun.shadow.normalBias=.06;scene.add(this.sun,this.sun.target);
  this.hemi=new THREE.HemisphereLight('#bcd4ff','#6b5b48',.5);scene.add(this.hemi);scene.fog=new THREE.FogExp2('#a8bccf',.00075);this.rebuild=0;}
 get night(){return U.uNight.value;}
 update(dt,focus,hours){this.time=(this.time+hours)%24;const T=this.time,a=(T-6)/12*Math.PI,el=Math.sin(a);const sd=this.u.uSun.value.set(Math.cos(a)*.82,el,.42).normalize();
  const day=smooth(-.06,.24,el),dusk=smooth(-.2,.02,el)*(1-smooth(.1,.42,el));this.u.uDay.value=day;this.u.uDusk.value=dusk;this.u.uT.value+=dt;
  if(!this.lockRain){this.rainT-=dt;if(this.rainT<=0){this.wantRain=Math.random()<.22?rnd(.5,1):0;this.rainT=rnd(90,240);}}this.rain=damp(this.rain,this.wantRain||0,.12,dt);this.u.uRain.value=this.rain;U.uWet.value=damp(U.uWet.value,this.rain>.15?1:0,.08,dt);
  const night=1-smooth(-.02,.22,el);U.uNight.value=night;const rn=1-this.rain*.75;
  const S=this.sun,moon=el<.0;const dir=this._d||(this._d=new THREE.Vector3());if(moon)dir.set(.35,.8,.35).normalize();else dir.set(sd.x,Math.max(sd.y,.1),sd.z).normalize();
  const st=this.S*2/(S.shadow.mapSize.x)*4,fx=Math.round(focus.x/st)*st,fz=Math.round(focus.z/st)*st;S.target.position.set(fx,focus.y,fz);S.position.copy(S.target.position).addScaledVector(dir,220);
  S.intensity=(moon?.75:smooth(-.01,.12,el)*3.3+.12)*rn;S.color.set(moon?'#8fa8ff':'#fff').lerp(tmp.set('#ff9a55'),moon?0:(1-smooth(.02,.4,el))*.85);
  this.hemi.intensity=lerp(2.1,1.25,day);this.hemi.color.set(night>.5?'#7484bd':'#cfe0ff');
  const f=this.scene.fog;f.color.setRGB(lerp(.03,.60,day),lerp(.036,.70,day),lerp(.065,.80,day));f.color.lerp(tmp.setRGB(.62,.34,.28),dusk*.6);f.color.lerp(tmp.setRGB(.30,.33,.36).multiplyScalar(.12+day*.88),this.rain*.8);f.density=.00062+this.rain*.0022+night*.0002;
  this.scene.environmentIntensity=lerp(1.1,1.0,day);
  if(this.inside){S.intensity=0;this.hemi.intensity=1.0;this.hemi.color.set('#ffe2bd');f.density=.0001;this.scene.environmentIntensity=.12;}
  this.envT-=dt;if(this.envT<=0||Math.abs(this.lastEnvEl-el)>.05||Math.abs((this.lastRain||0)-this.rain)>.25){this.envT=60;this.lastEnvEl=el;this.lastRain=this.rain;const tm=this.r.toneMapping;this.r.toneMapping=THREE.NoToneMapping;const old=this.rt;this.rt=this.pm.fromScene(this.envScene,.02,.1,100);this.scene.environment=this.rt.texture;old&&old.dispose();this.r.toneMapping=tm;}}
}
const tmp=new THREE.Color(),rnd=(a,b)=>a+Math.random()*(b-a);
