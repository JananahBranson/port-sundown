// Drivers: ambient traffic, path following, and the helpers police and missions reuse.
import {G} from './g.js';import {Vehicle} from './vehicles.js';import {R,signal} from './city.js';import {clamp,hyp,wrap,rand,pick,lerp} from './util.js';
const LANE=[2.4,6.4];
export const lanePt=(e,o,s)=>{const a=G.C.nodes[e.a];return{x:a.x+e.dx*s-e.dz*o,z:a.z+e.dz*s+e.dx*o};};
function gap(v,look,wide=0){let g=look,who=null;const s=v.s;for(const o of G.vehicles){if(o===v||Math.abs(o.y-v.y)>3)continue;const L=v.local(o.x,o.z,TMP);if(L.f<0||L.f>look+6)continue;const rel=Math.abs(Math.sin(wrap(o.yaw-v.yaw))),hw=o.s.hw+(o.s.hl-o.s.hw)*rel,hl=o.s.hl-(o.s.hl-o.s.hw)*rel;if(Math.abs(L.l)<s.hw+hw+.25+wide){const d=L.f-s.hl-hl;if(d<g){g=d;who=o;}}}
 for(const a of G.actors){if(a.veh||a.dead||Math.abs(a.y-v.y)>2)continue;const L=v.local(a.x,a.z,TMP);if(L.f<0||L.f>look)continue;if(Math.abs(L.l)<s.hw+.7){const d=L.f-s.hl-.6;if(d<g){g=d;who=a;}}}return{g,who};}const TMP={};
export function follow(v,pts,i,vmax,dt,L0=5){ // pure pursuit; returns new index
 while(i<pts.length-1){const L=v.local(pts[i].x,pts[i].z,TMP);if(L.f<1.5||hyp(L.f,L.l)<3.5)i++;else break;}
 let d=0,k=i;const look=L0+v.speed*.42;let p=pts[i];d=hyp(p.x-v.x,p.z-v.z);while(d<look&&k<pts.length-1){d+=hyp(pts[k+1].x-pts[k].x,pts[k+1].z-pts[k].z);k++;p=pts[k];}
 const L=v.local(p.x,p.z,TMP),a=Math.atan2(L.l,L.f);v.str=clamp(a*2.1*(1+v.speed*.02),-1,1);
 // slow for what is coming up
 let c=0;for(let q=i;q<Math.min(pts.length-2,i+6);q++){const a1=Math.atan2(pts[q+1].x-pts[q].x,pts[q+1].z-pts[q].z);c=Math.max(c,Math.abs(wrap(a1-v.yaw)));}const vt=Math.min(vmax,c>.35?lerp(vmax,Math.max(6,vmax*.38),clamp((c-.35)/.8,0,1)):vmax);drive(v,vt);return i;}
export const drive=(v,vt)=>{const e=vt-v.vf;v.hand=false;if(e>.3){v.thr=clamp(e*.35,.12,1);v.brk=0;}else if(e<-1){v.thr=0;v.brk=clamp(-e*.16,.1,1);}else{v.thr=.08;v.brk=0;}if(vt<.3&&Math.abs(v.vf)<1.2){v.thr=0;v.brk=1;}};
export const laneRoute=(pts,o=2.4)=>{ // node list -> right-hand driving line
 const out=[];for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],l=hyp(b.x-a.x,b.z-a.z),dx=(b.x-a.x)/l,dz=(b.z-a.z)/l;for(let s=i?14:0;s<l-12;s+=9)out.push({x:a.x+dx*s-dz*o,z:a.z+dz*s+dx*o});}const e=pts.at(-1);if(e)out.push({x:e.x,z:e.z});return out;};
