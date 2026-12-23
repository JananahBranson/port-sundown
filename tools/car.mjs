import {NodeIO,Document} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {MeshoptSimplifier,MeshoptEncoder} from 'meshoptimizer';import {meshopt,weld} from '@gltf-transform/functions';
import * as THREE from 'three';import fs from 'fs';
await MeshoptSimplifier.ready;await MeshoptEncoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder});
const d=await io.read(process.argv[2]);
// category -> [r,g,b, paint,rough,metal,light]
const cat=(m,n)=>{const c=m||'';if(/Paint 1/.test(c))return[1,1,1,1,.3,.3,0];if(/Paint 2/.test(c))return[.03,.03,.035,0,.35,.4,0];if(/Interior 3/.test(c))return[.3,.02,.02,0,.7,0,0];if(/Interior|Floormat|Dashboard/.test(c))return[.04,.04,.045,0,.8,0,0];
 if(/Headlight/.test(c))return[1,1,1,0,.1,0,1];if(/Brakelight/.test(c))return[.5,.01,.01,0,.2,0,2];if(/Signal/.test(c))return[.8,.3,.02,0,.2,0,0];if(/Mirror/.test(c))return[.8,.8,.8,0,.05,1,0];if(/Rim|Disc|Mechanical/.test(c))return[.35,.35,.37,0,.3,.9,0];if(/Tire/.test(c))return[.02,.02,.02,0,.9,0,0];return[.05,.05,.055,0,.5,.3,0];};
const out={body:[],glass:[],wheelF:[],};
const skip=/Wiper|Pedal|License|Emblem|Engine|Floormats|HoodInterior|Underside_|BrakePad|DashColumn|SteeringDash|Cylinder/;
let info=[];
for(const n of d.getRoot().listNodes()){const m=n.getMesh();if(!m)continue;let nm=n.getName()||m.getName(),par=n;while(par&&!par.getName())par=par.getParentNode();const full=(par?.getName()||'')+(par?.getParentNode?.()?.getName?.()||'');if(skip.test(full+nm))continue;
 const W=new THREE.Matrix4().fromArray(n.getWorldMatrix()),N=new THREE.Matrix3().getNormalMatrix(W);
 for(const p of m.listPrimitives()){const mat=p.getMaterial()?.getName()||'';const isW=/Wheel/.test(full+nm);const g=/Glass/.test(mat)||/Window|Windshield$|Rearwindow/.test(nm)&&!/Gasket/.test(nm)?'glass':isW?'wheel':'body';if(isW&&!/FrontL/.test(full+nm))continue;
  const P=p.getAttribute('POSITION'),NN=p.getAttribute('NORMAL'),I=p.getIndices().getArray();const pos=new Float32Array(P.getCount()*3),nor=new Float32Array(P.getCount()*3);const v=new THREE.Vector3,e=[];
  for(let i=0;i<P.getCount();i++){v.fromArray(P.getElement(i,e)).applyMatrix4(W).toArray(pos,i*3);v.fromArray(NN.getElement(i,e)).applyMatrix3(N).normalize().toArray(nor,i*3);}
  const tris=I.length/3;const ratio=/Rim|Brake/.test(full+nm)?.16:/Seat|Steering|Cage|Door.0|Pillar/.test(nm)?.2:tris<400?1:.3;
  const [idx,err]=MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(I),pos,3,nor,3,[.4,.4,.4],null,Math.floor(tris*ratio)*3,.012,[]);
  (out[g=='wheel'?'wheelF':g]).push({pos,nor,idx,c:cat(mat,nm)});info.push(nm+'|'+mat+'|'+g+' '+tris+'>'+idx.length/3);}}
if(process.argv[4])console.log(info.join('\n'));
const doc=new Document(),buf=doc.createBuffer(),sc=doc.createScene(),mm=doc.createMaterial('car');
for(const k in out){const map=[],pos=[],nor=[],col=[],kk=[],idx=[];for(const s of out[k]){const re=new Map();for(const i of s.idx){let j=re.get(i);if(j===undefined){j=pos.length/3;re.set(i,j);pos.push(...s.pos.slice(i*3,i*3+3));nor.push(...s.nor.slice(i*3,i*3+3));col.push(s.c[0],s.c[1],s.c[2]);kk.push(...s.c.slice(3));}idx.push(j);}}
 const mx=[9,9,9,-9,-9,-9];for(let i=0;i<pos.length;i++){mx[i%3]=Math.min(mx[i%3],pos[i]);mx[3+i%3]=Math.max(mx[3+i%3],pos[i]);}console.log(k,'tris',idx.length/3,mx.map(x=>x.toFixed(2)).join());
 const A=(t,a)=>doc.createAccessor().setType(t).setArray(a).setBuffer(buf);
 const p=doc.createPrimitive().setMaterial(mm).setIndices(A('SCALAR',new Uint32Array(idx))).setAttribute('POSITION',A('VEC3',new Float32Array(pos))).setAttribute('NORMAL',A('VEC3',new Float32Array(nor))).setAttribute('COLOR_0',A('VEC3',new Float32Array(col))).setAttribute('_K',A('VEC4',new Float32Array(kk)));
 sc.addChild(doc.createNode(k).setMesh(doc.createMesh(k).addPrimitive(p)));}
await io.write(process.argv[3],doc);console.log(fs.statSync(process.argv[3]).size>>10,'KB');
