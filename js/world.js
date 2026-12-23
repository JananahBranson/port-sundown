// Turns the city layout into meshes: one texture-array material for all static geometry, instanced street furniture.
import * as THREE from 'three';
import {RX,R,SW,N,HALF,SEA,L,MERGED,signal} from './city.js';
import {rng,clamp,lerp,rand,pick,smooth} from './util.js';
const TEX=['asphalt_02','concrete_pavement_02','grass_ground','coast_sand_01','grey_roof_01','brick_wall_10','red_brick_03','concrete_wall_008','white_stucco','corrugated_iron_02','marble_01','dirty_carpet','wood_floor','rock_face_03','aerial_grass_rock','clay_roof_tiles_02','concrete_floor_worn_001'];
const TILE=[7,3.2,3,4,5,2.6,2.4,4,3,2.4,4,3.5,2.4,14,12,3.2,5];
const loadImg=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('image '+src));i.src=src;});
export const U={uNight:{value:0},uTime:{value:0},uWet:{value:0}};
async function arrays(size,onP){const n=TEX.length,mk=()=>new Uint8Array(size*size*4*n),D=mk(),NN=mk();const cv=document.createElement('canvas');cv.width=cv.height=size;const g=cv.getContext('2d',{willReadFrequently:true});let k=0;
 const imgs=await Promise.all(TEX.flatMap((t,i)=>['d','n'].map(async s=>{const im=await loadImg(`assets/tex/${t}_${s}.webp`);onP&&onP(++k/(n*2));return[im,i,s];})));
 for(const [im,i,s] of imgs){g.drawImage(im,0,0,size,size);(s=='d'?D:NN).set(g.getImageData(0,0,size,size).data,i*size*size*4);}
 const mkT=(d,srgb)=>{const t=new THREE.DataArrayTexture(d,size,size,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t;};
 return[mkT(D,true),mkT(NN,false)];}
function cityMaterial(td,tn){
 const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,metalness:0});
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,{uD:{value:td},uN:{value:tn}});
  s.vertexShader='attribute vec2 uvm;attribute vec4 a1;attribute vec4 a2;varying vec2 vM;flat varying vec4 vA;flat varying vec4 vB;varying vec3 vWp;varying float vUp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvM=uvm;vA=a1;vB=a2;vWp=position;vUp=normal.y;');
  s.fragmentShader=`precision highp sampler2DArray;uniform sampler2DArray uD,uN;uniform float uNight,uTime,uWet;varying vec2 vM;flat varying vec4 vA;flat varying vec4 vB;varying vec3 vWp;varying float vUp;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float gWin=0.,gRough=.85,gMetal=0.,gNs=1.;vec3 gEm=vec3(0.);vec2 gT;
float bx(float x,float w,float a){return smoothstep(-a,a,w-abs(x));}
`+s.fragmentShader
  .replace('#include <map_fragment>',`
 float tl=float[17](${TILE.map(x=>x.toFixed(1)).join()})[int(vA.x+.5)];gT=vM/tl;vec3 tx=texture(uD,vec3(gT,vA.x)).rgb;
 if(vA.x<.5){float big=texture(uD,vec3(gT*.13,0.)).g;tx=mix(vec3(dot(tx,vec3(.33)))*.62,vec3(big*.42),.45);}
 if(vA.x>4.5&&vA.x<7.5)tx=pow(tx,vec3(.8))*1.25;diffuseColor.rgb*=tx;float flag=vB.w;
 if(flag>.5&&flag<2.5){
  vec2 cs=vec2(vA.y,vA.z);vec2 q=vM;float gl=vB.z;float shop=0.;
  if(flag>1.5&&q.y<4.2){cs=vec2(vA.y*2.,4.2);shop=1.;}
  vec2 c=q/cs,id=floor(c),f=fract(c)-.5;vec2 w=fwidth(c)+1e-4;float aa=clamp(1.-max(w.x,w.y)*1.1,0.,1.);
  vec2 hs=shop>.5?vec2(.45,.36):vB.xy*.5;float off=shop>.5?-.06:0.;
  float mk=bx(f.x,hs.x,w.x*.7)*bx(f.y-off,hs.y,w.y*.7);
  float mul=smoothstep(.0,.0+w.x*2.,abs(abs(f.x)-.0)-.012);            // mullion
  float cover=hs.x*hs.y*4.;gWin=mix(cover,mk*mix(1.,mul,.7),aa);
  float fr=(bx(f.x,hs.x+.035,w.x*.7)*bx(f.y-off,hs.y+.03,w.y*.7)-mk)*aa;diffuseColor.rgb*=1.-fr*.45*(1.-gl);
  float r1=h21(id+vA.w*.013),r2=h21(id*1.7+vA.w*.031+7.);
  vec3 glass=mix(vec3(.035,.05,.06),mix(vec3(.05,.09,.12),vec3(.10,.13,.13),fract(vA.w*.37)),gl);
  float blind=step(.72,r2)*(1.-gl)*step(f.y,hs.y)*step(hs.y*(1.-r1*1.6),f.y);glass=mix(glass,vec3(.35,.33,.29),blind*aa*.8);
  diffuseColor.rgb=mix(diffuseColor.rgb*mix(1.,.55,gl),glass,gWin);
  gRough=mix(.85,.07+.05*r1,gWin);gMetal=mix(0.,.25+gl*.55,gWin);gNs=1.-gWin;
  float on=step(shop>.5?.25:.66,r1);float vig=1.-.55*length(f/ (hs+.01))*.6;
  vec3 lc=mix(vec3(1.,.72,.38),vec3(.75,.88,1.),step(.78,r2));if(shop>.5){lc=mix(lc,vec3(1.,.82,.55),.6);vec2 g=vec2(q.x*2.6,q.y*2.1);vec2 gi=floor(g),gf=fract(g);float it=h21(gi+vA.w*.07);float ob=step(.42,it)*step(.12,gf.x)*step(gf.y,.35+it*.5);vec3 oc=mix(vec3(.5,.4,.3),.4+.4*cos(6.28*(it*3.+vec3(0.,.33,.67))),.38);lc*=mix(vec3(.62),oc,ob*.75*step(q.y,2.5))*(.55+.45*smoothstep(.2,3.8,q.y));}
  float furn=.65+.35*step(f.y,-hs.y*.2+r2*.2)*0.+.35*smoothstep(-.4,.4,f.y);
  gEm=lc*mix(.32*cover,on*mk*vig*furn,aa)*(shop>.5?1.25:.95)*uNight;
 }else if(flag>2.5&&flag<5.5){
  float u=vM.x,v=vM.y,e=fwidth(u)+.01,ev=fwidth(v)+.01,ln=0.,yl=0.;float len=vA.y;
  float vv=min(v,len-v);
  if(flag<3.5){float inb=step(6.2,vv);yl=(bx(abs(u)-.22,.07,e))*inb;float dash=bx(fract(v/9.)-.5,.17,ev/9.);ln=bx(abs(u)-4.4,.07,e)*dash*inb;
   ln=max(ln,bx(vv-5.2,.24,ev)*step(.3,sign(len*.5-v)*-u)*step(abs(u),8.7));
   ln=max(ln,bx(vv-2.6,1.3,ev)*bx(fract(u/1.15)-.5,.27,e/1.15)*step(abs(u),8.6));}
  if(flag>4.5){yl=bx(abs(u)-.16,.06,e);ln=bx(abs(u)-5.3,.07,e);}
  float wear=.55+.45*texture(uD,vec3(gT*2.3,1.)).r;
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78),ln*wear*.85);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75,.5,.08),yl*wear*.9);
  float trk=exp(-pow(abs(abs(abs(u)-4.4)-2.)-.85,2.)*6.);diffuseColor.rgb*=1.-.12*trk;
 }
 if(vA.x>9.5&&vA.x<10.5&&gWin<.1){gRough=.42;}if(vA.x>11.5&&vA.x<12.5)gRough=.45;
 if(vUp>.6){float pud=smoothstep(.35,.7,texture(uD,vec3(vM*.031,7.)).r+.2);float wt=uWet*(.55+.45*pud);diffuseColor.rgb*=1.-.45*wt;gRough=mix(gRough,.12,wt);gNs*=1.-.75*wt;}
`)
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=gRough;').replace('#include <metalnessmap_fragment>','float metalnessFactor=gMetal;')
  .replace('#include <normal_fragment_maps>',`{vec3 nm=texture(uN,vec3(gT,vA.x)).xyz*2.-1.;nm.xy*=.9*gNs;vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec2 s0=dFdx(gT),s1=dFdy(gT);vec3 q1p=cross(q1,normal),q0p=cross(normal,q0);vec3 T=q1p*s0.x+q0p*s1.x,B=q1p*s0.y+q0p*s1.y;float dt=max(dot(T,T),dot(B,B));float sc=dt==0.?0.:inversesqrt(dt);normal=normalize(T*(nm.x*sc)+B*(nm.y*sc)+normal*nm.z);}`)
  .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=gEm;');};
 return m;}
