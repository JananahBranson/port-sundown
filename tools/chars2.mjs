// node chars.mjs <srcdir> <outdir> <shard> <nshards> : slim Rocketbox avatars (drop face shapes, shrink textures, merge)
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {textureCompress,prune,dedup,joinPrimitives,meshopt,weld} from '@gltf-transform/functions';
import {MeshoptDecoder,MeshoptEncoder} from 'meshoptimizer';import * as THREE from 'three';import sharp from 'sharp';import fs from 'fs';
await MeshoptDecoder.ready;await MeshoptEncoder.ready;
const [,,src,out,shard,n,ktx,lev]=process.argv;import {execFileSync} from 'child_process';import {KHRTextureBasisu} from '@gltf-transform/extensions';
export const LIST=`Male_Adult_12 Male_Adult_01 Male_Adult_04 Male_Adult_05 Male_Adult_06 Male_Adult_07 Male_Adult_09 Male_Adult_10 Male_Adult_11 Male_Adult_13 Male_Adult_14 Male_Adult_16 Male_Adult_17 Male_Adult_18 Male_Adult_20
Female_Adult_01 Female_Adult_03 Female_Adult_04 Female_Adult_05 Female_Adult_08 Female_Adult_12 Female_Adult_13 Female_Adult_17 Female_Party_01 Female_Party_02 Business_Female_01 Business_Male_01 Business_Male_03 Business_Male_04 Business_Male_05 Business_Male_06
Construction_Male_01 Construction_Male_07 Delivery_Male_01 Medical_Male_02 Police_Male_03 Police_Male_06 Police_Male_07 Police_Male_02 Police_Female_01 Military_Male_03 Security_Male_01 Sports_Female_02 Sports_Male_04 Male_Adult_02 Male_Adult_03 Male_Adult_08 Female_Adult_02 Female_Adult_07 Female_Adult_09 Female_Adult_11 Female_Adult_14 Female_Adult_15 Business_Female_02 Business_Female_03 Business_Female_04 Business_Male_02 Business_Male_07 Chef_Female_01 Construction_Female_01 Construction_Male_03 Construction_Male_08 Gardener_Male_01 Medical_Female_02 Medical_Female_03 Medical_Male_03 Pilot_Female_01 Pilot_Male_01 Police_Male_04 Security_Female_01 Fire_Male_04 Wood_Male_01 Military_Male_04 Military_Female_01`.split(/\s+/);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
for(let i=+shard;i<LIST.length;i+=+n){const name=LIST[i];if(!ktx&&fs.existsSync(`${out}/${name}.glb`))continue;const PO='Male_Adult_12 Male_Adult_18 Male_Adult_10 Female_Adult_04 Female_Adult_12 Female_Party_02 Business_Male_01 Business_Female_01 Male_Adult_04 Female_Party_01'.split(' ');const big=PO.includes(name),hero=ktx?big:i==0;
 const d=await io.read(`${src}/${name}.${lev||'mid'}.glb`),r=d.getRoot();
 for(const m of r.listMeshes())for(const p of m.listPrimitives()){for(const t of p.listTargets())p.removeTarget(t);}
 for(const m of r.listMeshes())m.setWeights([]);
 for(const m of r.listMaterials()){if(!hero)m.setMetallicRoughnessTexture(null).setRoughnessFactor(.78).setMetallicFactor(0);}
 // move every primitive under the first skinned mesh, joined per material
 const nodes=r.listNodes().filter(x=>x.getMesh());const keep=nodes[0].getMesh();const by=new Map();
 // undo per-mesh quantisation: bake vertices to metres at rest pose and rebuild plain inverse binds
 const J0=nodes[0].getSkin().listJoints(),idx=new Map(J0.map((j,i)=>[j,i]));const buf=r.listBuffers()[0];
 for(const nd of nodes){const sk=nd.getSkin(),J=sk.listJoints(),M=new THREE.Matrix4().fromArray(J[0].getWorldMatrix()).multiply(new THREE.Matrix4().fromArray(sk.getInverseBindMatrices().getElement(0,[])));const NM=new THREE.Matrix3().getNormalMatrix(M),v=new THREE.Vector3,e=[];
  for(const p of nd.getMesh().listPrimitives()){const P=p.getAttribute('POSITION'),N=p.getAttribute('NORMAL'),Jn=p.getAttribute('JOINTS_0'),n=P.getCount(),a=new Float32Array(n*3),b=new Float32Array(n*3),c=new Uint8Array(n*4),uv=p.getAttribute('TEXCOORD_0'),u=new Float32Array(n*2),w=p.getAttribute('WEIGHTS_0'),ww=new Float32Array(n*4);
   for(let i=0;i<n;i++){v.fromArray(P.getElement(i,e)).applyMatrix4(M).toArray(a,i*3);v.fromArray(N.getElement(i,e)).applyMatrix3(NM).normalize().toArray(b,i*3);Jn.getElement(i,e);for(let k=0;k<4;k++)c[i*4+k]=idx.get(J[e[k]]);uv.getElement(i,e);u[i*2]=e[0];u[i*2+1]=e[1];w.getElement(i,e);const s=e[0]+e[1]+e[2]+e[3]||1;for(let k=0;k<4;k++)ww[i*4+k]=e[k]/s;}
   const A=(t,x)=>d.createAccessor().setType(t).setArray(x).setBuffer(buf);p.setAttribute('POSITION',A('VEC3',a)).setAttribute('NORMAL',A('VEC3',b)).setAttribute('JOINTS_0',A('VEC4',c)).setAttribute('TEXCOORD_0',A('VEC2',u)).setAttribute('WEIGHTS_0',A('VEC4',ww));}}
 {const ib=new Float32Array(J0.length*16);J0.forEach((j,i)=>new THREE.Matrix4().fromArray(j.getWorldMatrix()).invert().toArray(ib,i*16));nodes[0].getSkin().setInverseBindMatrices(d.createAccessor().setType('MAT4').setArray(ib).setBuffer(buf));}
 for(const nd of nodes)for(const p of nd.getMesh().listPrimitives()){const k=p.getMaterial();(by.get(k)||by.set(k,[]).get(k)).push(p);nd.getMesh().removePrimitive(p);}
 for(const ps of by.values())keep.addPrimitive(ps.length>1?joinPrimitives(ps):ps[0]);
 for(const nd of nodes.slice(1))nd.dispose();
 if(!ktx)await d.transform(prune(),textureCompress({encoder:sharp,targetFormat:'webp',resize:hero?[1024,1024]:[512,512],quality:82}),meshopt({encoder:MeshoptEncoder,level:'medium'}));
 else{await d.transform(prune(),meshopt({encoder:MeshoptEncoder,level:'medium'}));d.createExtension(KHRTextureBasisu).setRequired(true);let k=0;const sz=big?2048:1024;for(const x of r.listTextures()){const col=r.listMaterials().some(m=>m.getBaseColorTexture()===x),f=`tmpc_${name}_${k++}`;await sharp(x.getImage()).resize(sz,sz).png({compressionLevel:1}).toFile(f+'.png');const a=(await sharp(f+'.png').metadata()).channels==4;execFileSync(ktx,['create','--assign-tf',col?'srgb':'linear','--assign-primaries','bt709','--format',(a?'R8G8B8A8':'R8G8B8')+(col?'_SRGB':'_UNORM'),'--generate-mipmap','--encode','uastc','--uastc-quality','1','--zstd','18','--threads','1',f+'.png',f+'.ktx2'],{stdio:'pipe'});x.setImage(new Uint8Array(fs.readFileSync(f+'.ktx2'))).setMimeType('image/ktx2');fs.unlinkSync(f+'.png');fs.unlinkSync(f+'.ktx2');}}
 await io.write(`${out}/${name}.glb`,d);
 const nn=r.listNodes().filter(x=>x.getMesh());console.log(name,fs.statSync(`${out}/${name}.glb`).size>>10,'KB prims',nn.map(x=>x.getMesh().listPrimitives().length).join());}
