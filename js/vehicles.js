import * as THREE from 'three';import {G} from './g.js';import {SPECS,MODELS,carMat,glassMat,wheelGeo} from './carmodels.js';import {clamp,lerp,damp,wrap,hyp,rand,pick} from './util.js';import {SEA} from './city.js';
const COL=['#0f1114','#e8e8e6','#8d9299','#5d6268','#7c1518','#16365e','#1f4a35','#b8b2a2','#3a2a22','#c7401c','#23272e','#d0d4d8','#2b5d8f','#6b1f3a'];
let gm,wheels,rotors;const WM=new THREE.Matrix4,WQ=new THREE.Quaternion,WV=new THREE.Vector3,WS=new THREE.Vector3,EU=new THREE.Euler,tm=new THREE.Matrix4;let headPools;
export function initVehicles(){gm=glassMat();const m=carMat('#fff');wheels=new THREE.InstancedMesh(wheelGeo(),m,360);wheels.frustumCulled=false;wheels.castShadow=true;wheels.count=0;G.scene.add(wheels);
 const pg=new THREE.PlaneGeometry(6,15);pg.rotateX(-Math.PI/2);pg.translate(0,.06,9);headPools=new THREE.InstancedMesh(pg,G.W.poolMat.clone(),70);headPools.material.onBeforeCompile=G.W.poolMat.onBeforeCompile;headPools.material.color.set('#cfe0ff');headPools.frustumCulled=false;headPools.count=0;G.scene.add(headPools);
 rotors=new THREE.BoxGeometry(9.4,.03,.24);}