export class GB{ // static geometry builder in metres
 constructor(){this.p=[];this.n=[];this.u=[];this.c=[];this.a=[];this.b=[];this.i=[];}
 vert(x,y,z,n,u,v,c,a,b){this.p.push(x,y,z);this.n.push(...n);this.u.push(u,v);this.c.push(...c);this.a.push(...a);this.b.push(...b);return this.p.length/3-1;}
 quad(P,n,uv,c,a,b){const s=this.p.length/3;for(let k=0;k<4;k++)this.vert(P[k][0],P[k][1],P[k][2],n,uv[k][0],uv[k][1],c,a,b);this.i.push(s,s+1,s+2,s,s+2,s+3);}
 tri(P,n,uv,c,a,b){const s=this.p.length/3;for(let k=0;k<3;k++)this.vert(...P[k],n,uv[k][0],uv[k][1],c,a,b);this.i.push(s,s+1,s+2);}
 top(x0,x1,z0,z1,y,layer,c=[1,1,1]){this.quad([[x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0]],[0,1,0],[[x0,-z1],[x1,-z1],[x1,-z0],[x0,-z0]],c,[layer,1,1,0],[0,0,0,0]);}
 bottom(x0,x1,z0,z1,y,layer,c=[1,1,1]){this.quad([[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]],[0,-1,0],[[x0,z0],[x1,z0],[x1,z1],[x0,z1]],c,[layer,1,1,0],[0,0,0,0]);}
 walls(x0,x1,z0,z1,y0,y1,layer,c=[1,1,1],w){ // w: {ww,fh,rw,rh,gl,seed,flag}
  const h=y1-y0;const f=(P,n,len)=>{let a=[layer,1,1,0],b=[0,0,0,0];if(w){const k=Math.max(1,Math.round(len/w.ww)),fk=Math.max(1,Math.round((w.flag==2?h-4.2:h)/w.fh));a=[layer,len/k,h/Math.max(1,Math.round(h/w.fh)),w.seed%997+n[0]*3+n[2]*5];b=[w.rw,w.rh,w.gl,w.flag||1];}
   this.quad(P,n,[[0,0],[len,0],[len,h],[0,h]],c,a,b);};
  f([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],[0,0,1],x1-x0);f([[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]],[0,0,-1],x1-x0);
  f([[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]],[1,0,0],z1-z0);f([[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]],[-1,0,0],z1-z0);}
 box(x0,x1,z0,z1,y0,y1,layer,c,w){this.walls(x0,x1,z0,z1,y0,y1,layer,c,w);this.top(x0,x1,z0,z1,y1,layer,c);}
 geo(){const g=new THREE.BufferGeometry();const F=(n,a,s)=>g.setAttribute(n,new THREE.Float32BufferAttribute(a,s));F('position',this.p,3);F('normal',this.n,3);F('uvm',this.u,2);F('color',this.c,3);F('a1',this.a,4);F('a2',this.b,4);g.setIndex(this.p.length/3>65535?new THREE.Uint32BufferAttribute(this.i,1):this.i);g.computeBoundingSphere();return g;}
}
const rgb=h=>{const c=new THREE.Color(h);return[c.r,c.g,c.b];};
const cvs=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;};
// ---- simple merged coloured geometry for props
export function parts(list){const p=[],n=[],c=[],u=[],ix=[];for(const [g0,col,m,uvs] of list){let g=g0.index?g0:g0;const P=g.attributes.position,NN=g.attributes.normal,UV=g.attributes.uv;const M=m||new THREE.Matrix4(),NM=new THREE.Matrix3().getNormalMatrix(M),v=new THREE.Vector3,k=rgb(col),b=p.length/3;for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(M);p.push(v.x,v.y,v.z);v.fromBufferAttribute(NN,i).applyMatrix3(NM).normalize();n.push(v.x,v.y,v.z);c.push(...k);u.push(UV?UV.getX(i):0,UV?UV.getY(i):0);}if(g.index)for(let i=0;i<g.index.count;i++)ix.push(b+g.index.getX(i));else for(let i=0;i<P.count;i++)ix.push(b+i);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);return g;}
export const T4=(x,y,z,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(sx,sy,sz));
export const Bx=(x,y,z)=>new THREE.BoxGeometry(x,y,z),Cy=(a,b,h,s=10)=>new THREE.CylinderGeometry(a,b,h,s),Sp=(r,a=12,b=8)=>new THREE.SphereGeometry(r,a,b);
const ADS=[['SLURP','the last soda you\'ll need','#e63946','#fff'],['VOLTRA','electric. obviously.','#0b132b','#5bc0be'],['NIMBUS AIR','fly like you mean it','#1d3557','#a8dadc'],['BIG RIG BURGER','2 lbs. zero regrets.','#ffb703','#5a1807'],['LUMEN BANK','trust us','#2d6a4f','#d8f3dc'],['KOZMO FM','98.7 all night','#7b2cbf','#ffd6ff'],['PALMETTO','sunscreen & lawsuits','#f77f00','#fff'],['HUSH MOTEL','by the hour. by the sea.','#14213d','#fca311']];
export async function buildWorld(C,scene,q,onP){
 const root=new THREE.Group();scene.add(root);const [td,tn]=await arrays(q.tex,onP);const mat=cityMaterial(td,tn);const r=rng(5);const out={root,mat,breaks:[]};
 const chunks=new Map();const CH=200;const gb=(x,z)=>{const k=Math.floor((x+1200)/CH)+','+Math.floor((z+1200)/CH);let g=chunks.get(k);if(!g)chunks.set(k,g=new GB());return g;};
 // ---- roads
 for(const e of C.edges){if(e.dx<0||e.dz<0)continue;const a=C.nodes[e.a];const len=e.len-2*R,g=gb(a.x+e.dx*50,a.z+e.dz*50),A=[0,len,0,0],B=[0,0,0,3];
  if(e.dx)g.quad([[a.x+R,0,a.z+R],[a.x+R+len,0,a.z+R],[a.x+R+len,0,a.z-R],[a.x+R,0,a.z-R]],[0,1,0],[[-R,0],[-R,len],[R,len],[R,0]],[1,1,1],A,B);
  else g.quad([[a.x-R,0,a.z+R+len],[a.x+R,0,a.z+R+len],[a.x+R,0,a.z+R],[a.x-R,0,a.z+R]],[0,1,0],[[-R,len],[R,len],[R,0],[-R,0]],[1,1,1],A,B);}
 for(const n of C.nodes)if(!n.gone)gb(n.x,n.z).top(n.x-R,n.x+R,n.z-R,n.z+R,0,L.asphalt);
 // close the T-gaps where merged blocks swallow a road
 // ---- blocks
 const kerb=[.78,.77,.75];for(const l of C.lots){const g=gb(l.X0+1,l.Z0+1);g.walls(l.X0,l.X1,l.Z0,l.Z1,-.1,.14,L.concrete,kerb);
  g.top(l.X0,l.X1,l.Z0,l.z0,.14,L.walk);g.top(l.X0,l.X1,l.z1,l.Z1,.14,L.walk);g.top(l.X0,l.x0,l.z0,l.z1,.14,L.walk);g.top(l.x1,l.X1,l.z0,l.z1,.14,L.walk);
  g.top(l.x0,l.x1,l.z0,l.z1,.14,l.floor,l.floor==L.grass?[.8,.95,.7]:l.floor==L.walk?[.8,.8,.82]:[1,1,1]);
  if(l.t=='M'||l.t=='B')g.top(l.x0,l.x1,(l.z0+l.z1)/2-6,(l.z0+l.z1)/2+6,.16,L.asphalt);}
 for(const f of C.flats)gb(f.x0,f.z0).top(f.x0,f.x1,f.z0,f.z1,.165,f.layer,f.layer==L.floor?[.8,.8,.8]:[1,1,1]);
 for(const s of [-1,1]){const e=s>0?HALF+R:-HALF-R;} // coast strips are part of the shore mesh below
 // ---- buildings
 const glow=[];const strip=(x0,x1,y0,y1,z0,z1,col)=>glow.push([Bx(Math.max(.12,x1-x0),Math.max(.12,y1-y0),Math.max(.12,z1-z0)),col,T4((x0+x1)/2,(y0+y1)/2,(z0+z1)/2)]);
 const NEON=['#ff2e88','#19e3ff','#ffb300','#9d4dff','#2bff9b','#ff5533'];
 const signs=[];const roofU=[];
 for(const b of C.buildings){const g=gb((b.x0+b.x1)/2,(b.z0+b.z1)/2),col=rgb(b.col),y1=b.y0+b.h;const w={...b,flag:b.ground&&b.y0==0?2:1};g.walls(b.x0,b.x1,b.z0,b.z1,b.y0+(b.y0?0:.1),y1,b.layer,col,w);
  const cx=(b.x0+b.x1)/2,cz=(b.z0+b.z1)/2,wx=b.x1-b.x0,wz=b.z1-b.z0;
  if(b.gable){const o=.6,h=b.gable,along=wx>wz;const X0=b.x0-o,X1=b.x1+o,Z0=b.z0-o,Z1=b.z1+o,y=y1-.05;const la=b.kind=='shed'?L.corr:L.tiles,cc=b.kind=='shed'?[.7,.72,.74]:pick([[1,.92,.85],[.6,.6,.65],[.8,.65,.55]],r);const A=[la,1,1,0],Z=[0,0,0,0];
   if(along){const s=Math.hypot(h,wz/2+o),ny=(wz/2+o)/s,nz=h/s;g.quad([[X0,y,Z1],[X1,y,Z1],[X1,y+h,cz],[X0,y+h,cz]],[0,ny,nz],[[X0,0],[X1,0],[X1,s],[X0,s]],cc,A,Z);g.quad([[X1,y,Z0],[X0,y,Z0],[X0,y+h,cz],[X1,y+h,cz]],[0,ny,-nz],[[-X1,0],[-X0,0],[-X0,s],[-X1,s]],cc,A,Z);
    for(const [x,s2] of [[b.x1,1],[b.x0,-1]])g.tri(s2>0?[[x,y1,b.z1],[x,y1,b.z0],[x,y1+h*.93,cz]]:[[x,y1,b.z0],[x,y1,b.z1],[x,y1+h*.93,cz]],[s2,0,0],[[0,0],[wz,0],[wz/2,h]],col,[b.layer,1,1,0],Z);g.bottom(X0,X1,Z0,Z1,y-.02,la,cc);}
   else{const s=Math.hypot(h,wx/2+o),ny=(wx/2+o)/s,nx=h/s;g.quad([[X1,y,Z1],[X1,y,Z0],[cx,y+h,Z0],[cx,y+h,Z1]],[nx,ny,0],[[-Z1,0],[-Z0,0],[-Z0,s],[-Z1,s]],cc,A,Z);g.quad([[X0,y,Z0],[X0,y,Z1],[cx,y+h,Z1],[cx,y+h,Z0]],[-nx,ny,0],[[Z0,0],[Z1,0],[Z1,s],[Z0,s]],cc,A,Z);
    for(const [z,s2] of [[b.z1,1],[b.z0,-1]])g.tri(s2>0?[[b.x0,y1,z],[b.x1,y1,z],[cx,y1+h*.93,z]]:[[b.x1,y1,z],[b.x0,y1,z],[cx,y1+h*.93,z]],[0,0,s2],[[0,0],[wx,0],[wx/2,h]],col,[b.layer,1,1,0],Z);g.bottom(X0,X1,Z0,Z1,y-.02,la,cc);}
   if(b.kind=='house'){const s=b.face=='s'?1:-1,z=s>0?b.z1:b.z0;const door=pick([[.35,.12,.08],[.1,.2,.3],[.15,.25,.15],[.5,.5,.48]],r);g.box(cx-2.2,cx-1,Math.min(z,z+s*.08),Math.max(z,z+s*.08),.14,2.4,L.wood,door);g.box(cx-3,cx-.2,Math.min(z,z+s*1.6),Math.max(z,z+s*1.6),.14,.3,L.concrete,[1,1,1]);g.box(cx-3,cx-.2,Math.min(z,z+s*1.6),Math.max(z,z+s*1.6),2.75,2.95,L.tiles,cc);g.bottom(cx-3,cx-.2,Math.min(z,z+s*1.6),Math.max(z,z+s*1.6),2.75,L.wood);for(const px of [cx-2.9,cx-.4])g.walls(px,px+.14,z+s*1.5-.07,z+s*1.5+.07,.3,2.75,L.wood,[1,1,1]);
    g.box(b.x1-3.6,b.x1-.6,Math.min(z,z+s*.06),Math.max(z,z+s*.06),.14,2.5,L.corr,[1,1,1]);g.box(b.x0+1,b.x0+1.8,cz+1,cz+1.8,y1,y1+h+.8,L.brick,[.9,.8,.75]);}
   continue;}
  // flat roof with parapet
  g.top(b.x0,b.x1,b.z0,b.z1,y1-.5,L.roof,[.75,.75,.77]);{const t=.35,Y=y1+.12,pc=col.map(v=>v*.9);const la=b.gl>.5?L.concrete:b.layer;for(const [a,c2,d,e] of [[b.x0-.08,b.x1+.08,b.z0-.08,b.z0+t],[b.x0-.08,b.x1+.08,b.z1-t,b.z1+.08],[b.x0-.08,b.x0+t,b.z0,b.z1],[b.x1-t,b.x1+.08,b.z0,b.z1]])g.box(a,c2,d,e,y1-.55,Y,la,pc);}
  if(b.top){const k=1+Math.floor(r()*3);for(let i=0;i<k;i++){const sx=rand(1.5,Math.min(5,wx/4),r),sz=rand(1.5,Math.min(4,wz/4),r),x=rand(b.x0+sx+1,b.x1-sx-1,r),z=rand(b.z0+sz+1,b.z1-sz-1,r);g.box(x-sx,x+sx,z-sz,z+sz,y1-.5,y1+rand(1.2,3.4,r),r()<.5?L.corr:L.concrete,[.7,.72,.74]);}
   if(b.kind=='mid'&&r()<.25){const x=cx+rand(-4,4,r),z=cz;roofU.push([Cy(1.6,1.6,3,12),'#6b4a35',T4(x,y1+3.4,z)],[new THREE.ConeGeometry(1.8,1.1,12),'#3a3a3a',T4(x,y1+5.4,z)]);for(const [a,c2] of [[1,1],[1,-1],[-1,1],[-1,-1]])roofU.push([Bx(.14,2.5,.14),'#444',T4(x+a,y1+.8,z+c2)]);}
   if(b.kind=='tower'&&y1>90){const h=rand(10,26,r);roofU.push([Cy(.12,.4,h,6),'#999',T4(cx,y1+h/2,cz)]);strip(cx-.25,cx+.25,y1+h,y1+h+.5,cz-.25,cz+.25,'#ff2020');}}
  if(b.kind=='tower'&&b.gl>.8&&r()<.45){const c=pick(['#7fd4ff','#ffffff','#ffd49a','#9d8bff'],r);strip(b.x0-.12,b.x1+.12,y1-.2,y1+.1,b.z1+.05,b.z1+.15,c);strip(b.x0-.12,b.x1+.12,y1-.2,y1+.1,b.z0-.15,b.z0-.05,c);strip(b.x0-.15,b.x0-.05,y1-.2,y1+.1,b.z0,b.z1,c);strip(b.x1+.05,b.x1+.15,y1-.2,y1+.1,b.z0,b.z1,c);}
  if(b.neon&&!b.poi){const c=pick(NEON,r),s=b.face=='n'?-1:1,z=(s>0?b.z1:b.z0)+s*.15;for(let y=5;y<y1;y+=b.kind=='tower'?14:7)strip(b.x0,b.x1,y,y+.18,z-.06,z+.06,c);strip(b.x0,b.x0+.18,4.6,y1,z-.06,z+.06,c);strip(b.x1-.18,b.x1,4.6,y1,z-.06,z+.06,c);}
  if(b.awning){const s=b.face=='n'?-1:1,z=s>0?b.z1:b.z0,c=rgb(pick(['#a63232','#2d6a4f','#1d4e89','#c98a1b','#333','#7a3b69'],r));const x0=b.x0+1.5,x1=b.x1-1.5;const P=s>0?[[x0,2.75,z+1.5],[x1,2.75,z+1.5],[x1,3.5,z],[x0,3.5,z]]:[[x1,2.75,z-1.5],[x0,2.75,z-1.5],[x0,3.5,z],[x1,3.5,z]];const nn=[0,.89,.45*s];g.quad(P,nn,[[0,0],[wx,0],[wx,1.6],[0,1.6]],c,[L.stucco,1,1,0],[0,0,0,0]);g.quad([P[3],P[2],P[1],P[0]],[0,-.89,-.45*s],[[0,0],[wx,0],[wx,1.6],[0,1.6]],c.map(v=>v*.5),[L.stucco,1,1,0],[0,0,0,0]);}
  if(b.poi){const p=b.poi,s=p.side=='s'?1:-1,z=(s>0?b.z1:b.z0)+s*.35;const big=b.kind=='casino',wd=big?52:Math.min(wx-3,p.sign.length*1.05+3),ht=big?6.5:2.1;signs.push({text:p.sign,x:cx,y:big?12.4:5.5,z,s,w:wd,h:ht,col:p.col,poi:1});
   g.box(cx-2.2,cx+2.2,Math.min(z,z-s*.4),Math.max(z,z-s*.4),.14,3.1,L.concrete,[.18,.18,.2]);strip(cx-2.2,cx+2.2,3.1,3.22,z+s*.05-.06,z+s*.05+.06,p.col);
   if(big)for(let y=2;y<16;y+=2.4){const c=NEON[Math.round(y)%6];strip(b.x0,cx-28,y,y+.2,z-.05,z+.1,c);strip(cx+28,b.x1,y,y+.2,z-.05,z+.1,c);}}
  else if((b.kind=='mid'||b.kind=='podium')&&r()<.22){const s=b.face=='n'?-1:1,a=Math.floor(r()*ADS.length);const w2=Math.min(12,wx-4);if(b.kind=='mid'&&y1>12)signs.push({ad:a,x:cx,y:y1+2.4,z:(s>0?b.z1-1.2:b.z0+1.2),s,w:w2,h:w2*.45,back:1});}}
 // containers / dumpsters / fences / crane
 const deco=[...roofU];
 for(const p of C.props){const g=gb(p.x,p.z);if(p.type=='container'){const y=(p.y||0)+.14,l=3*(p.sx||1),c=rgb(p.col);g.box(p.x-l,p.x+l,p.z-1.2,p.z+1.2,y,y+2.55,L.corr,c);}
  if(p.type=='dumpster')deco.push([Bx(2.2,1.2,1.3),'#2f5d46',T4(p.x,.75,p.z)],[Bx(2.25,.08,1.35),'#1c1f1e',T4(p.x,1.38,p.z,.05)]);
  if(p.type=='fence')g.box(p.x-p.len/2,p.x+p.len/2,p.z-.05,p.z+.05,.14,1.75,L.wood,[.75,.62,.5]);
  if(p.type=='pool'){g.box(p.x-3.6,p.x+3.6,p.z-2.3,p.z+2.3,.14,.24,L.concrete,[1,1,1]);deco.push([Bx(6.4,.04,3.8),'#1fb6d9',T4(p.x,.25,p.z)]);}
  if(p.type=='crane'){for(const dx of [-8,8])for(const dz of [-7,7])deco.push([Bx(1,32,1),'#d9822b',T4(p.x+dx,16,p.z+dz)]);deco.push([Bx(1.6,2.4,60),'#d9822b',T4(p.x-8,33,p.z,0,Math.PI/2)],[Bx(1.6,2.4,60),'#d9822b',T4(p.x+8,33,p.z,0,Math.PI/2)],[Bx(18,1.4,1.4),'#d9822b',T4(p.x,31,p.z-7)],[Bx(18,1.4,1.4),'#d9822b',T4(p.x,31,p.z+7)],[Bx(4,3,4),'#ddd',T4(p.x-12,30,p.z)]);}
  if(p.type=='fountain'){deco.push([Cy(5,5.2,.7,28),'#cfc8ba',T4(p.x,.45,p.z)],[Cy(4.6,4.6,.05,28),'#2a8fb0',T4(p.x,.83,p.z)],[Cy(1,1.4,2,14),'#cfc8ba',T4(p.x,1.5,p.z)],[Cy(2,.6,.5,18),'#cfc8ba',T4(p.x,2.7,p.z)],[Sp(.5),'#cfc8ba',T4(p.x,3.3,p.z)]);}
  if(p.type=='parasol')deco.push([Cy(.04,.04,2.4,5),'#eee',T4(p.x,1,p.z)],[new THREE.ConeGeometry(1.6,.6,10),p.col,T4(p.x,2.3,p.z)],[Bx(.7,.1,1.9),'#e8e2d0',T4(p.x+1.4,.2,p.z)]);}
 // ramps and pier
 for(const p of C.plats){if(p.pier){const g=gb(p.x0,p.z0);g.box(p.x0,p.x1,p.z0,p.z1,p.y0-.4,p.y0,L.wood,[.9,.8,.7]);for(let z=p.z0+6;z<p.z1;z+=12)for(const x of [p.x0+1,p.x1-1])deco.push([Cy(.3,.3,9,7),'#5d4a3a',T4(x,p.y0-4.8,z)]);
   for(const x of [p.x0,p.x1])deco.push([Bx(.08,.08,p.z1-p.z0),'#ddd',T4(x,p.y0+1.05,(p.z0+p.z1)/2)]);continue;}
  const g=gb(p.x0,p.z0),y0=Math.max(p.y0,.02),y1=p.y1,wh=[.92,.6,.25],A=[L.wood,1,1,0],Z=[0,0,0,0],d=Math.hypot(p.x1-p.x0,y1-y0),nx=-(y1-y0)/d,ny=(p.x1-p.x0)/d;const b0=0;
  g.quad([[p.x0,y0,p.z1],[p.x1,y1,p.z1],[p.x1,y1,p.z0],[p.x0,y0,p.z0]],[nx,ny,0],[[0,0],[d,0],[d,p.z1-p.z0],[0,p.z1-p.z0]],wh,A,Z);
  g.quad([[p.x0,b0,p.z1],[p.x1,b0,p.z1],[p.x1,y1,p.z1],[p.x0,y0,p.z1]],[0,0,1],[[0,0],[d,0],[d,y1],[0,y0]],wh,A,Z);g.quad([[p.x1,b0,p.z0],[p.x0,b0,p.z0],[p.x0,y0,p.z0],[p.x1,y1,p.z0]],[0,0,-1],[[d,0],[0,0],[0,y0],[d,y1]],wh,A,Z);
  if(y1>.1)g.quad([[p.x1,b0,p.z1],[p.x1,b0,p.z0],[p.x1,y1,p.z0],[p.x1,y1,p.z1]],[1,0,0],[[0,0],[4,0],[4,y1],[0,y1]],wh,A,Z);if(p.y0>.1)g.quad([[p.x0,b0,p.z0],[p.x0,b0,p.z1],[p.x0,p.y0,p.z1],[p.x0,p.y0,p.z0]],[-1,0,0],[[0,0],[4,0],[4,2],[0,2]],wh,A,Z);}
 // ---- hills, shore, canyon road
 {const H=C.hill,ST=1;for(let cz=0;cz<H.HD-1;cz+=40)for(let cx=0;cx<H.HW-1;cx+=61){const g=new GB();const W=Math.min(61,H.HW-1-cx),D=Math.min(40,H.HD-1-cz);const hh=(i,j)=>H.hg[clamp(j,0,H.HD-1)*H.HW+clamp(i,0,H.HW-1)];
   for(let j=0;j<=D;j++)for(let i=0;i<=W;i++){const I=cx+i,J=cz+j,x=H.HX0+I*H.HS,z=H.HZ0+J*H.HS;let y=hh(I,J);const nx=hh(I-1,J)-hh(I+1,J),nz=hh(I,J-1)-hh(I,J+1),l=Math.hypot(nx,2*H.HS,nz);const [d]=C.nearRoad(x,z);if(d<8)y-=.5;if(z>-512)y=-.4;const steep=1-2*H.HS/l;g.vert(x,y,z,[nx/l,2*H.HS/l,nz/l],x,z,steep>.16?[.85,.78,.7]:[.72,.86,.55],[steep>.16?L.cliff:L.hill,1,1,0],[0,0,0,0]);}
   for(let j=0;j<D;j++)for(let i=0;i<W;i++){const a=j*(W+1)+i;g.i.push(a,a+W+1,a+1,a+1,a+W+1,a+W+2);}
   const m=new THREE.Mesh(g.geo(),mat);m.receiveShadow=true;root.add(m);}
  const g=new GB(),RD=C.road;let prev=null;const pts=[];for(let i=0;i<RD.length-1;i++){const a=RD[i],b=RD[i+1],n=3;for(let k=0;k<n;k++)pts.push({x:lerp(a.x,b.x,k/n),z:lerp(a.z,b.z,k/n),s:lerp(a.s,b.s,k/n)});}pts.push(RD.at(-1));const tot=RD.at(-1).s;
  for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-2)],b=pts[Math.min(pts.length-1,i+2)];let dx=b.x-a.x,dz=b.z-a.z;const l=Math.hypot(dx,dz);dx/=l;dz/=l;const p=pts[i];const row=[];for(let k=-3;k<=3;k++){const o=k*2.1,x=p.x-dz*o,z=p.z+dx*o;row.push(g.vert(x,Math.max(0,C.base(x,Math.min(z,-509.5)))+.06,z,[0,1,0],o,p.s,[1,1,1],[L.asphalt,tot,0,0],[0,0,0,5]));}if(prev)for(let k=0;k<6;k++)g.i.push(prev[k],prev[k+1],row[k],row[k],prev[k+1],row[k+1]);prev=row;
   if(i%14==7)for(const s of [-1,1]){const o=s*6.9,x=p.x-dz*o,z=p.z+dx*o;deco.push([Bx(.1,.9,.1),'#e8e8e8',T4(x,C.base(x,z)+.4,z)]);}}
  const m=new THREE.Mesh(g.geo(),mat);m.receiveShadow=true;root.add(m);}
 {const shore=(x0,x1,z0,z1,st)=>{const g=new GB(),W=Math.round((x1-x0)/st),D=Math.round((z1-z0)/st);const f=(x,z)=>{const e=.5,xi=clamp(x,-1200,HALF+R),zi=z;let y=C.base(x>HALF+R?HALF+R:x,Math.max(z,-508.5));return y;};for(let j=0;j<=D;j++)for(let i=0;i<=W;i++){const x=x0+i*st,z=z0+j*st;const y=f(x,z)-((Math.abs(x)<=HALF+R&&Math.abs(z)<=HALF+R)?.3:0);const nx=(f(x-1,z)-f(x+1,z))/2,nz=(f(x,z-1)-f(x,z+1))/2,l=Math.hypot(nx,1,nz);const wet=y<SEA+.9?.72:1;g.vert(x,y,z,[nx/l,1/l,nz/l],x,-z,[wet,wet,wet],[L.sand,1,1,0],[0,0,0,0]);}for(let j=0;j<D;j++)for(let i=0;i<W;i++){const a=j*(W+1)+i;g.i.push(a,a+W+1,a+1,a+1,a+W+1,a+W+2);}const m=new THREE.Mesh(g.geo(),mat);m.receiveShadow=true;root.add(m);};
  shore(-690,560,505,690,5);shore(-690,-505,-560,505,5);
  const g=gb(530,0);for(let z=-509;z<509;z+=101.8){g.box(HALF+R,HALF+62,z,z+101.8,-8,.14,L.concrete,[.8,.8,.8]);}for(let z=-480;z<500;z+=30)deco.push([Cy(.3,.4,.9,8),'#333',T4(HALF+60,.5,z)]);
  // boardwalk along the beach
  const g2=gb(0,515);for(let x=-500;x<500;x+=100)gb(x+1,511).top(x,x+100,509,515,.1,L.wood,[.95,.85,.72]);}
 for(const g of chunks.values()){if(!g.p.length)continue;const m=new THREE.Mesh(g.geo(),mat);m.castShadow=m.receiveShadow=true;root.add(m);}
 // ---- instanced props
 const std=(o={})=>new THREE.MeshStandardMaterial({vertexColors:true,roughness:.7,...o});const propMat=std(),metal=std({roughness:.45,metalness:.4});
 {const byCh=new Map();for(const d of deco){const e=d[2].elements,k=Math.floor(e[12]/250)+','+Math.floor(e[14]/250);(byCh.get(k)||byCh.set(k,[]).get(k)).push(d);}for(const l of byCh.values()){const m=new THREE.Mesh(parts(l),propMat);m.castShadow=m.receiveShadow=true;root.add(m);}}
 const glowMat=new THREE.MeshBasicMaterial({vertexColors:true});glowMat.onBeforeCompile=s=>{s.uniforms.uNight=U.uNight;s.fragmentShader='uniform float uNight;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=.55+uNight*2.2;');};
 if(glow.length)root.add(new THREE.Mesh(parts(glow),glowMat));out.glowMat=glowMat;
 const leaf=cvs(256,256,(g,w)=>{g.clearRect(0,0,w,w);const q=rng(3);for(let i=0;i<620;i++){const a=q()*6.28,d=Math.sqrt(q())*114,x=w/2+Math.cos(a)*d,y=w/2+Math.sin(a)*d;g.save();g.translate(x,y);g.rotate(q()*6.28);const l=60+q()*70;g.fillStyle=`rgb(${l*.62|0},${l*1.12|0},${l*.38|0})`;g.beginPath();g.ellipse(0,0,3+q()*2.4,7+q()*4,0,0,7);g.fill();g.restore();}});
 const frond=cvs(128,512,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='#6d7f3a';g.lineWidth=5;g.beginPath();g.moveTo(w/2,0);g.lineTo(w/2,h);g.stroke();for(let y=8;y<h-6;y+=7){const f=y/h,l=(w/2-4)*Math.sin(Math.PI*Math.pow(1-f,.55)*.92+.12);for(const s of [-1,1]){g.strokeStyle=`rgb(${60+Math.random()*30|0},${105+Math.random()*40|0},${42})`;g.lineWidth=4.5;g.beginPath();g.moveTo(w/2,y);g.lineTo(w/2+s*l,y-18);g.stroke();}}});
 const inst=(geo,ms,list,f,cast=true,sz=250)=>{const by=new Map();for(const p of list){const k=Math.floor(p.x/sz)+','+Math.floor(p.z/sz);(by.get(k)||by.set(k,[]).get(k)).push(p);}const res=[];for(const l of by.values()){const im=new THREE.InstancedMesh(geo,ms,l.length);l.forEach((p,i)=>{const m=f(p);im.setMatrixAt(i,m);(p.inst||=[]).push([im,i,m]);});im.castShadow=cast;im.receiveShadow=true;im.computeBoundingSphere();root.add(im);res.push(im);}return res;};
 const place=p=>T4(p.x,p.y??.14,p.z,0,p.rot,0,p.s);const of=t=>C.props.filter(p=>p.type==t);
 {const q=rng(9),trunk=parts([[Cy(.09,.2,3.2,7),'#5b4636',T4(0,1.6,0)],[Cy(.04,.09,1.8,5),'#5b4636',T4(.4,3.4,.1,0,0,-.5)],[Cy(.04,.09,1.8,5),'#5b4636',T4(-.35,3.5,-.2,.3,0,.45)]]);
  const cards=[];const P=[],Nn=[],Uu=[],I=[];for(let k=0;k<22;k++){const a=k*2.4,h=q(),rr=1.75*Math.sqrt(1-Math.pow(h*1.7-.85,2)),cx=Math.cos(a)*rr*.72,cz=Math.sin(a)*rr*.72,cy=3.2+h*2.5,s=1.15+q()*.5;const M=T4(cx,cy,cz,q()*3,q()*6,q()*3);const b=P.length/3;for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const v=new THREE.Vector3(x*s,y*s,0).applyMatrix4(M);P.push(v.x,v.y,v.z);const n=v.clone().sub(new THREE.Vector3(0,3.9,0)).normalize();n.y=n.y*.7+.35;n.normalize();Nn.push(n.x,n.y,n.z);Uu.push((x+1)/2,(y+1)/2);}I.push(b,b+1,b+2,b,b+2,b+3);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(Nn,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(Uu,2));g.setIndex(I);
  const flat=m=>{m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;','float faceDirection = 1.0;').replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;');};return m;};
  const lm=flat(new THREE.MeshStandardMaterial({map:leaf,alphaTest:.45,side:THREE.DoubleSide,roughness:.9}));const tr=of('tree');inst(trunk,propMat,tr,place);inst(g,lm,tr,place);
  const pt=[];for(let k=0;k<7;k++)pt.push([Cy(.13-.006*k,.15-.006*k,1.08,7),k%2?'#8a7760':'#7a6852',T4(.035*k*k*.5,.5+k*1.02,0,0,0,-.035*k)]);const topX=.035*36*.5+.1;
  const PP=[],PN=[],PU=[],PI=[];for(let k=0;k<13;k++){const a=k*2.399,lift=.55-(k%4)*.3,len=2.9;const ca=Math.cos(a),sa=Math.sin(a);let x=0,y=0,an=lift;const b=PP.length/3;for(let s=0;s<=5;s++){const w=.62;for(const e of [-1,1]){PP.push(topX+ca*x-sa*w*e,7.2+y-Math.abs(e)*.05,sa*x+ca*w*e);PN.push(ca*.25,.95,sa*.25);PU.push((e+1)/2,1-s/5);}x+=Math.cos(an)*len/5;y+=Math.sin(an)*len/5;an-=.36;}for(let s=0;s<5;s++){const o=b+s*2;PI.push(o,o+1,o+2,o+2,o+1,o+3);}}
  const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.Float32BufferAttribute(PP,3));pg.setAttribute('normal',new THREE.Float32BufferAttribute(PN,3));pg.setAttribute('uv',new THREE.Float32BufferAttribute(PU,2));pg.setIndex(PI);const pm=flat(new THREE.MeshStandardMaterial({map:frond,alphaTest:.35,side:THREE.DoubleSide,roughness:.8}));
  const pa=of('palm');for(const p of pa)p.y=p.z>509||p.x<-509?C.base(p.x,p.z)-.1:.14;inst(parts(pt),propMat,pa,place);inst(pg,pm,pa,place);}
 {const lamp=parts([[Cy(.06,.1,7,8),'#3c4246',T4(0,3.5,0)],[Cy(.045,.05,2.4,6),'#3c4246',T4(0,7.1,1.1,Math.PI/2-.12)],[Bx(.34,.14,.8),'#2c3134',T4(0,7.24,2.4)],[Cy(.16,.2,.5,8),'#2c3134',T4(0,.25,0)]]);const L2=of('lamp');inst(lamp,metal,L2,place);
  const hm=new THREE.MeshBasicMaterial({color:'#ffd9a0'});hm.onBeforeCompile=s=>{s.uniforms.uNight=U.uNight;s.fragmentShader='uniform float uNight;\n'+s.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb*=.25+uNight*4.;');};inst(parts([[Bx(.26,.04,.66),'#fff',T4(0,7.16,2.4)]]),hm,L2,place,false);
  const pool=cvs(128,128,(g,w)=>{const G=g.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);G.addColorStop(0,'rgba(255,205,140,1)');G.addColorStop(.35,'rgba(255,190,120,.45)');G.addColorStop(1,'rgba(255,180,100,0)');g.fillStyle=G;g.fillRect(0,0,w,w);});
  const pmt=new THREE.MeshBasicMaterial({map:pool,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,fog:false});out.poolMat=pmt;pmt.onBeforeRender=()=>{};pmt.onBeforeCompile=s=>{s.uniforms.uNight=U.uNight;s.fragmentShader='uniform float uNight;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb*=uNight*.55;');};const pq=new THREE.PlaneGeometry(17,17);pq.rotateX(-Math.PI/2);pq.translate(0,.045,2.4);out.pools=inst(pq,pmt,L2,place,false);out.poolTex=pool;
  inst(parts([[Cy(.13,.15,.55,10),'#b3261e',T4(0,.3,0)],[Sp(.14,10,6),'#b3261e',T4(0,.6,0)],[Cy(.06,.06,.42,8),'#d8d8d8',T4(0,.42,0,0,0,Math.PI/2)],[Cy(.05,.05,.1,6),'#d8d8d8',T4(0,.76,0)],[Cy(.2,.2,.06,10),'#8c1d17',T4(0,.03,0)]]),propMat,of('hydrant'),place);
  inst(parts([[Cy(.3,.25,.95,12),'#30403a',T4(0,.48,0)],[Cy(.32,.32,.08,12),'#1d2622',T4(0,.98,0)]]),metal,of('bin'),place);
  inst(parts([[Bx(1.7,.05,.13),'#8a5a36',T4(0,.45,-.14)],[Bx(1.7,.05,.13),'#8a5a36',T4(0,.45,.02)],[Bx(1.7,.05,.13),'#8a5a36',T4(0,.45,.18)],[Bx(1.7,.13,.05),'#8a5a36',T4(0,.68,-.24,-.15)],[Bx(1.7,.13,.05),'#8a5a36',T4(0,.86,-.27,-.15)],[Bx(.06,.45,.45),'#26292b',T4(-.7,.22,0)],[Bx(.06,.45,.45),'#26292b',T4(.7,.22,0)]]),propMat,of('bench'),p=>T4(p.x,.14,p.z,0,p.rot,0));}
 // ---- traffic signals
 {const S=[];for(const e of C.edges){const n=C.nodes[e.b];if(n.out.length<3)continue;const rx=-e.dz,rz=e.dx;S.push({x:n.x+e.dx*(R+1.1)+rx*(R+1.1),z:n.z+e.dz*(R+1.1)+rz*(R+1.1),rot:Math.atan2(-e.dx,-e.dz),n,ns:e.dz!=0,y:.14});}
  // local -x is the driver's left after facing them, i.e. arm reaches over the carriageway
  const g=parts([[Cy(.08,.12,6,8),'#4a4f52',T4(0,3,0)],[Cy(.05,.07,7.4,6),'#4a4f52',T4(3.6,5.8,0,0,0,Math.PI/2)],[Bx(.42,1.2,.3),'#1b1d1e',T4(6.6,5.7,.05)],[Bx(.42,1.2,.3),'#1b1d1e',T4(2.6,5.7,.05)],[Bx(.36,1.1,.28),'#1b1d1e',T4(0,2.9,.18)]]);inst(g,metal,S,place);
  const lm=new THREE.MeshBasicMaterial();const lg=parts([[new THREE.CircleGeometry(.15,12),'#fff',T4(6.6,0,.22)],[new THREE.CircleGeometry(.15,12),'#fff',T4(2.6,0,.22)],[new THREE.CircleGeometry(.13,10),'#fff',T4(0,-2.8,.33)]]);const im=new THREE.InstancedMesh(lg,lm,S.length);im.frustumCulled=false;root.add(im);const cg=new THREE.Color(.1,2.6,.6),cy=new THREE.Color(3,1.7,.1),cr=new THREE.Color(3.2,.12,.08);
  const upd=t=>{S.forEach((s,i)=>{const v=signal(s.n,s.ns,t);if(v===s.v)return;s.v=v;im.setMatrixAt(i,T4(s.x,s.y+5.7+(v=='g'?-.38:v=='r'?.38:0),s.z,0,s.rot,0));im.setColorAt(i,v=='g'?cg:v=='y'?cy:cr);im.instanceMatrix.needsUpdate=true;im.instanceColor.needsUpdate=true;});};upd(0);out.signals=upd;
  for(const s of S)C.addCirc({x:s.x,z:s.z,r:.16,h:6});}
 // ---- signs and billboards (one atlas)
 {const rows=signs.filter(s=>s.text);const H=64,cols=2,W=1024;const nR=Math.ceil(rows.length/cols)+Math.ceil(ADS.length/2)*4;const cv=document.createElement('canvas');cv.width=2048;cv.height=2048;const g=cv.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,2048,2048);
  rows.forEach((s,i)=>{const x=(i%2)*1024,y=(i>>1)*96;s.uv=[x+2,y+2,1020,92];const a=s.w/s.h,ww=Math.min(1020,92*a);s.uv[2]=ww;g.fillStyle='#0c0e14';g.fillRect(x,y,1024,96);g.strokeStyle=s.col;g.lineWidth=4;g.strokeRect(x+7,y+7,ww-10,82);g.font='700 58px "Arial Narrow",Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle=s.col;g.shadowColor=s.col;g.shadowBlur=14;g.fillText(s.text,x+ww/2,y+51,ww-40);g.shadowBlur=0;});
  const y0=Math.ceil(rows.length/2)*96+8;ADS.forEach((a,i)=>{const x=(i%4)*512,y=y0+(i>>2)*236;a.uv=[x,y,512,230];g.fillStyle=a[2];g.fillRect(x,y,512,230);g.fillStyle=a[3];g.globalAlpha=.16;for(let k=0;k<7;k++){g.beginPath();g.arc(x+420,y+115,30+k*34,0,7);g.lineWidth=12;g.strokeStyle=a[3];g.save();g.beginPath();g.rect(x,y,512,230);g.clip();g.beginPath();g.arc(x+420,y+115,20+k*34,0,7);g.stroke();g.restore();}g.globalAlpha=1;g.textAlign='left';g.textBaseline='alphabetic';g.font='900 72px Impact,"Arial Black",sans-serif';g.fillText(a[0],x+28,y+125,450);g.font='500 30px Arial,sans-serif';g.fillText(a[1],x+30,y+176,440);});
  const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const P=[],Uv=[],I=[];const back=[];for(const s of signs){const u=s.text?s.uv:ADS[s.ad].uv;const b=P.length/3,hx=s.w/2*s.s;P.push(s.x-hx,s.y-s.h/2,s.z,s.x+hx,s.y-s.h/2,s.z,s.x+hx,s.y+s.h/2,s.z,s.x-hx,s.y+s.h/2,s.z);const a=u[0]/2048,c=(u[0]+u[2])/2048,d=1-(u[1]+u[3])/2048,e=1-u[1]/2048;Uv.push(a,d,c,d,c,e,a,e);I.push(b,b+1,b+2,b,b+2,b+3);back.push([Bx(s.w+.3,s.h+.3,.3),'#22252a',T4(s.x,s.y,s.z-s.s*.17)]);if(s.back)for(const o of [-.35,.35])back.push([Bx(.2,3,.2),'#33383d',T4(s.x+o*s.w,s.y-s.h/2-1,s.z-s.s*.2)]);}
  const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));gg.setAttribute('uv',new THREE.Float32BufferAttribute(Uv,2));gg.setIndex(I);const sm=new THREE.MeshBasicMaterial({map:t});sm.onBeforeCompile=s=>{s.uniforms.uNight=U.uNight;s.fragmentShader='uniform float uNight;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb*=.75+uNight*.9;');};root.add(new THREE.Mesh(gg,sm));const bm=new THREE.Mesh(parts(back),propMat);bm.castShadow=true;root.add(bm);}
 // ---- ferris wheel
 {const F=of('ferris')[0],g=new THREE.Group();g.position.set(F.x,0,F.z);const legs=[];for(const s of [-1,1])for(const t of [-1,1])legs.push([Cy(.35,.5,27,8),'#e9ecef',T4(t*6,13.5,s*3.4,0,0,t*.46)]);const lm=new THREE.Mesh(parts(legs),metal);lm.castShadow=true;g.add(lm);const w=new THREE.Group();w.position.y=25.5;const ps=[],gl=[];for(const z of [-2.4,2.4]){ps.push([new THREE.TorusGeometry(20,.28,6,56),'#f1f3f5',T4(0,0,z)]);gl.push([new THREE.TorusGeometry(20.4,.1,5,56),z<0?'#ff2e88':'#19e3ff',T4(0,0,z*1.12)]);}for(let k=0;k<16;k++){const a=k/16*6.283;for(const z of [-2.4,2.4])ps.push([Bx(.18,20,.18),'#dee2e6',T4(Math.cos(a)*10,Math.sin(a)*10,z,0,0,a-Math.PI/2)]);gl.push([Bx(.1,19,.1),k%2?'#ffb300':'#9d4dff',T4(Math.cos(a)*10,Math.sin(a)*10,2.6,0,0,a-Math.PI/2)]);}
  const wm=new THREE.Mesh(parts(ps),metal);wm.castShadow=true;w.add(wm,new THREE.Mesh(parts(gl),glowMat));const cab=new THREE.InstancedMesh(parts([[Bx(2.4,2,2.6),'#ffffff',T4(0,-1.6,0)],[Bx(2.6,.3,2.8),'#444',T4(0,-.5,0)]]),propMat,16);cab.frustumCulled=false;const cc=['#ff6b6b','#ffd34d','#4dd2ff','#6fdc8c'];for(let k=0;k<16;k++)cab.setColorAt(k,new THREE.Color(cc[k%4]));g.add(w,cab);root.add(g);out.ferris=t=>{const a=t*.06;w.rotation.z=a;for(let k=0;k<16;k++){const b=a+k/16*6.283;cab.setMatrixAt(k,T4(Math.cos(b)*20,25.5+Math.sin(b)*20,0));}cab.instanceMatrix.needsUpdate=true;};out.ferris(0);}
 // ---- water
 {const nt=(()=>{const S=256,d=new Uint8Array(S*S*4);const q=rng(4),wv=[];for(let k=0;k<26;k++)wv.push([Math.round(q()*14-7),Math.round(q()*14-7),q()*6.28,q()]);for(let y=0;y<S;y++)for(let x=0;x<S;x++){let gx=0,gy=0;for(const [a,b,p,m] of wv){const f=Math.cos((a*x+b*y)/S*6.283+p)*m;gx+=f*a;gy+=f*b;}const i=(y*S+x)*4;d[i]=128+clamp(gx*2.2,-120,120);d[i+1]=128+clamp(gy*2.2,-120,120);d[i+2]=255;d[i+3]=255;}const t=new THREE.DataTexture(d,S,S);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t;})();
  const wm=new THREE.MeshStandardMaterial({color:'#0d3a48',roughness:.09,metalness:.12,normalMap:nt,normalScale:new THREE.Vector2(.55,.55),transparent:true,opacity:.93});wm.onBeforeCompile=s=>{s.uniforms.uTime=U.uTime;s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
   s.fragmentShader='uniform float uTime;varying vec3 vW;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`vec3 n1=texture2D(normalMap,vW.xz/31.+uTime*vec2(.012,.009)).xyz*2.-1.,n2=texture2D(normalMap,vW.xz/11.-uTime*vec2(.017,-.013)).xyz*2.-1.;float df=1./(1.+length(vViewPosition)*.006);vec3 wn=normalize(vec3((n1.xy+n2.xy)*.32*df,1.));normal=normalize((viewMatrix*vec4(wn.x,wn.z,wn.y,0.)).xyz);`);};
  const w=new THREE.Mesh(new THREE.PlaneGeometry(9000,9000),wm);w.rotation.x=-Math.PI/2;w.position.y=SEA;root.add(w);out.water=w;}
 // knock-over support: rotate the instance flat and drop its collider
 const M=new THREE.Matrix4();out.knock=(c,dx,dz)=>{const p=c.prop;if(!p?.inst||c.off)return false;c.off=true;const a=Math.atan2(dx,dz);const fall=new THREE.Matrix4().makeTranslation(p.x,.2,p.z).multiply(new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(Math.cos(a),0,-Math.sin(a)),1.5)).multiply(new THREE.Matrix4().makeTranslation(-p.x,-.14,-p.z));for(const [im,i,m] of p.inst){im.setMatrixAt(i,out.pools.includes(im)?M.makeScale(0,0,0):M.multiplyMatrices(fall,m));im.instanceMatrix.needsUpdate=true;}out.breaks.push({c,p,t:0});return true;};
 out.restore=(dt,x,z)=>{for(let i=out.breaks.length-1;i>=0;i--){const b=out.breaks[i];b.t+=dt;if(b.t>45&&Math.hypot(b.p.x-x,b.p.z-z)>140){b.c.off=false;for(const [im,k,m] of b.p.inst){im.setMatrixAt(k,m);im.instanceMatrix.needsUpdate=true;}out.breaks.splice(i,1);}}};
 return out;}
