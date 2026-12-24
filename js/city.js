// City layout, collision world and road graph. No rendering in here, so it runs in Node for tests.
import {rng,clamp,lerp,smooth,hyp,fbm,pick,rand} from './util.js';
export const P=100,NX=20,NZ=10,OX=11,R=9,SW=4.5,HALF=500,XW=-1100,XE=900,SEA=-1.2;
export const AIR={x0:1200,x1:2000,z0:-450,z1:450};
export const RX=i=>(i-OX)*P,RZ=j=>(j-NZ/2)*P;                       // centre line of road i (same for x and z)
export const MAP=['VVVVVVHHHHMMMIIIIIEE','VVVVHHHHHMMMMIIIIIEE','VVOOHHHHMMTTMMDDEEEE','OOOOOBBBMTTTTMDDEEAA','OOPPOBBBPPTTTMIIEEAA','OOPPOBBBPPTTTMMIEEEE','OONNNBBBMMTTMMMMEEEE','NNNNMMBBMMMMMMHHEEHH','SSSNNSSSSSSCCSSSSSSS','SSSSSSSSSSSSSSSSSSSS'];
export const DISTRICT={H:'Alder Heights',M:'Midtown',T:'Financial District',I:'Ironworks',D:'Port Authority',B:'Ninth Street',P:'Founders Park',V:'The Palisades',O:'Old Town',N:'Velvet Row',E:'Eastgate',A:'Sundown Stadium',S:'Sundown Strip',C:'Sundown Strip'};
// big merged blocks: [bx,bz,w,d]
export const MERGED=[[8,4,2,2,'P'],[11,8,2,1,'C'],[14,2,2,2,'D'],[2,4,2,2,'P'],[18,3,2,2,'A']];
export const POIS=[
 {id:'safehouse',name:'Safehouse',bx:7,bz:7,side:'s',icon:'⌂',col:'#6fdc8c',sign:'NINTH ST. LOFTS'},
 {id:'dex',name:"Dex's Office",bx:7,bz:6,side:'s',icon:'D',col:'#ffd34d',sign:'DEX BAIL BONDS'},
 {id:'hospital',name:'Mercy General',bx:9,bz:6,side:'s',icon:'✚',col:'#ff6b6b',sign:'MERCY GENERAL'},
 {id:'police',name:'Police HQ',bx:12,bz:5,side:'s',icon:'★',col:'#6aa8ff',sign:'SCPD HEADQUARTERS'},
 {id:'bank',name:'Pacific Meridian Bank',bx:10,bz:4,side:'s',icon:'$',col:'#8ee6a0',sign:'PACIFIC MERIDIAN BANK'},
 {id:'jewelry',name:'Goldline Jewelers',bx:11,bz:2,side:'s',icon:'◆',col:'#9be7ff',sign:'GOLDLINE JEWELERS'},
 {id:'guns1',name:'Bullseye Arms',bx:7,bz:5,side:'n',icon:'⌖',col:'#ff9f43',sign:'BULLSEYE ARMS',shop:'guns'},
 {id:'guns2',name:'Bullseye Arms',bx:13,bz:7,side:'n',icon:'⌖',col:'#ff9f43',sign:'BULLSEYE ARMS',shop:'guns'},
 {id:'spray1',name:'Quick Coat',bx:8,bz:7,side:'n',icon:'▨',col:'#c792ea',sign:'QUICK COAT AUTO',shop:'spray'},
 {id:'spray2',name:'Quick Coat',bx:13,bz:2,side:'s',icon:'▨',col:'#c792ea',sign:'QUICK COAT AUTO',shop:'spray'},
 {id:'dealer',name:'Coastline Motors',bx:9,bz:8,side:'n',icon:'⛟',col:'#ffa8d8',sign:'COASTLINE MOTORS',shop:'cars'},
 {id:'clothes',name:'Thread Theory',bx:12,bz:6,side:'n',icon:'♟',col:'#7ee0d0',sign:'THREAD THEORY',shop:'clothes'},
 {id:'casino',name:'The Marlin Casino',bx:11,bz:8,side:'n',icon:'♠',col:'#ffe066',sign:'THE MARLIN'},
 {id:'club',name:'The Velvet Room',bx:2,bz:7,side:'n',icon:'♫',col:'#ff4fa3',sign:'THE VELVET ROOM'},
 {id:'guns3',name:'Bullseye Arms',bx:1,bz:5,side:'s',icon:'⌖',col:'#ff9f43',sign:'BULLSEYE ARMS',shop:'guns'},
 {id:'spray3',name:'Quick Coat',bx:17,bz:8,side:'n',icon:'▨',col:'#c792ea',sign:'QUICK COAT AUTO',shop:'spray'},
 {id:'clothes2',name:'Thread Theory',bx:4,bz:6,side:'s',icon:'♟',col:'#7ee0d0',sign:'THREAD THEORY',shop:'clothes'},
 {id:'villa',name:'Palisades Villa',bx:1,bz:1,side:'s',icon:'⌂',col:'#ffe08a',sign:''},
 {id:'airport',name:'Sundown International',icon:'✈',col:'#bfe3ff',side:'s',sign:'SUNDOWN INTERNATIONAL'},
 {id:'hq_saints',name:'Ninth Street Saints',bx:6,bz:4,side:'s',icon:'S',col:'#b06bff',sign:'SAINTS SOCIAL CLUB',faction:'saints'},
 {id:'hq_kings',name:'Tidewater Kings',bx:14,bz:9,side:'n',icon:'K',col:'#ffb13d',sign:'TIDEWATER SURF & PAWN',faction:'kings'},
 {id:'hq_union',name:'Harbor Union',bx:13,bz:3,side:'n',icon:'U',col:'#ff5c5c',sign:'HARBOR UNION LOCAL 88',faction:'union'},
 {id:'hq_meridian',name:'Meridian Group',bx:11,bz:4,side:'n',icon:'M',col:'#4dd2ff',sign:'MERIDIAN GROUP',faction:'meridian'},
];
// texture layers shared with the renderer
export const L={asphalt:0,walk:1,grass:2,sand:3,roof:4,brick:5,brick2:6,concrete:7,stucco:8,corr:9,marble:10,carpet:11,wood:12,cliff:13,hill:14,tiles:15,floor:16,brown:17,dark:18,plaster:19,yellow:20,blue:21,cobble:22,herring:23,gtile:24,terrazzo:25,rust:26,leather:27,dplank:28,gravel:29,tarmac:30,conc2:31};
const PASTEL=['#f2d5c4','#d9e8e3','#f6e7c1','#e9cfd8','#cfe0ee','#f3efe6','#e8d9c0'];
export function buildCity(seed=77){
 const r=rng(seed),B=[],boxes=[],circles=[],plats=[],props=[],lots=[],flats=[];
 const box=(x0,x1,z0,z1,h,y0=0,tag)=>{const b={x0,x1,z0,z1,h,y0,tag};boxes.push(b);return b;};
 const circ=(x,z,rad,h,brk,prop)=>{const c={x,z,r:rad,h,brk,prop};circles.push(c);return c;};
 const prop=(type,x,z,rot=0,s=1,extra)=>{const p={type,x,z,rot,s,...extra};props.push(p);return p;};
 const bld=(o)=>{const b={y0:0,seed:Math.floor(r()*1e6),...o};B.push(b);if(!b.nocol)box(b.x0,b.x1,b.z0,b.z1,b.y0+b.h,b.y0,b);return b;};
 const tree=(x,z,palm,s=1)=>circ(x,z,.28,6,false,prop(palm?'palm':'tree',x,z,r()*6.28,s*rand(.85,1.2,r)));
 const isMerged=(bx,bz)=>MERGED.find(m=>bx>=m[0]&&bx<m[0]+m[2]&&bz>=m[1]&&bz<m[1]+m[3]);
 // ---- road graph
 const nodes=[],edges=[],gone=new Set(),noEdge=new Set();const ek=(a,b,c,d)=>a<c||b<d?`${a},${b},${c},${d}`:`${c},${d},${a},${b}`;
 for(const [bx,bz,w,d] of MERGED){for(let i=1;i<w;i++)for(let j=1;j<d;j++)gone.add(`${bx+i},${bz+j}`);
  for(let i=1;i<w;i++)for(let j=0;j<d;j++)noEdge.add(ek(bx+i,bz+j,bx+i,bz+j+1));for(let j=1;j<d;j++)for(let i=0;i<w;i++)noEdge.add(ek(bx+i,bz+j,bx+i+1,bz+j));}
 const nid=(i,j)=>j*(NX+1)+i;
 for(let j=0;j<=NZ;j++)for(let i=0;i<=NX;i++)nodes.push({id:nid(i,j),i,j,x:RX(i),z:RZ(j),out:[],gone:gone.has(`${i},${j}`)});
 const link=(a,b)=>{const A=nodes[a],C=nodes[b];if(A.gone||C.gone)return;const dx=Math.sign(C.x-A.x),dz=Math.sign(C.z-A.z),len=hyp(C.x-A.x,C.z-A.z);
  for(const [p,q,sx,sz] of [[A,C,dx,dz],[C,A,-dx,-dz]]){const e={id:edges.length,a:p.id,b:q.id,dx:sx,dz:sz,len,cars:[]};edges.push(e);p.out.push(e.id);}};
 for(let j=0;j<=NZ;j++)for(let i=0;i<=NX;i++){if(i<NX&&!noEdge.has(ek(i,j,i+1,j)))link(nid(i,j),nid(i+1,j));if(j<NZ&&!noEdge.has(ek(i,j,i,j+1)))link(nid(i,j),nid(i,j+1));}
 // ---- blocks
 const poiAt={};for(const p of POIS)(poiAt[p.bx+','+p.bz]||=[]).push(p);
 const pois={};const door=(x,z)=>POIS.some(p=>{const X=RX(p.bx)+(p.id=='casino'?100:50);return Math.abs(x-X)<4&&Math.abs(z-(p.side=='s'?RZ(p.bz+1)-R-1:RZ(p.bz)+R+1))<1;});
 const placePoi=(p,x0,x1,z0,z1)=>{const s=p.side=='s'?1:-1;p.x=(x0+x1)/2;p.z=s>0?z1+2.6:z0-2.6;p.face=s>0?0:Math.PI;p.wall=s>0?z1:z0;p.w=x1-x0;pois[p.id]=p;};
 const tierTower=(x0,x1,z0,z1,h,col,glass)=>{const w=x1-x0,d=z1-z0,st=glass?{layer:L.concrete,ww:rand(1.5,2.6,r),fh:3.6,rw:.94,rh:rand(.7,.93,r),gl:1}:{layer:pick([L.concrete,L.stucco,L.brick2],r),ww:rand(2.6,3.6,r),fh:3.5,rw:rand(.45,.7,r),rh:rand(.5,.66,r),gl:0};
  const base=rand(5,10,r);bld({x0,x1,z0,z1,h:base,col,...st,ground:1,kind:'podium'});
  let y=base,m=rand(1.5,5,r),hh=h;const tiers=r()<.55?1:r()<.6?2:3;
  for(let t=0;t<tiers;t++){const f=t==tiers-1?hh-y:(hh-y)*rand(.45,.65,r);bld({x0:x0+m,x1:x1-m,z0:z0+m,z1:z1-m,y0:y,h:f,col,...st,kind:'tower',top:t==tiers-1});y+=f;m+=Math.min(w,d)*rand(.07,.12,r);}};
 for(let bz=0;bz<NZ;bz++)for(let bx=0;bx<NX;bx++){
  const mg=isMerged(bx,bz);if(mg&&(mg[0]!=bx||mg[1]!=bz))continue;const w=mg?mg[2]:1,d=mg?mg[3]:1,t=MAP[bz][bx];
  const X0=RX(bx)+R,X1=RX(bx+w)-R,Z0=RZ(bz)+R,Z1=RZ(bz+d)-R;const x0=X0+SW,x1=X1-SW,z0=Z0+SW,z1=Z1-SW,cx=(x0+x1)/2,cz=(z0+z1)/2;
  const lot={bx,bz,w,d,t,X0,X1,Z0,Z1,x0,x1,z0,z1};lots.push(lot);const here=poiAt[bx+','+bz]||[];
  lot.floor=t=='H'||t=='P'||t=='V'?L.grass:t=='I'||t=='D'||t=='A'?L.asphalt:t=='O'?L.cobble:t=='N'?L.herring:t=='T'?L.gtile:L.walk;lot.walk=t=='O'?L.herring:t=='N'||t=='T'?L.gtile:L.walk;
  // kerbside furniture
  for(const [ax,az,bx2,bz2,rot] of [[X0+1,Z0+1,X1-1,Z0+1,Math.PI],[X1-1,Z0+1,X1-1,Z1-1,Math.PI/2],[X0+1,Z1-1,X1-1,Z1-1,0],[X0+1,Z0+1,X0+1,Z1-1,-Math.PI/2]]){
   const len=hyp(bx2-ax,bz2-az),n=Math.round(len/27);for(let k=0;k<n;k++){const f=(k+.5)/n,x=lerp(ax,bx2,f)+(door(lerp(ax,bx2,f),lerp(az,bz2,f))?6:0),z=lerp(az,bz2,f);circ(x,z,.16,7,true,prop('lamp',x,z,rot));
    if(t!='I'&&t!='D'){const g=f+.5/n;if(k<n-1)tree(lerp(ax,bx2,g),lerp(az,bz2,g),t=='S'||t=='C'||t=='N'||t=='V'||t=='B'&&r()<.5,t=='T'?.8:.9);}
    if(r()<.22){const g=f+.18/n,x=lerp(ax,bx2,g),z=lerp(az,bz2,g);circ(x,z,.22,.9,true,prop('hydrant',x,z,rot));}
    if(r()<.4){const g=f-.16/n,x=lerp(ax,bx2,g),z=lerp(az,bz2,g);circ(x,z,.3,1.1,true,prop('bin',x,z,rot));}
    if(r()<.3&&t!='I'&&t!='D'){const g=f+.33/n,x=lerp(ax,bx2,g),z=lerp(az,bz2,g);circ(x,z,.55,.8,true,prop('bench',x,z,rot));}}}
  if(t=='M'||t=='B'||t=='S'||t=='O'||t=='N'){
   for(const side of ['n','s']){const p=here.find(p=>p.side==side),dep=t=='S'?26:rand(24,29,r);const n=3;let x=x0;const ws=p?[21,31,21]:[rand(18,28,r),rand(18,28,r),0];if(!p)ws[2]=73-ws[0]-ws[1];
    for(let k=0;k<n;k++){const a=x,b=x+ws[k];x=b;const za=side=='n'?z0:z1-dep,zb=side=='n'?z0+dep:z1;const isP=p&&k==1;
     const fl=isP?(p.id=='hospital'?6:p.shop||p.id=='dex'||p.id=='club'?2:4):t=='O'?Math.floor(rand(2,5.9,r)):t=='N'?Math.floor(rand(2,6,r)):t=='M'?Math.floor(rand(3,9,r)):t=='S'?Math.floor(rand(4,12,r)):Math.floor(rand(2,4.9,r));
     const lay=t=='M'?pick([L.brick,L.brick2,L.concrete,L.brown,L.dark,L.conc2],r):t=='S'?pick([L.stucco,L.stucco,L.plaster],r):t=='O'?pick([L.yellow,L.blue,L.brown,L.plaster,L.brick2],r):t=='N'?pick([L.dark,L.stucco,L.concrete,L.dark],r):pick([L.stucco,L.brick2,L.yellow,L.brown,L.plaster],r);
     const col=lay==L.stucco?pick(PASTEL,r):lay==L.concrete?pick(['#d9d4cb','#c7c9cc','#e2dccf'],r):pick(['#ffffff','#e8ddd6','#d6c8c0'],r);
     const o=bld({x0:a+.05,x1:b-.05,z0:za,z1:zb,h:fl*3.4+1.2,layer:isP&&p.id=='hospital'?L.concrete:lay,col,ww:rand(2.4,3.6,r),fh:3.4,rw:t=='S'?rand(.6,.85,r):rand(.4,.6,r),rh:t=='S'?.7:rand(.5,.65,r),gl:0,ground:1,kind:t=='S'?'hotel':'mid',face:side,top:true,awning:!isP&&t!='S'&&r()<.6,neon:t=='S'||t=='N',bal:t=='S'&&r()<.75||t=='O'&&r()<.4,esc:!isP&&(t=='M'||t=='B'||t=='O')&&r()<.42,det:true});
     if(isP){placePoi(p,a,b,za,zb);o.poi=p;}}}
   // back alley
   if(t!='S')for(let k=0;k<(t=='N'?3:7);k++){const x=x0+rand(4,69,r),z=cz+(k%2?1:-1)*rand(5.2,6.6,r),q=pick(['trashbag','trashbag','box','crate','tyre','barrel'],r);prop(q,x,z,r()*6.28,rand(.9,1.15,r),{y:.16});if(q=='crate'||q=='barrel')circ(x,z,.4,.9);}
   if(t=='O')for(let k=0;k<4;k++){const x=x0+13+k*16,z=cz;prop('cafe',x,z,r()*6.28);circ(x,z,.7,.8);}
   if(t!='S'&&t!='O')for(let k=0;k<3;k++){const x=x0+rand(8,65,r),z=cz+rand(-3,3,r);if(r()<.7){box(x-1.1,x+1.1,z-.7,z+.7,1.3);prop('dumpster',x,z,0);}}
   lot.parking=[];for(let k=0;k<4;k++)lot.parking.push({x:x0+12+k*16,z:cz+(k%2?4.5:-4.5),yaw:Math.PI/2});
  }else if(t=='V'){
   for(let k=0;k<2;k++){const side=k?'n':'s',s=k?-1:1,c=x0+(k?22:51),zc=k?z0+22:z1-22;const col=pick(['#ffffff','#f3efe6','#e9e2d3'],r);bld({x0:c-13,x1:c+13,z0:zc-7,z1:zc+7,h:3.8,layer:L.plaster,col,ww:3.2,fh:3.6,rw:.82,rh:.8,gl:0,kind:'villa',face:side,top:true,det:true});bld({x0:c-13+(k?0:8),x1:c+13-(k?8:0),z0:zc-6,z1:zc+7*s*.6+(s>0?0:3),y0:3.8,h:3.5,layer:pick([L.dplank,L.plaster,L.conc2],r),col,ww:3.2,fh:3.4,rw:.85,rh:.8,gl:0,kind:'villa',top:true,det:true});
    prop('pool',c+(k?24:-24),zc,0,1);flats.push({x0:c+(k?17:-31),x1:c+(k?31:-17),z0:zc-6,z1:zc+6,layer:L.gtile},{x0:c-10,x1:c-4,z0:Math.min(zc+s*7,zc+s*22),z1:Math.max(zc+s*7,zc+s*22),layer:L.gtile});(lot.parking||=[]).push({x:c-7,z:zc+s*11.5,yaw:s>0?0:Math.PI,t:pick(['super','sports','lux','suv'],r)});for(let q=0;q<5;q++)tree(c+rand(-16,16,r),zc-s*rand(10,13,r),r()<.6,1.1);
    const p=here[0];if(p&&!k){placePoi(p,c-13,c+13,zc-7,z1);p.wall=null;}}
   for(let k=0;k<22;k++)prop('shrub',x0+k*3.4,cz+(k%2?1:-1)*1,r()*6.28,rand(1,1.6,r));
   box(x0,x1,cz-.15,cz+.15,2.3);prop('fence',cx,cz,0,1,{len:x1-x0,wall:1});
  }else if(t=='E'){
   for(const [za,zb,side] of [[z0+3,z0+19,'n'],[z1-19,z1-3,'s']]){const fl=Math.floor(rand(7,14,r));bld({x0:x0+4,x1:x1-4,z0:za,z1:zb,h:fl*3.1+1,layer:pick([L.conc2,L.concrete,L.plaster],r),col:pick(['#d8d2c6','#c9cfd4','#e0c9b4','#bfcac0'],r),ww:3.6,fh:3.1,rw:.5,rh:.5,gl:0,kind:'slab',face:side,top:true,bal:true,det:true});}
   flats.push({x0:x0+6,x1:x1-6,z0:cz-9,z1:cz+9,layer:L.asphalt});lot.parking=[];for(let k=0;k<6;k++)lot.parking.push({x:x0+12+k*10,z:cz+(k%2?4.6:-4.6),yaw:k%2?Math.PI:0});for(let k=0;k<4;k++)tree(x0+rand(4,70,r),k%2?z0+24:z1-24,false,1);
  }else if(t=='A'){
   // open stadium: four stands around a drivable pitch
   const W=x1-x0-20,D=z1-z0-20;for(let s=0;s<5;s++){const a=s*4,h=3+s*3.4,o={layer:s%2?L.concrete:L.conc2,col:s%2?'#b9c0c6':'#8d979f',ww:6,fh:5,rw:0,rh:0,gl:0,kind:'stand'};const X=cx-W/2+16-a,X2=cx+W/2-16+a,Za=cz-D/2+16-a,Zb=cz+D/2-16+a;bld({x0:X-4,x1:X,z0:Za-4,z1:Zb+4,h,...o});bld({x0:X2,x1:X2+4,z0:Za-4,z1:Zb+4,h,...o});for(const [a1,a2] of [[X,cx-9],[cx+9,X2]]){bld({x0:a1,x1:a2,z0:Za-4,z1:Za,h,...o});bld({x0:a1,x1:a2,z0:Zb,z1:Zb+4,h,...o});}}
   flats.push({x0:cx-W/2+16,x1:cx+W/2-16,z0:cz-D/2+16,z1:cz+D/2-16,layer:L.grass});for(const [dx,a,b] of [[-26,0,2.8],[18,2.8,0]])plats.push({x0:cx+dx,x1:cx+dx+9,z0:cz-4,z1:cz+4,y0:a,y1:b,ax:'x'});lot.parking=[{x:x0+6,z:z0+6,yaw:0},{x:x1-6,z:z0+6,yaw:0}];lot.stadium={cx,cz,W,D};for(const [a,b] of [[-1,-1],[-1,1],[1,-1],[1,1]])prop('flood',cx+a*(W/2+5),cz+b*(D/2+5),Math.atan2(-a,-b));for(let s=0;s<5;s++){const a=s*4,h=3+s*3.4;prop('seats',cx,cz,0,1,{hx:W/2-16+a+2,hz:D/2-16+a+2,y:h,c:s});}
  }else if(t=='T'){
   for(let k=0;k<6;k++){const x=x0+4+k*13,z=k%2?z0-1:z1+1;prop('planter',x,z,0,1.1);circ(x,z,.5,.8);}
   const p=here[0];const cols=['#cfd6dc','#b9c2cc','#d8d2c6','#a9b7c4','#c4b8a6','#9fb1bd'];const ctr=1-clamp(hyp(bx-4.6,bz-4)/4,0,1);const H=()=>rand(38,75,r)+ctr*rand(30,120,r);
   if(p){const s=p.side=='n';const za=s?z0:z1-24,zb=s?z0+24:z1;const o=bld({x0:cx-18,x1:cx+18,z0:za,z1:zb,h:p.id=='police'?18:15,layer:p.id=='bank'?L.marble:L.concrete,col:p.id=='bank'?'#ffffff':'#d5dbe0',ww:3.4,fh:5,rw:.5,rh:.7,gl:0,ground:1,kind:'civic',face:p.side,top:true});placePoi(p,cx-18,cx+18,za,zb);o.poi=p;
    const oa=s?z0+30:z0,ob=s?z1:z1-30;tierTower(x0+2,cx-3,oa,ob,H(),pick(cols,r),r()<.6);tierTower(cx+3,x1-2,oa,ob,H(),pick(cols,r),r()<.6);}
   else{const k=r();if(k<.4)tierTower(x0+6,x1-6,z0+6,z1-6,H()+20,pick(cols,r),r()<.7);
    else if(k<.75){tierTower(x0+1,x1-1,z0+1,cz-5,H(),pick(cols,r),r()<.6);tierTower(x0+1,x1-1,cz+5,z1-1,H(),pick(cols,r),r()<.6);}
    else for(const [a,b] of [[x0+1,cx-4],[cx+4,x1-1]])for(const [c,e] of [[z0+1,cz-4],[cz+4,z1-1]])tierTower(a,b,c,e,H()*.8,pick(cols,r),r()<.5);}
  }else if(t=='H'){
   for(const side of ['n','s'])for(let k=0;k<3;k++){const c=x0+12.5+k*24,zc=side=='n'?z0+15:z1-15;const w=rand(12,15,r),dp=rand(9,11.5,r),fl=r()<.45?2:1;
    bld({x0:c-w/2,x1:c+w/2,z0:zc-dp/2,z1:zc+dp/2,h:fl*3+.4,layer:pick([L.stucco,L.wood,L.stucco,L.brick],r),col:pick([...PASTEL,'#ffffff'],r),ww:3.4,fh:3,rw:.42,rh:.42,gl:0,kind:'house',face:side,gable:rand(2,3.2,r)});
    const s=side=='n'?-1:1;flats.push({x0:c+w/2-4,x1:c+w/2,z0:Math.min(zc+s*dp/2,zc+s*(dp/2+15)),z1:Math.max(zc+s*dp/2,zc+s*(dp/2+15)),layer:L.floor});
    if(r()<.6)(lot.parking||=[]).push({x:c+w/2-2,z:zc+s*(dp/2+4.2),yaw:s>0?0:Math.PI});
    tree(c-w/2-3.5,zc+s*(dp/2+3),false,.9);if(r()<.6)tree(c+rand(-6,6,r),zc-s*(dp/2+6),false,1);
    if(r()<.35)prop('pool',c,zc-s*(dp/2+9),0);}
   for(let k=0;k<16;k++)prop('shrub',x0+rand(2,71,r),cz+(k%2?1:-1)*rand(1,2.2,r),r()*6.28,rand(.8,1.4,r));
   box(x0,x1,cz-.1,cz+.1,1.7,0);prop('fence',cx,cz,0,1,{len:x1-x0});
  }else if(t=='I'){
   for(const side of ['n','s']){const n=r()<.5?1:2;for(let k=0;k<n;k++){const ww=73/n,a=x0+k*ww+3,b=x0+(k+1)*ww-3,za=side=='n'?z0+5:cz+8,zb=side=='n'?cz-8:z1-5;bld({x0:a,x1:b,z0:za,z1:zb,h:rand(7,13,r),layer:r()<.7?L.corr:L.brick2,col:pick(['#c9d2d6','#b7a58f','#8fa3ad','#d6d1c4','#a5735c'],r),ww:5,fh:5,rw:.35,rh:.25,gl:0,kind:'shed',face:side,gable:r()<.6?2.4:0,top:true});}}
   lot.parking=[{x:x0+10,z:cz-3,yaw:Math.PI/2},{x:x0+40,z:cz+3,yaw:-Math.PI/2}];
   for(let k=0;k<3;k++){const x=x0+rand(18,60,r);if(r()<.6){box(x-3,x+3,cz-1.2,cz+1.2,2.6);prop('container',x,cz,0,1,{col:pick(['#b5482f','#2f6fb5','#3b8b57','#c79a2b'],r)});}}
  }else if(t=='P'){
   for(let k=0;k<150;k++){const x=rand(x0+3,x1-3,r),z=rand(z0+3,z1-3,r);const ex=Math.abs(x-cx),ez=Math.abs(z-cz);if(ex<5||ez<5||hyp(x-cx,z-cz)<24||hyp(x-cx-48,z-cz-42)<25)continue;tree(x,z,false,rand(.9,1.4,r));}
   flats.push({x0,x1,z0:cz-2.5,z1:cz+2.5,layer:L.walk},{x0:cx-2.5,x1:cx+2.5,z0,z1,layer:L.walk},{x0:cx-15,x1:cx+15,z0:cz-15,z1:cz+15,layer:L.walk});
   for(let k=0;k<90;k++){const x=rand(x0+3,x1-3,r),z=rand(z0+3,z1-3,r);if(Math.abs(x-cx)<4||Math.abs(z-cz)<4||hyp(x-cx,z-cz)<18||hyp(x-cx-48,z-cz-42)<25)continue;prop('shrub',x,z,r()*6.28,rand(.9,1.7,r));}for(let k=0;k<6;k++){const a=k*1.047+.5,x=cx+Math.cos(a)*11,z=cz+Math.sin(a)*11;prop('cafe',x,z,a);circ(x,z,.7,.8);}circ(cx,cz,5,2);prop('fountain',cx,cz,0);lot.park={cx,cz};
   flats.push({x0:cx+28,x1:cx+68,z0:cz+24,z1:cz+60,layer:L.floor});plats.push({x0:cx+34,x1:cx+42,z0:cz+36,z1:cz+44,y0:0,y1:2.2,ax:'x'},{x0:cx+42,x1:cx+48,z0:cz+36,z1:cz+44,y0:2.2,y1:2.2,ax:'x'},{x0:cx+48,x1:cx+56,z0:cz+36,z1:cz+44,y0:2.2,y1:0,ax:'x'});
  }else if(t=='D'){
   for(let i=0;i<5;i++)for(let j=0;j<4;j++){const x=x0+22+i*32,z=z0+24+j*38;if(i==2&&j==1)continue;const n=1+Math.floor(r()*3);box(x-6.1,x+6.1,z-2.6,z+2.6,2.6*n);for(let k=0;k<n;k++)for(const o of [-1.3,1.3])prop('container',x,z+o,0,1,{y:k*2.6,sx:2.03,col:pick(['#b5482f','#2f6fb5','#3b8b57','#c79a2b','#7d4a8c','#8a8f94'],r)});}
   const rx=x0+22+64,rz=z0+62;plats.push({x0:rx-9,x1:rx+5,z0:rz-3,z1:rz+3,y0:0,y1:3.4,ax:'x'});lot.heli={x:x1-14,z:z1-14};flats.push({x0:x1-24,x1:x1-4,z0:z1-24,z1:z1-4,layer:L.floor});
   
  }else if(t=='C'){
   const p=here[0];const o=bld({x0:x0+14,x1:x1-14,z0:cz-6,z1:z1-2,h:16,layer:L.marble,col:'#fff4e0',ww:4,fh:8,rw:.55,rh:.6,gl:0,kind:'casino',face:'n',ground:1,neon:true,top:true});placePoi(p,x0+14,x1-14,cz-6,z1);p.wall=cz-6;p.z=cz-9;o.poi=p;
   bld({x0:cx-24,x1:cx+24,z0:cz,z1:z1-6,y0:16,h:62,layer:L.stucco,col:'#f4e2c4',ww:3,fh:3.5,rw:.8,rh:.72,gl:.6,kind:'tower',top:true,neon:true});
   circ(cx,z0+13,6,2);prop('fountain',cx,z0+13,0);for(let k=0;k<8;k++){tree(x0+10+k*20,z0+3,true,1.3);}
   lot.parking=[];for(let k=0;k<5;k++)lot.parking.push({x:x0+20+k*9,z:z0+8,yaw:0},{x:x1-20-k*9,z:z0+8,yaw:0});
  }}
 // ---- hills north of town: scenic road and terrain
 const smoothRoad=ctl=>{const road=[];const cr=(a,b,c,d,t)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);for(let i=0;i<ctl.length-1;i++){const g=k=>ctl[clamp(k,0,ctl.length-1)];for(let s=0;s<14;s++){const t=s/14;road.push({x:cr(g(i-1)[0],g(i)[0],g(i+1)[0],g(i+2)[0],t),z:cr(g(i-1)[1],g(i)[1],g(i+1)[1],g(i+2)[1],t)});}}road.push({x:ctl.at(-1)[0],z:ctl.at(-1)[1]});return road;};
 const road=smoothRoad([[-200,-500],[-205,-570],[-260,-650],[-210,-735],[-90,-760],[-20,-700],[70,-690],[120,-780],[60,-880],[180,-930],[300,-860],[330,-740],[250,-660],[205,-580],[200,-500]]);
 const road2=smoothRoad([[-900,-500],[-905,-580],[-985,-680],[-930,-800],[-800,-850],[-750,-960],[-860,-1060],[-820,-1190],[-660,-1220],[-520,-1130],[-560,-1000],[-470,-900],[-500,-780],[-420,-680],[-400,-580],[-400,-500]]);const roads=[road,road2];
 const raw=(x,z)=>{const ax=Math.max(XW-x,x-XE),edge=1-smooth(40,240,ax);const e=smooth(515,760,-z)*edge,mt=smooth(940,1330,-z)*edge*(1-smooth(1480,1660,-z));const ridge=1-Math.abs(2*fbm(x*.0033+41,z*.0033+7,4)-1);return e*(12+95*fbm(x*.006+3,z*.006+9,4))*(1-smooth(1480,1600,-z)*.6)+mt*(150*ridge*ridge+18*fbm(x*.03,z*.03,3))-smooth(1560,1690,-z)*160-smooth(25,140,ax)*9;};
 for(const road of roads){for(const p of road)p.y=raw(p.x,p.z);for(let k=0;k<(160);k++){for(let i=1;i<road.length-1;i++)road[i]._=(road[i-1].y+road[i].y*2+road[i+1].y)/4;for(let i=1;i<road.length-1;i++)road[i].y=road[i]._;}
 road[0].y=road.at(-1).y=0;let acc=0;for(let i=0;i<road.length;i++){if(i)acc+=hyp(road[i].x-road[i-1].x,road[i].z-road[i-1].z);road[i].s=acc;}for(let i=1;i<road.length;i++)road[i].y=Math.min(road[i].y,road[i-1].y+.2*(road[i].s-road[i-1].s));for(let i=road.length-2;i>=0;i--)road[i].y=Math.min(road[i].y,road[i+1].y+.2*(road[i+1].s-road[i].s));}
 const near=(x,z)=>{let bd=1e9,by=0;for(const road of roads)for(let i=0;i<road.length-1;i++){const a=road[i],b=road[i+1];if(Math.abs(a.x-x)>45||Math.abs(a.z-z)>45)continue;const vx=b.x-a.x,vz=b.z-a.z,t=clamp(((x-a.x)*vx+(z-a.z)*vz)/(vx*vx+vz*vz),0,1);const d=hyp(x-a.x-vx*t,z-a.z-vz*t);if(d<bd){bd=d;by=lerp(a.y,b.y,t);}}return[bd,by];};
 const hill=(x,z)=>{let h=raw(x,z);const [d,y]=near(x,z);if(d<30)h=lerp(y,h,smooth(8.5,30,d));return h;};
 // cache the hill height on a grid (used by both physics and mesh so they always agree)
 const HX0=-1360,HZ0=-1700,HS=5,HW=505,HD=239;const hg=new Float32Array(HW*HD);for(let j=0;j<HD;j++)for(let i=0;i<HW;i++)hg[j*HW+i]=hill(HX0+i*HS,HZ0+j*HS);
 const hillAt=(x,z)=>{const u=clamp((x-HX0)/HS,0,HW-1.001),v=clamp((z-HZ0)/HS,0,HD-1.001),i=u|0,j=v|0,f=u-i,g=v-j;const a=hg[j*HW+i],b=hg[j*HW+i+1],c=hg[(j+1)*HW+i],d=hg[(j+1)*HW+i+1];return f+g<1?a+(b-a)*f+(c-a)*g:d+(c-d)*(1-f)+(b-d)*(1-g);};
 const hillTrees=[];for(let k=0;k<3400;k++){const x=rand(XW-90,XE+90,r),z=rand(-1500,-520,r);if(near(x,z)[0]<11||hillAt(x,z)<1)continue;if(Math.abs(x+150)<24&&Math.abs(z+720)<24)continue;const p={type:'tree',x,z,y:hillAt(x,z)-.15,rot:r()*6.28,s:rand(.9,1.7,r)};props.push(p);circles.push({x,z,r:.35,h:200,y0:-10,prop:p});}
 for(let k=0;k<1500;k++){const x=rand(XW-60,XE+60,r),z=rand(-1300,-520,r);if(near(x,z)[0]<10||hillAt(x,z)<1)continue;props.push({type:'shrub',x,z,y:hillAt(x,z)-.1,rot:r()*6.28,s:rand(1,2.2,r)});}
 // ---- coast: beach south and west, quay east, pier with a wheel
 plats.push({x0:92,x1:108,z0:505,z1:700,y0:.5,y1:.5,ax:'x',pier:1},{x0:70,x1:130,z0:700,z1:745,y0:.5,y1:.5,ax:'x',pier:1});
 prop('ferris',100,725,0);circ(88,725,1.2,20);circ(112,725,1.2,20);
 for(let k=0;k<92;k++){const x=rand(XW+20,XE-20,r);if(Math.abs(x-100)<20)continue;const z=rand(520,556,r);tree(x,z,true,1.1);if(r()<.8)prop('parasol',x+rand(4,9,r),z+rand(4,22,r),0,1,{col:pick(['#ff6b6b','#4dd2ff','#ffd34d','#ff9ff3','#6fdc8c'],r)});}
 for(let k=0;k<20;k++)tree(XW-22-r()*16,rand(-480,480,r),true,1.1);
 for(const [x,z] of [[-60,522],[240,522],[-300,522]])plats.push({x0:x,x1:x+13,z0:z,z1:z+6,y0:0,y1:3,ax:'x'});
 // ---- quay, bridge and airport island
 for(const z of [-330,-250,150,260]){prop('crane',XE+48,z,0);for(let k=0;k<3;k++){const x=XE+24,zz=z-22+k*6;box(x-6.1,x+6.1,zz-1.3,zz+1.3,5.2);for(const y of [0,2.6])prop('container',x,zz,0,1,{y,sx:2.03,col:pick(['#b5482f','#2f6fb5','#3b8b57','#c79a2b','#7d4a8c'],r)});}}
 {const BZ=8,seg=[[955,1040,.14,8],[1040,1120,8,8],[1120,1206,8,.14]];for(const [a,b,c,d] of seg){plats.push({x0:a,x1:b,z0:-BZ,z1:BZ,y0:c,y1:d,ax:'x',pier:1,bridge:1});const n=Math.round((b-a)/14);for(let k=0;k<n;k++){const u=a+(b-a)*k/n,v=a+(b-a)*(k+1)/n,yy=lerp(c,d,(k+.5)/n);if(u<962)continue;if(v>1196)continue;for(const s of [-1,1])box(u,v,s>0?BZ-.3:-BZ,s>0?BZ:-BZ+.3,yy+1.1,yy-1.2);}}
  const A=AIR,st={layer:L.conc2,col:'#e4e8ea',ww:4,fh:5.5,rw:.9,rh:.8,gl:.7};const term=bld({x0:1340,x1:1640,z0:-250,z1:-190,h:13,...st,kind:'civic',ground:1,face:'s',top:true,det:true});bld({x0:1400,x1:1580,z0:-244,z1:-200,y0:13,h:6,...st,kind:'civic',top:true});const p=POIS.find(p=>p.id=='airport');placePoi(p,1340,1640,-250,-190);term.poi=p;
  bld({x0:1690,x1:1700,z0:-225,z1:-215,h:34,layer:L.concrete,col:'#e8eaec',ww:3,fh:6,rw:.2,rh:.3,gl:0,kind:'civic'});bld({x0:1686,x1:1704,z0:-229,z1:-211,y0:34,h:6,layer:L.concrete,col:'#cfd6da',ww:2,fh:6,rw:.96,rh:.7,gl:1,kind:'civic',top:true});
  for(let k=0;k<4;k++)bld({x0:1740+(k%2)*110,x1:1830+(k%2)*110,z0:-250+(k>>1)*90,z1:-190+(k>>1)*90,h:15,layer:L.corr,col:['#c9d2d6','#b7c4ce','#d6d1c4','#aebfae'][k],ww:9,fh:9,rw:.3,rh:.2,gl:0,kind:'shed',face:'s',gable:5});
  flats.push({x0:1230,x1:1980,z0:170,z1:222,layer:L.tarmac,run:1},{x0:1230,x1:1980,z0:86,z1:110,layer:L.tarmac},{x0:1240,x1:1264,z0:110,z1:170,layer:L.tarmac},{x0:1940,x1:1964,z0:110,z1:170,layer:L.tarmac},{x0:1300,x1:1960,z0:-60,z1:86,layer:L.conc2},{x0:1204,x1:1730,z0:-182,z1:-62,layer:L.asphalt},{x0:1204,x1:1300,z0:-62,z1:40,layer:L.asphalt});
  for(let k=0;k<8;k++)tree(1350+k*40,-184,true,1.2);}
 const extra=[{x:1420,z:20,yaw:0,t:'plane',c:'#ffffff'},{x:1500,z:20,yaw:0,t:'plane',c:'#d8482b'},{x:1600,z:20,yaw:0,t:'heli',c:'#e8e8e6'},{x:1430,z:-120,yaw:Math.PI/2,t:'taxi'},{x:1480,z:-120,yaw:Math.PI/2,t:'limo'},{x:1560,z:-120,yaw:Math.PI/2},{x:940,z:40,yaw:0,t:'van'}];
 // ---- spatial hash
 const C=25,H=new Map();const key=(i,j)=>i*4096+j;const put=(o,x0,x1,z0,z1,f)=>{for(let i=Math.floor(x0/C);i<=Math.floor(x1/C);i++)for(let j=Math.floor(z0/C);j<=Math.floor(z1/C);j++){const k=key(i,j);let c=H.get(k);if(!c)H.set(k,c={b:[],c:[],p:[]});c[f].push(o);}};
 for(const b of boxes)put(b,b.x0,b.x1,b.z0,b.z1,'b');for(const c of circles)put(c,c.x-c.r,c.x+c.r,c.z-c.r,c.z+c.r,'c');for(const p of plats)put(p,p.x0,p.x1,p.z0,p.z1,'p');
 const EMPTY={b:[],c:[],p:[]};const cell=(x,z)=>H.get(key(Math.floor(x/C),Math.floor(z/C)))||EMPTY;
 const addBox=(x0,x1,z0,z1,h,y0=0,tag)=>{const b=box(x0,x1,z0,z1,h,y0,tag);put(b,x0,x1,z0,z1,'b');return b;};
 const addCirc=c=>{circles.push(c);put(c,c.x-c.r,c.x+c.r,c.z-c.r,c.z+c.r,'c');return c;};
 const addPlat=p=>{plats.push(p);put(p,p.x0,p.x1,p.z0,p.z1,'p');return p;};
 const platTop=(p,x,z)=>lerp(p.y0,p.y1,clamp(p.ax=='x'?(x-p.x0)/(p.x1-p.x0):(z-p.z0)/(p.z1-p.z0),0,1));
 const onRoad=(x,z)=>{if(x<XW-R||x>XE+R||Math.abs(z)>HALF+R)return false;const i=Math.round(x/P+OX),j=Math.round(z/P+NZ/2),dx=Math.abs(x-RX(i)),dz=Math.abs(z-RZ(j));
  const inX=dx<R,inZ=dz<R;if(!inX&&!inZ)return false;for(const m of MERGED){if(x>RX(m[0])+R&&x<RX(m[0]+m[2])-R&&z>RZ(m[1])+R&&z<RZ(m[1]+m[3])-R)return false;}return true;};
 const base=(x,z)=>{
  if(x>2500)return 0;                                   // interiors live far off to the east
  if(x>=AIR.x0&&x<=AIR.x1&&z>=AIR.z0&&z<=AIR.z1)return .14;
  if(z<-HALF-R){return x>XE+262?-7:hillAt(x,z);}
  if(x>=XW-R&&x<=XE+R&&z<=HALF+R)return onRoad(x,z)?0:.14;
  if(x>XE+R){if(x<XE+62&&z<HALF+R)return .14;return -7;}
  const d=Math.max(z-HALF-R,XW-R-x);                 // beach
  return d<6?.05:.05-(d-6)*(d-6)*.0007-(d-6)*.012;};
 const ground=(x,z,y=1e3)=>{let g=base(x,z);const c=cell(x,z);for(const p of c.p)if(x>=p.x0&&x<=p.x1&&z>=p.z0&&z<=p.z1){const t=platTop(p,x,z);if(t<=y+.75&&t>g)g=t;}
  if(y>3)for(const b of c.b)if(b.h<=y+.8&&b.h>g&&x>=b.x0&&x<=b.x1&&z>=b.z0&&z<=b.z1)g=b.h;return g;};
 // push a circle out of everything solid; calls hit(nx,nz,depth,obj) for each contact
 const collide=(p,rad,y,hgt,hit)=>{let any=false;const i0=Math.floor((p.x-rad)/C),i1=Math.floor((p.x+rad)/C),j0=Math.floor((p.z-rad)/C),j1=Math.floor((p.z+rad)/C);
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const c=H.get(key(i,j));if(!c)continue;
   for(const b of c.b){if(y>=b.h-.35||y+hgt<=b.y0)continue;const qx=clamp(p.x,b.x0,b.x1),qz=clamp(p.z,b.z0,b.z1);let dx=p.x-qx,dz=p.z-qz,d=hyp(dx,dz);if(d>=rad)continue;let dep;
    if(d<1e-6){const a=p.x-b.x0,e=b.x1-p.x,f=p.z-b.z0,g=b.z1-p.z,m=Math.min(a,e,f,g);dx=m==a?-1:m==e?1:0;dz=dx?0:m==f?-1:1;dep=m+rad;}else{dx/=d;dz/=d;dep=rad-d;}
    p.x+=dx*dep;p.z+=dz*dep;any=true;hit&&hit(dx,dz,dep,b);}
   for(const o of c.c){if(o.off||y>=(o.y0||0)+o.h||y+hgt<0)continue;let dx=p.x-o.x,dz=p.z-o.z,d=hyp(dx,dz),m=rad+o.r;if(d>=m)continue;if(d<1e-6){dx=1;dz=0;d=1;}dx/=d;dz/=d;const dep=m-hyp(p.x-o.x,p.z-o.z);if(hit&&hit(dx,dz,dep,o)===false)continue;p.x+=dx*dep;p.z+=dz*dep;any=true;}
   for(const q of c.p){if(p.x+rad<q.x0||p.x-rad>q.x1||p.z+rad<q.z0||p.z-rad>q.z1)continue;const qx=clamp(p.x,q.x0,q.x1),qz=clamp(p.z,q.z0,q.z1),t=platTop(q,qx,qz);if(t<=y+.75||q.pier&&y<t-2.5)continue;let dx=p.x-qx,dz=p.z-qz,d=hyp(dx,dz);if(d<1e-6||d>=rad)continue;dx/=d;dz/=d;p.x+=dx*(rad-d);p.z+=dz*(rad-d);any=true;hit&&hit(dx,dz,rad-d,q);}}
  return any;};
 // ray vs static world. returns distance (or max) and fills out.nx..
 const ray=(ox,oy,oz,dx,dy,dz,max,out)=>{let best=max;const seen=new Set();const steps=Math.ceil(max/(C*.5))+1;let hitObj=null,nx=0,ny=0,nz=0;
  for(let s=0;s<steps;s++){const t=Math.min(s*C*.5,max);if(t>best+C)break;const ci=Math.floor((ox+dx*t)/C),cj=Math.floor((oz+dz*t)/C);
   for(let a=-1;a<=1;a++)for(let b2=-1;b2<=1;b2++){const k=key(ci+a,cj+b2);if(seen.has(k))continue;seen.add(k);const c=H.get(k);if(!c)continue;
    for(const b of c.b){let t0=0,t1=best,ax=-1;const lo=[b.x0,b.y0,b.z0],hi=[b.x1,b.h,b.z1],o=[ox,oy,oz],d=[dx,dy,dz];let ok=true;for(let q=0;q<3;q++){if(Math.abs(d[q])<1e-9){if(o[q]<lo[q]||o[q]>hi[q]){ok=false;break;}}else{let u=(lo[q]-o[q])/d[q],v=(hi[q]-o[q])/d[q];if(u>v)[u,v]=[v,u];if(u>t0){t0=u;ax=q;}if(v<t1)t1=v;if(t0>t1){ok=false;break;}}}
     if(ok&&ax>=0&&t0<best){best=t0;hitObj=b;nx=ax==0?-Math.sign(dx):0;ny=ax==1?-Math.sign(dy):0;nz=ax==2?-Math.sign(dz):0;}}
    for(const o of c.c){if(o.off)continue;const fx=ox-o.x,fz=oz-o.z,A=dx*dx+dz*dz;if(A<1e-9)continue;const B2=fx*dx+fz*dz,CC=fx*fx+fz*fz-o.r*o.r,D=B2*B2-A*CC;if(D<0)continue;const t=(-B2-Math.sqrt(D))/A;if(t>0&&t<best){const y=oy+dy*t;const gy=o.prop?.y||0;if(y>gy&&y<gy+Math.min(o.h,7)){best=t;hitObj=o;const l=o.r;nx=(fx+dx*t)/l;ny=0;nz=(fz+dz*t)/l;}}}}}
  // ground
  if(dy<0||oz+dz*max<-HALF){let prev=0;for(let s=1;s<=60;s++){const t=best*s/60;const x=ox+dx*t,z=oz+dz*t,y=oy+dy*t;const g=ground(x,z,y+1);if(y<g){let a=prev,b=t;for(let k=0;k<10;k++){const m=(a+b)/2;(oy+dy*m<ground(ox+dx*m,oz+dz*m,oy+dy*m+1))?b=m:a=m;}best=b;hitObj='ground';nx=0;ny=1;nz=0;break;}prev=t;}}
  if(out){out.d=best;out.obj=hitObj;out.nx=nx;out.ny=ny;out.nz=nz;}return best;};
 const inCity=(x,z,m=0)=>x>XW-R-m&&x<XE+R+m&&Math.abs(z)<HALF+R+m;const paved=(x,z)=>onRoad(x,z)||x>XE&&z<HALF+R&&x<2500||z<-505&&near(x,z)[0]<8;
 const lotAt=(x,z)=>lots.find(l=>x>=l.X0-R&&x<l.X1+R&&z>=l.Z0-R&&z<l.Z1+R);
 const district=(x,z)=>{if(x>2500)return'';if(x>XE+62)return x<AIR.x0?'Skyway Bridge':'Sundown International';if(z<-1000)return'Mount Halloran';if(z<-HALF-R)return x<-350?'Halloran Pass':'Vista Canyon';if(z>HALF+R)return'Sundown Beach';if(x<XW-R)return'West Shore';if(x>XE+R)return'East Quay';const l=lotAt(x,z);return l?(l.t=='P'&&l.bx<6?'Old Town Green':DISTRICT[l.t]):'';};
 // shortest path over the road graph (list of nodes) for GPS and drivers
 const nearestNode=(x,z)=>{let b=null,bd=1e9;for(const n of nodes){if(n.gone)continue;const d=hyp(n.x-x,n.z-z);if(d<bd){bd=d;b=n;}}return b;};
 const path=(x0,z0,x1,z1)=>{const s=nearestNode(x0,z0),e=nearestNode(x1,z1);const D=new Float64Array(nodes.length).fill(1e9),Pv=new Int32Array(nodes.length).fill(-1),done=new Uint8Array(nodes.length);D[s.id]=0;
  for(;;){let u=-1,b=1e9;for(let i=0;i<nodes.length;i++)if(!done[i]&&D[i]<b){b=D[i];u=i;}if(u<0||u==e.id)break;done[u]=1;for(const id of nodes[u].out){const E=edges[id],v=E.b,nd=D[u]+E.len;if(nd<D[v]){D[v]=nd;Pv[v]=u;}}}
  const out=[];for(let u=e.id;u>=0;u=Pv[u])out.unshift(nodes[u]);return out;};
 return{roads,inCity,paved,extra,buildings:B,boxes,circles,plats,props,lots,flats,nodes,edges,pois,road,hill:{HX0,HZ0,HS,HW,HD,hg,at:hillAt},ground,base,collide,ray,onRoad,lotAt,district,nearestNode,path,addBox,addCirc,addPlat,cell,platTop,nearRoad:near};
}
// signals: phase 0 = north/south green, 1 = east/west green; returns 'g','y','r'
export const CYCLE=26;
export const signal=(node,ns,t)=>{const p=(t+((node.i*7+node.j*11)%13)*2)%CYCLE;const a=ns?p:(p+CYCLE/2)%CYCLE;return a<9.5?'g':a<12?'y':'r';};