export class Cruise{ // normal civilian (or patrol) driving
 constructor(edge,lane,s){this.e=edge;this.lane=lane;this.pts=[];this.i=0;this.max=rand(10,14.5);this.stuck=0;this.panic=0;this.build(s);}
 build(s0){const E=this.e;for(let s=s0;s<E.len-R-5;s+=8)this.pts.push(lanePt(E,LANE[this.lane],s));const st=lanePt(E,LANE[this.lane],E.len-R-5.4);st.stop=G.C.nodes[E.b];st.ns=E.dz!=0;this.pts.push(st);
  const n=G.C.nodes[E.b];const opt=n.out.map(i=>G.C.edges[i]).filter(o=>o.b!=E.a);const cls=o=>{const c=E.dx*o.dz-E.dz*o.dx;return Math.abs(c)<.1?0:c>0?1:-1;};let ok=opt.filter(o=>{const c=cls(o);return c==0||(this.lane==1?c==1:c==-1);});if(!ok.length)ok=opt.length?opt:n.out.map(i=>G.C.edges[i]);const N=this.next=pick(ok);const c=cls(N);if(c&&(this.lane==1)!=(c==1))this.lane=c==1?1:0;
  const a=lanePt(E,LANE[this.lane],E.len-R),b=lanePt(N,LANE[this.lane],R+1);if(c==0){this.pts.push(b);}else{const cx=E.dx?b.x:a.x,cz=E.dx?a.z:b.z;for(let k=1;k<=6;k++){const t=k/6,u=1-t;this.pts.push({x:u*u*a.x+2*u*t*cx+t*t*b.x,z:u*u*a.z+2*u*t*cz+t*t*b.z,turn:1});}}
  this.e=N;}
 bump(v,s,o){if(o===G.player.veh&&s>3){this.honk=1;if(s>8||Math.random()<.3)this.panic=12;}}
 update(v,dt){if(this.pts.length-this.i<14)this.build(R+10);if(this.i>40){this.pts.splice(0,30);this.i-=30;}
  let vm=this.panic>0?24:this.max;if(G.wet>.4)vm*=.85;if(this.panic>0)this.panic-=dt;const {g,who}=gap(v,this.panic>0?14:26);let lim=g>=26?99:Math.sqrt(Math.max(0,2*5.5*(g-2.2)));
  if(this.panic<=0&&!v.siren)for(let k=this.i;k<Math.min(this.pts.length,this.i+5);k++){const p=this.pts[k];if(!p.stop)continue;const L=v.local(p.x,p.z,TMP);if(L.f>-1&&p.stop.out.length>2){const s=signal(p.stop,p.ns,G.t);if(s=='r'||s=='y'&&L.f>7){lim=Math.min(lim,Math.sqrt(Math.max(0,2*5*(L.f-1))));this.red=.5;}}break;}
  const vt=Math.min(vm,lim);this.i=follow(v,this.pts,this.i,vt,dt);this.red=(this.red||0)-dt;
  if(v.speed<.6&&!(this.red>0)){this.stuck+=dt;if(this.stuck>2.5&&(who===G.player||who===G.player.veh)&&Math.random()<dt*.6)G.audio.horn(v);if(this.stuck>7&&g<3){v.thr=-.6;v.brk=0;v.str=-v.str||.5;if(this.stuck>8.6)this.stuck=0;}}else this.stuck=Math.max(0,this.stuck-dt*2);
  if(this.honk){this.honk=0;G.audio.horn(v);}}
}
export class Route{ // drive a fixed list of points as fast as told; used by races, fleeing targets and escorts
 constructor(pts,o={}){this.pts=pts;this.i=0;this.max=o.max||20;this.loop=o.loop;this.done=false;this.stuck=0;this.o=o;}
 update(v,dt){if(this.done){v.thr=0;v.brk=1;return;}const {g}=gap(v,16,-.2);let vm=this.max;if(!this.o.ram&&g<9)vm=Math.min(vm,Math.sqrt(Math.max(0,2*7*(g-1.2)))+2);if(this.rev>0){this.rev-=dt;v.thr=-1;v.str=-(this.rs||1);v.brk=0;return;}this.i=follow(v,this.pts,this.i,vm,dt,6);if(v.speed<1.2)this.stuck+=dt;else this.stuck=0;if(this.stuck>1.6){this.stuck=0;this.rev=1.3;this.rs=v.str||1;}
  if(this.i>=this.pts.length-1){const p=this.pts.at(-1);if(hyp(p.x-v.x,p.z-v.z)<8){if(this.loop)this.i=0;else{this.done=true;this.o.onDone?.(v);}}}}
}
export class Flee{ // endless evasive driving over the road graph
 constructor(max=24){this.max=max;this.r=null;}
 update(v,dt){if(!this.r||this.r.i>=this.r.pts.length-4){let n=G.C.nearestNode(v.x+Math.sin(v.yaw)*40,v.z+Math.cos(v.yaw)*40);const L=[n];let prev=null;for(let k=0;k<7;k++){const o=L.at(-1).out.map(i=>G.C.nodes[G.C.edges[i].b]).filter(q=>q!==prev);prev=L.at(-1);const p=G.player;o.sort((a,b)=>hyp(b.x-p.x,b.z-p.z)-hyp(a.x-p.x,a.z-p.z));L.push(Math.random()<.65?o[0]:pick(o));}this.r=new Route(laneRoute(L,2.4),{max:this.max});}this.r.max=this.max;this.r.update(v,dt);}
}
const TYPES={H:['sedan','suv','hatch','pickup','sedan'],M:['sedan','taxi','hatch','suv','van','taxi','sports','bus','coupe'],T:['sedan','taxi','lux','limo','sports','suv','bus'],I:['van','pickup','van','sedan'],D:['van','pickup'],B:['hatch','sedan','muscle','pickup','muscle'],P:['sedan','taxi'],S:['sports','muscle','taxi','suv','super','bike','coupe'],V:['super','lux','sports','suv','lux','limo'],O:['hatch','sedan','bike','taxi','hatch'],N:['taxi','sports','limo','coupe','muscle','lux'],E:['sedan','hatch','pickup','bus','suv','taxi'],A:['bus','suv','sedan'],C:['sports','taxi','super','suv']};
export const rideFor=(x,z)=>{const l=G.C.lotAt(x,z);const t=pick(TYPES[l?.t]||TYPES.M);return t=='super'&&Math.random()<.6?'sports':t;};
export class Traffic{
 constructor(){this.max=G.q.traffic;this.t=0;this.on=true;}
 spawnable(x,z,min){const p=G.player,c=G.cam;const d=hyp(x-p.x,z-p.z);if(d<min)return false;if(d<150){const f=c.userData.f||{x:0,z:1};if(((x-c.position.x)*f.x+(z-c.position.z)*f.z)/hyp(x-c.position.x,z-c.position.z)>.35)return false;}for(const v of G.vehicles)if(hyp(v.x-x,v.z-z)<11)return false;return true;}
 roadSpot(min,max){const p=G.player;for(let k=0;k<40;k++){const e=pick(k<30?(this.nearE&&G.t-this.nearT<2?this.nearE:(this.nearT=G.t,this.nearE=(q=>q.length?q:G.C.edges)(G.C.edges.filter(e=>{const a=G.C.nodes[e.a];const x=a.x+e.dx*50,z=a.z+e.dz*50;return(e.dx?Math.abs(a.z-p.z)<56:Math.abs(a.x-p.x)<56)&&hyp(x-p.x,z-p.z)<max+40;})))):G.C.edges),s=rand(16,e.len-24),l=Math.random()<.5?0:1,q=lanePt(e,LANE[l],s),d=hyp(q.x-p.x,q.z-p.z);if(d>min&&d<max&&this.spawnable(q.x,q.z,min))return{e,s,l,...q,yaw:Math.atan2(e.dx,e.dz)};}return null;}
 update(dt){if(G.inside)return;const p=G.player;this.t-=dt;const V=G.vehicles;
  for(let i=V.length-1;i>=0;i--){const v=V[i];if(v.keep||v===p.veh||v===p.lastVeh)continue;const d=hyp(v.x-p.x,v.z-p.z);if(v.deadT!=null)v.deadT+=dt;if(d>(v.parked?210:240)||(v.brain?.stuck>25||v.deadT>40||v.sunk)&&d>70)v.remove();}
  if(this.t>0||!this.on)return;this.t=.25;const mv=V.filter(v=>v.brain instanceof Cruise).length;const urb=G.C.inCity(p.x,p.z,60);
  if(urb&&mv<this.max*(G.sky.night>.6?.7:1)){const s=this.roadSpot(75,210);if(s){const pol=Math.random()<.055&&G.police.stars==0;const v=new Vehicle(pol?'police':rideFor(s.x,s.z),s.x,s.z,s.yaw);v.brain=new Cruise(s.e,s.l,s.s+8);v.driver={ai:true};v.patrol=pol;v.vx=Math.sin(s.yaw)*9;v.vz=Math.cos(s.yaw)*9;}}
  if(Math.random()<.2)for(const k of G.C.extra)if(!(k.v&&!k.v.gone)&&hyp(k.x-p.x,k.z-p.z)<230&&hyp(k.x-p.x,k.z-p.z)>35){const v=k.v=new Vehicle(k.t||rideFor(k.x,k.z),k.x,k.z,k.yaw,{color:k.c});v.parked=true;}
  if(V.filter(v=>v.parked).length<G.q.parked){const l=pick(G.C.lots);if(l.parking?.length&&hyp((l.x0+l.x1)/2-p.x,(l.z0+l.z1)/2-p.z)<190){const k=pick(l.parking);if(!(k.v&&!k.v.gone)&&this.spawnable(k.x,k.z,45)){const v=new Vehicle(k.t||(l.t=='S'&&Math.random()<.2?'bike':rideFor(k.x,k.z)),k.x,k.z,k.yaw);v.parked=true;k.v=v;}}}}
 // AI driver gets out (thrown out if jacked)
 bail(v,jacked){if(!v.driver||v.driver==='player')return null;const d=v.driver;v.driver=null;v.brain=null;const s=v.world(v.s.hw+.75,.2);const cop=v.s.police;if(d.actor){d.actor.leaveVeh?.();return d.actor;}const a=G.crowd.spawn(cop?'cop':'civ',s.x,s.z,{near:true});if(!a)return null;a.yaw=v.yaw;if(jacked){a.knock(2.4);a.after=cop||Math.random()<.18?'fight':'flee';}else a.flee(v.x,v.z,12);return a;}
}
