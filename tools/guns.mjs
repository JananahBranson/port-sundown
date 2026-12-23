// low-poly CC0 guns -> one vertex-coloured mesh each, barrel +Z, grip at origin, real-world scale
import {NodeIO,Document} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import * as THREE from 'three';import fs from 'fs';import {textureCompress,simplify,weld,prune} from '@gltf-transform/functions';import sharp from 'sharp';import {MeshoptSimplifier} from 'meshoptimizer';
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);const [,,dir,ph,out]=process.argv;
const doc=new Document(),buf=doc.createBuffer(),sc=doc.createScene(),mm=doc.createMaterial('gun').setRoughnessFactor(.42).setMetallicFactor(.55);
const S=[['pistol','q-guns50-pistol-1',.21,'q'],['revolver','q-guns50-revolver-2',.27,'q'],['smg','q-guns50-submachinegun-2',.62,'q'],['rifle','q-guns50-assaultrifle2-1',.88,'q'],['ak','q-guns50-assaultrifle-2',.88,'q'],['shotgun','q-guns50-shotgun-2',1.0,'q'],['sniper','q-guns50-sniperrifle-3',1.18,'q'],['rpg','k-weapon-rocketlauncherside',1.15,'k'],['grenade','k-weapon-grenade',.13,'y'],['knife','k-weapon-knife-sharp',.3,'y']];
for(const [name,f,len,kind] of S){const d=await io.read(`${dir}/${f}.glb`);const pos=[],nor=[],col=[],idx=[];const v=new THREE.Vector3;const mn=new THREE.Vector3(9,9,9),mx=new THREE.Vector3(-9,-9,-9);const R=new THREE.Matrix4();if(kind=='q')R.makeRotationY(-Math.PI/2);
 for(const n of d.getRoot().listNodes()){const m=n.getMesh();if(!m)continue;const W=new THREE.Matrix4().fromArray(n.getWorldMatrix()).premultiply(R),N=new THREE.Matrix3().getNormalMatrix(W);
  for(const p of m.listPrimitives()){const b=pos.length/3,P=p.getAttribute('POSITION'),NN=p.getAttribute('NORMAL'),c=p.getMaterial().getBaseColorFactor(),e=[];for(let i=0;i<P.getCount();i++){v.fromArray(P.getElement(i,e)).applyMatrix4(W);mn.min(v);mx.max(v);pos.push(v.x,v.y,v.z);v.fromArray(NN.getElement(i,e)).applyMatrix3(N).normalize();nor.push(v.x,v.y,v.z);const k=kind=='q'?1.3:kind=='k'?.18:.3;col.push(...c.slice(0,3).map(x=>x*k+(kind=='q'?.012:0)));}
   for(const i of p.getIndices().getArray())idx.push(b+i);}}
 const s=len/(kind=='y'?mx.y-mn.y:mx.z-mn.z);for(let i=0;i<pos.length;i++)pos[i]*=s;
 const A=(t,a)=>doc.createAccessor().setType(t).setArray(a).setBuffer(buf);
 sc.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(doc.createPrimitive().setMaterial(mm).setIndices(A('SCALAR',new Uint16Array(idx))).setAttribute('POSITION',A('VEC3',new Float32Array(pos))).setAttribute('NORMAL',A('VEC3',new Float32Array(nor))).setAttribute('COLOR_0',A('VEC3',new Float32Array(col))))));
 console.log(name,'z',(mn.z*s).toFixed(2),(mx.z*s).toFixed(2),'y',(mn.y*s).toFixed(2),(mx.y*s).toFixed(2));}
await io.write(out+'/guns.glb',doc);
for(const n of ['baseball_bat','machete']){const d=await io.read(`${ph}/${n}/${n}.gltf`);await d.transform(textureCompress({encoder:sharp,targetFormat:'webp',resize:[512,512],quality:80}));await io.write(`${out}/${n}.glb`,d);}