let ID=1;
export class Vehicle{
 constructor(type,x,z,yaw=0,o={}){const s=this.s=SPECS[type];this.type=type;this.id=ID++;this.x=x;this.z=z;this.yaw=yaw;this.vx=this.vz=this.vy=0;this.w=0;this.y=G.C.ground(x,z,o.y??3);this.lastG=this.y;this.pitch=this.roll=0;this.bp=this.br=0;this.bpv=this.brv=0;this.thr=this.brk=this.str=0;this.hand=false;this.steer=0;this.hp=o.hp||(s.mass>3000?2600:s.heli?1100:s.bike?600:1000);this.maxHp=this.hp;this.spin=0;this.driver=null;this.brain=null;this.dead=false;this.fire=0;this.siren=false;this.grounded=true;this.color=s.fixed||o.color||pick(COL);this.pass=[];Object.assign(this,o.set||{});
  const M=MODELS[type];this.root=new THREE.Group();this.root.rotation.order='YXZ';this.bodyG=new THREE.Group();this.root.add(this.bodyG);this.mat=carMat(this.color);this.body=new THREE.Mesh(M.body,this.mat);this.body.castShadow=this.body.receiveShadow=true;this.bodyG.add(this.body);if(M.glass){this.glass=new THREE.Mesh(M.glass,gm);this.bodyG.add(this.glass);}
  if(s.heli){this.rot=new THREE.Group();this.rot.position.set(0,3.42,-.1);for(const a of [0,Math.PI/2]){const b=new THREE.Mesh(rotors,new THREE.MeshStandardMaterial({color:'#1a1a1a'}));b.rotation.y=a;b.castShadow=true;this.rot.add(b);}this.bodyG.add(this.rot);this.tail=new THREE.Mesh(new THREE.BoxGeometry(.05,1.7,.14),new THREE.MeshStandardMaterial({color:'#1a1a1a'}));this.tail.position.set(.18,2.4,-5.45);this.bodyG.add(this.tail);this.rpm=0;}
  if(s.plane){this.prop=new THREE.Group();this.prop.position.set(0,1.62,3.62);for(const a of [0,Math.PI/2]){const b=new THREE.Mesh(new THREE.BoxGeometry(.16,2.1,.05),new THREE.MeshStandardMaterial({color:'#1a1a1a'}));b.rotation.z=a;this.prop.add(b);}this.bodyG.add(this.prop);this.rpm=0;}
  G.scene.add(this.root);G.vehicles.push(this);this.sync();}
 get speed(){return hyp(this.vx,this.vz);}
 get vf(){return this.vx*Math.sin(this.yaw)+this.vz*Math.cos(this.yaw);}
 local(x,z,out={}){const dx=x-this.x,dz=z-this.z,s=Math.sin(this.yaw),c=Math.cos(this.yaw);out.f=dx*s+dz*c;out.l=dx*c-dz*s;return out;}
 world(l,f,out={}){const s=Math.sin(this.yaw),c=Math.cos(this.yaw);out.x=this.x+l*c+f*s;out.z=this.z-l*s+f*c;return out;}
 setPaint(c){this.color=c;this.mat.u.uPaint.value.set(c);}
 step(dt){const s=this.s,C=G.C;if(this.brain&&!this.dead)this.brain.update(this,dt);
  if(this.dead){this.thr=0;this.brk=.4;this.str=0;}if(!this.driver&&!this.brain){this.thr=0;this.brk=.25;this.hand=false;}
  if(s.heli)return this.stepHeli(dt);if(s.plane)return this.stepPlane(dt);
  const sn=Math.sin(this.yaw),cs=Math.cos(this.yaw);let vf=this.vx*sn+this.vz*cs,vl=this.vx*cs-this.vz*sn;const av=Math.abs(vf);
  this.steer=damp(this.steer,this.str,this.brain?10:7,dt);
  if(this.grounded){const road=this.x>2500||C.paved(this.x,this.z);let grip=s.grip*(road?1:.72)*(1-.28*G.wet);if(this.tires)grip*=.6;const g=9.8;
   let a=0;const mxr=11;if(this.thr>0){a=vf<-1?16*this.thr:this.thr*s.acc*Math.max(0,1-Math.pow(Math.max(0,vf)/(s.top_*(road?1:.7)),1.7));}else if(this.thr<0){a=vf>1?16*this.thr:this.thr*s.acc*.7*Math.max(0,1+vf/mxr);}
   a=clamp(a,-16*grip,16*grip);vf+=a*dt;const br=(this.brk*18*grip+(this.hand?7:0)+.35+av*.012+(this.thr==0?.9:0))*dt;vf=Math.abs(vf)<br?0:vf-Math.sign(vf)*br;vf-=9.8*Math.sin(this.slope||0)*dt;
   const sa=this.steer*(s.bike?.55:.62)/(1+Math.pow(av/15,1.25));let tw=vf*Math.tan(sa)/s.wb;const lim=grip*g/Math.max(av,4)*(this.hand?2.1:1.12);tw=clamp(tw,-lim,lim);if(this.hand&&av>5)tw*=1.7;const slip=Math.abs(vl);
   this.w+=clamp(tw-this.w,-(this.hand?6:11)*dt,(this.hand?6:11)*dt);if(slip>3)this.w=damp(this.w,this.w*.9,2,dt);
   let mu=grip*g*1.5;if(this.hand)mu*=.3;else if(this.thr>.7&&slip>2.2&&!s.bike)mu*=.62;const fr=mu*dt;vl=Math.abs(vl)<fr?0:vl-Math.sign(vl)*fr;this.slip=slip+(this.hand&&av>6?3:0)+(this.brk>.8&&av>9?2:0);
   this.vx=sn*vf+cs*vl;this.vz=cs*vf-sn*vl;this.accF=damp(this.accF||0,a-(this.brk*14*Math.sign(vf)),8,dt);}
  else{this.w*=1-.3*dt;this.slip=0;}
  this.yaw=wrap(this.yaw+this.w*dt);this.x+=this.vx*dt;this.z+=this.vz*dt;this.spin+=vf*dt/s.wr;
  // ---- vertical
  const hx=s.hw*.8,hz=s.wb/2;const S=this._s||(this._s=[0,0,0,0]);const p=this._p||(this._p={});[[hx,hz],[-hx,hz],[hx,-hz],[-hx,-hz]].forEach(([l,f],i)=>{this.world(l,f,p);S[i]=C.ground(p.x,p.z,this.y+.6);});
  const gy=Math.max((S[0]+S[1]+S[2]+S[3])/4,(Math.max(S[0],S[1])+Math.max(S[2],S[3]))/2-.05);const free=this.y+this.vy*dt-.5*17*dt*dt;
  if(free>gy+.03&&(this.grounded?this.vy>1.2||this.y-gy>.45:true)){this.grounded=false;this.vy-=17*dt;this.y=free;this.air=(this.air||0)+dt;this.pitch=damp(this.pitch,clamp(-this.vy*.02,-.3,.5),1.2,dt);if(this.y<gy)this.y=gy;}
  else{if(!this.grounded){const im=-this.vy;if(im>7){this.damage((im-7)*18);G.fx.dust(this.x,gy,this.z,6);G.audio.crash(this.x,this.z,clamp(im/16,.2,1));this.bpv+=im*.05;}if(this.air>1&&this===G.player.veh)G.missions?.stunt?.(this.air);this.air=0;}
   const sm=this.s.bike?14:18;const ny=gy<this.y?Math.max(gy,this.y-Math.max(3,6*dt/dt*1)*dt*4):damp(this.y,gy,sm,dt);this.vy=clamp((ny-this.lastG)/dt,-14,14);this.y=Math.abs(ny-gy)<.004?gy:ny;this.grounded=true;
   const fr=(S[0]+S[1])/2,re=(S[2]+S[3])/2;this.slope=Math.atan2(fr-re,s.wb);this.pitch=damp(this.pitch,-this.slope,12,dt);this.rollG=damp(this.rollG||0,s.bike?0:Math.atan2((S[0]+S[2]-S[1]-S[3])/2,hx*2),12,dt);}
  this.lastG=this.y;
  // body sway
  const at=this.grounded?clamp((this.accF||0)*-.0038,-.05,.06):0,ar=this.grounded&&!s.bike?clamp(this.w*vf*.0042,-.075,.075):0;this.bpv+=((at-this.bp)*90-this.bpv*9)*dt;this.brv+=((ar-this.br)*90-this.brv*9)*dt;this.bp+=this.bpv*dt;this.br+=this.brv*dt;this.lean=s.bike?damp(this.lean||0,clamp(-this.w*vf*.062,-.85,.85),7,dt):0;
  if(this.y<SEA-.5&&!this.sunk){this.sunk=true;this.hp=0;this.dead=true;G.fx.splash(this.x,this.z);if(this.driver==='player')G.player.exit(true);else this.driver=null;this.brain=null;}if(this.sunk){this.vx*=1-2*dt;this.vz*=1-2*dt;}
  this.contacts(dt);this.fireTick(dt);}
 stepHeli(dt){const s=this.s,C=G.C;const on=(this.driver||this.brain)&&!this.dead;this.rpm=damp(this.rpm,on?1:0,on?.9:.35,dt);const h=this.h||{f:0,l:0,u:0,y:0};const g=C.ground(this.x,this.z,this.y+.5);
  const pw=smooth01(this.rpm);this.tp=damp(this.tp||0,h.f*.42,2.6,dt);this.tr=damp(this.tr||0,h.l*.42,2.6,dt);const sn=Math.sin(this.yaw),cs=Math.cos(this.yaw);const ag=this.y-g>.15;
  if(pw>.6&&ag||h.u>0&&pw>.6){const af=Math.sin(this.tp)*26,al=Math.sin(this.tr)*20;this.vx+=(sn*af+cs*al)*dt;this.vz+=(cs*af-sn*al)*dt;const lift=h.u*9*pw;this.vy=damp(this.vy,h.u*11*pw-(this.dead?20:0),1.6,dt);this.w=damp(this.w,h.y*1.7,3,dt);}else{this.vy-=(this.dead?14:9)*(1-pw*.6)*dt;this.w=damp(this.w,this.dead?4:0,1,dt);}
  const dr=ag?.42:4;this.vx*=1-dr*dt;this.vz*=1-dr*dt;this.x+=this.vx*dt;this.z+=this.vz*dt;this.y+=this.vy*dt;this.yaw=wrap(this.yaw+this.w*dt);if(this.y>260)this.vy=Math.min(this.vy,0);
  if(this.y<=g){if(this.vy<-7)this.damage(-this.vy*45);if(this.dead&&!this.exploded)this.explode();this.y=g;this.vy=Math.max(0,this.vy);this.tp*=.8;this.tr*=.8;}this.pitch=this.tp;this.rollG=-this.tr;this.lastG=this.y;if(this.y<SEA)this.explode();this.contacts(dt);this.fireTick(dt);}
 // aeroplane: throttle sets speed, the nose chases where the camera looks once there is enough lift
 stepPlane(dt){const s=this.s,C=G.C,h=this.h||{t:0,p:0,y:null,r:0};const on=(this.driver||this.brain)&&!this.dead;this.rpm=damp(this.rpm||0,on?Math.max(.25,h.t):0,1.2,dt);const g=C.ground(this.x,this.z,this.y+.6);let sp=this.sp??0;const ag=this.y>g+.12;const top=s.top_;
  const cp=Math.cos(this.pt||0);sp+=((on?Math.max(0,h.t)*s.acc:0)-sp*sp*s.acc/(top*top)-(ag?0:(h.t<0?9:.9)*Math.min(1,sp))-Math.sin(this.pt||0)*(ag?7:0)*1)*dt;if(h.t<0&&ag)sp-=6*dt;sp=clamp(sp,0,top*1.25);const lift=clamp((sp-24)/14,0,1);
  let ty=0;if(ag||lift>.25&&h.p>.05){this.pt=damp(this.pt||0,h.p*lift-(1-lift)*.55,1.5,dt);if(h.y!=null){const e=clamp(wrap(h.y-this.yaw),-1.2,1.2);ty=clamp(e*1.1,-.75,.75)*lift;}ty+=h.r*.55*lift;}else{this.pt=damp(this.pt||0,0,5,dt);ty=h.r*clamp(sp/8,0,1)*.9;}
  this.w=damp(this.w,ty,2.4,dt);this.yaw=wrap(this.yaw+this.w*dt);this.bank=damp(this.bank||0,ag?clamp(-this.w*1.25,-1,1):0,2.4,dt);this.vx=Math.sin(this.yaw)*sp*cp;this.vz=Math.cos(this.yaw)*sp*cp;this.vy=Math.sin(this.pt)*sp-(ag?(1-lift)*9:0);this.sp=sp;this.x+=this.vx*dt;this.z+=this.vz*dt;this.y+=this.vy*dt;if(this.y>520){this.y=520;}
  if(this.y<=g){const im=-this.vy;if(ag||im>3){if(im>9||!C.paved(this.x,this.z)&&sp>34&&im>4)this.explode();else if(im>5)this.damage(im*30);}this.y=g;this.pt=Math.max(0,this.pt);}this.grounded=!ag;this.pitch=-this.pt-(ag?0:0);this.rollG=this.bank;this.steer=h.r;this.spin+=sp*dt/s.wr;this.lastG=this.y;if(this.y<SEA-.2)this.explode();
  const ox=this.x,oz=this.z;const q=this._q||(this._q={});q.x=ox;q.z=oz;let hit=0;C.collide(q,s.hw*.5,this.y+.4,2.2,(nx,nz)=>{hit=Math.max(hit,-(this.vx*nx+this.vz*nz));});for(const e of [-1,1]){const w=this.world(e*s.W*.42,.6,{});w.y=0;C.collide(w,.8,this.y+1.6,.6,(nx,nz)=>{hit=Math.max(hit,-(this.vx*nx+this.vz*nz));});}this.x=q.x;this.z=q.z;if(hit>16)this.explode();else if(hit>3){this.damage(hit*20);this.sp*=.5;}this.fireTick(dt);}
 contacts(dt){const s=this.s,C=G.C,p=this._q||(this._q={});const n=s.L>3.2?3:2;const span=s.hl-s.hw;const I=s.mass*(s.L*s.L+s.W*s.W)/12;
  if(this.speed<.05&&Math.abs(this.w)<.02&&!this.driver&&this.settled&&!this.nudged)return;this.nudged=false;let hitAny=false;
  for(let k=0;k<n;k++){const o=n==3?(k-1)*span:(k?span:-span);this.world(0,o,p);const rx=p.x-this.x,rz=p.z-this.z;const px=p.x,pz=p.z;
   C.collide(p,s.hw,this.y+(s.heli?.3:.25),s.heli?3:1.2,(nx,nz,dep,ob)=>{const vxp=this.vx+this.w*rz,vzp=this.vz-this.w*rx,vn=vxp*nx+vzp*nz;
    if(ob.brk&&ob.prop){if(vn<-3.5&&s.mass>500){G.W.knock(ob,this.vx,this.vz);this.vx*=.93;this.vz*=.93;this.damage(-vn*2.2,true);G.audio.crash(this.x,this.z,.35);G.fx.sparks(ob.x,.7,ob.z,8);if(ob.prop.type=='hydrant')G.fx.geyser(ob.x,ob.z);return false;}}
    if(vn<0){const rn=rz*nx-rx*nz;const j=-(1.22)*vn/(1/s.mass+rn*rn/I);this.vx+=nx*j/s.mass;this.vz+=nz*j/s.mass;this.w+=rn*j/I*.8;const tx=-nz,tz=nx,vt=this.vx*tx+this.vz*tz;this.vx-=tx*vt*.06;this.vz-=tz*vt*.06;if(vn<-2.5)this.impact(-vn,p.x-nx*s.hw,p.z-nz*s.hw,nx,nz);}hitAny=true;});
   this.x+=p.x-px;this.z+=p.z-pz;}
  this.settled=true;}
 impact(v,x,z,nx,nz,other){this.damage(v*v*(other?.75:.95));const y=this.y+.6;G.fx.sparks(x,y,z,Math.min(20,v*1.2));G.audio.crash(this.x,this.z,clamp(v/20,.12,1));if(v>4.5)this.dent(x,z,nx,nz,clamp(v*.018,.04,.32));if(this===G.player.veh){G.cam&&(G.shake=Math.max(G.shake||0,clamp(v*.03,0,.7)));if(v>13)G.player.hurt((v-13)*(this.s.bike?4.5:1.5),null,'crash');if(this.s.bike&&v>11)G.player.thrown(nx*v*.5,nz*v*.5);}if(this.brain?.bump)this.brain.bump(this,v,other);}
 dent(x,z,nx,nz,a){if(!this.own){this.own=true;this.body.geometry=this.body.geometry.clone();}const L=this.local(x,z),sn=Math.sin(this.yaw),cs=Math.cos(this.yaw),dl=nx*cs-nz*sn,df=nx*sn+nz*cs;const P=this.body.geometry.attributes.position,A=P.array;for(let i=0;i<A.length;i+=3){const dx=A[i]-L.l,dz=A[i+2]-L.f,d=Math.sqrt(dx*dx+dz*dz);if(d<1){const f=(1-d)*(1-d)*a*(1+.7*Math.sin(A[i]*23+A[i+1]*31+A[i+2]*17));A[i]+=dl*f;A[i+1]-=f*.25;A[i+2]+=df*f;}}P.needsUpdate=true;}
 damage(d,soft){if(this.dead||this.godmode)return;if(this===G.player.veh)d*=.55;this.hp-=d;if(this.hp<=0){this.hp=0;if(!this.fire)this.fire=.01;}}
 fireTick(dt){if(this.exploded)return;const r=this.hp/this.maxHp;if(r<.42&&Math.random()<dt*14&&dist2(this)<9000){const e=this.world(0,this.s.heli?-1:this.s.hl*.7);G.fx.smoke(e.x,this.y+(this.s.heli?2.8:1),e.z,r<.2?.12:.45,.6);}
  if(this.fire>0&&!this.sunk){this.fire+=dt;const e=this.world(0,this.s.heli?-1:this.s.hl*.6);if(Math.random()<dt*40)G.fx.flame(e.x+rand(-.4,.4),this.y+(this.s.heli?2.6:.95),e.z+rand(-.4,.4));if(this.driver&&this.driver!=='player'&&this.fire>1&&!this.s.heli)G.traffic.bail(this);if(this.fire>5.5)this.explode();}}
 explode(owner){if(this.exploded)return;this.exploded=true;this.dead=true;this.hp=0;this.fire=0;this.siren=false;this.mat.u.uBurn.value=1;this.mat.u.uL.value.set(0,0,-1,0);if(this.glass)this.glass.visible=false;this.vy=6;this.grounded=false;this.brain=null;const d=this.driver;this.driver=null;if(d==='player'){G.player.exit(true);G.player.hurt(999,null,'explosion');}else if(d?.hit)d.hit(999,this.hitBy);G.weapons.explode(this.x,this.y+.8,this.z,8,170,this.hitBy,this);this.deadT=0;if(this.hitBy==='player'||this.hitBy===G.player){G.police.crime('wreck',this.x,this.z);}for(let k=0;k<4;k++)this.dent(this.x+rand(-1,1),this.z+rand(-2,2),rand(-1,1),rand(-1,1),.35);}
 sync(){const r=this.root;r.position.set(this.x,this.y,this.z);r.rotation.set(this.pitch,this.yaw,(this.rollG||0)+(this.lean||0));if(!this.s.bike){this.bodyG.rotation.set(this.bp,0,this.br);this.bodyG.position.y=-Math.abs(this.bp)*.25;}if(this.prop){this.propA=(this.propA||0)+(this.rpm||0)*G.dt*60;this.prop.rotation.z=this.propA;}if(this.rot){this.rotA=(this.rotA||0)+this.rpm*G.dt*34;this.rot.rotation.y=this.rotA;this.tail.rotation.x=this.rotA*1.7;}}
 lights(){const n=G.sky?.night>.35||G.sky?.rain>.5;const u=this.mat.u.uL.value;const on=(this.driver||this.brain)&&!this.dead;u.x=on&&n?1:0;u.y=on&&(this.brk>.1||this.thr<0&&this.vf>1||this.hand)?1:0;u.z=this.siren&&!this.dead?(G.t*2.2+this.id*.3):-1;u.w=on?1.5:0;return u.x;}
 repair(){this.hp=this.maxHp;this.fire=0;this.own=false;this.tires=0;this.body.geometry=MODELS[this.type].body;}
 remove(){if(this.gone)return;this.gone=true;this.root.removeFromParent();if(this.own)this.body.geometry.dispose();this.mat.dispose();const i=G.vehicles.indexOf(this);if(i>=0)G.vehicles.splice(i,1);if(this.driver&&this.driver.remove)this.driver.remove();}
}
const smooth01=x=>x*x*(3-2*x);const dist2=v=>{const p=G.player;return(v.x-p.x)**2+(v.z-p.z)**2;};
export function stepVehicles(dt){const V=G.vehicles;for(let i=V.length-1;i>=0;i--)V[i].step(dt);
 // car against car
 for(let i=0;i<V.length;i++){const a=V[i];for(let j=i+1;j<V.length;j++){const b=V[j];const dx=b.x-a.x,dz=b.z-a.z,R=a.s.hl+b.s.hl;if(Math.abs(dx)>R||Math.abs(dz)>R||Math.abs(a.y-b.y)>1.8)continue;if(a.speed<.05&&b.speed<.05&&!a.driver&&!b.driver)continue;
  let best=0,nx,nz,cx,cz;for(const oa of [-1,0,1])for(const ob of [-1,0,1]){const A=a.world(0,oa*(a.s.hl-a.s.hw)),B=b.world(0,ob*(b.s.hl-b.s.hw));const ex=B.x-A.x,ez=B.z-A.z,d=hyp(ex,ez)||.01,dep=a.s.hw+b.s.hw-d;if(dep>best){best=dep;nx=ex/d;nz=ez/d;cx=A.x+nx*a.s.hw;cz=A.z+nz*a.s.hw;}}
  if(best<=0)continue;const ma=a.s.mass,mb=b.s.mass,t=mb/(ma+mb);a.x-=nx*best*t;a.z-=nz*best*t;b.x+=nx*best*(1-t);b.z+=nz*best*(1-t);a.nudged=b.nudged=true;
  const ra={x:cx-a.x,z:cz-a.z},rb={x:cx-b.x,z:cz-b.z};const vn=(b.vx+b.w*rb.z-a.vx-a.w*ra.z)*nx+(b.vz-b.w*rb.x-a.vz+a.w*ra.x)*nz;if(vn>=0)continue;const Ia=ma*(a.s.L**2+a.s.W**2)/12,Ib=mb*(b.s.L**2+b.s.W**2)/12;const na=ra.z*nx-ra.x*nz,nb=rb.z*nx-rb.x*nz;const J=-1.25*vn/(1/ma+1/mb+na*na/Ia+nb*nb/Ib);
  a.vx-=nx*J/ma;a.vz-=nz*J/ma;a.w-=na*J/Ia;b.vx+=nx*J/mb;b.vz+=nz*J/mb;b.w+=nb*J/Ib;
  if(vn<-2.2){const pa=a===G.player.veh,pb=b===G.player.veh;if(pa)b.hitBy=G.player;if(pb)a.hitBy=G.player;a.impact(-vn*t*1.4,cx,cz,-nx,-nz,b);b.impact(-vn*(1-t)*1.4,cx,cz,nx,nz,a);if((pa||pb)&&-vn>4){const o=pa?b:a;if(o.driver||o.brain)G.police.crime(o.s.police?'ramcop':'crash',cx,cz);}}}}
}
export function drawVehicles(){let n=0,h=0;const V=G.vehicles,cx=G.cam.position;for(const v of V){v.sync();const on=v.lights();const s=v.s;if(on&&h<70&&!s.air&&v.grounded){v.root.updateMatrixWorld();headPools.setMatrixAt(h++,v.root.matrixWorld);}if(s.heli||s.plane||n>=356)continue;v.root.updateMatrixWorld();const w=s.bike?.35:.34*s.wr/.335;for(const sx of s.bike?[0]:[1,-1])for(const sz of [1,-1]){EU.set(v.spin,sz>0?v.steer*.5:0,0,'YXZ');WQ.setFromEuler(EU);tm.compose(WV.set(sx*(s.hw-.12),s.wr,sz*s.wb/2+(s.zo||0)),WQ,WS.set(w,s.wr,s.wr));wheels.setMatrixAt(n++,WM.multiplyMatrices(v.root.matrixWorld,tm));}}
 wheels.count=n;wheels.instanceMatrix.needsUpdate=true;headPools.count=h;headPools.instanceMatrix.needsUpdate=true;}
export const nearestVehicle=(x,z,r,f)=>{let b=null,bd=r;for(const v of G.vehicles){if(f&&!f(v))continue;const L=v.local(x,z);const d=hyp(Math.max(0,Math.abs(L.l)-(v.s.plane?.9:v.s.hw)),Math.max(0,Math.abs(L.f)-v.s.hl*(v.s.air?.45:1)));if(d<bd){bd=d;b=v;}}return b;};
