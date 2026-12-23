import fs from 'fs';import * as THREE from 'three';
globalThis.window=globalThis;globalThis.self=globalThis;globalThis.document={createElementNS:()=>({addEventListener(){},removeEventListener(){}}),createElement:()=>({})};
console.warn=()=>{};
const {FBXLoader}=await import('three/examples/jsm/loaders/FBXLoader.js');
import {NodeIO,Document} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {MeshoptDecoder,MeshoptEncoder} from 'meshoptimizer';
import {resample,meshopt,quantize,prune} from '@gltf-transform/functions';
await MeshoptDecoder.ready;await MeshoptEncoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
const [,,U1,U2,AV,RBM,RBF,OUT]=process.argv;
// target rest skeleton
const av=await io.read(AV);const T={};
const V=a=>new THREE.Vector3(...a),Q=a=>new THREE.Quaternion(...a);
{const go=(n,pq,pp,par)=>{const q=pq.clone().multiply(Q(n.getRotation())),p=V(n.getTranslation()).applyQuaternion(pq).add(pp);T[n.getName()]={q,p,par,lq:Q(n.getRotation()),lp:V(n.getTranslation())};for(const c of n.listChildren())go(c,q,p,n.getName());};
for(const n of av.getRoot().listScenes()[0].listChildren())go(n,new THREE.Quaternion,new THREE.Vector3,null);}
const M={'Bip01 Pelvis':'pelvis','Bip01 Spine':'spine_01','Bip01 Spine1':'spine_02','Bip01 Spine2':'spine_03','Bip01 Neck':'neck_01','Bip01 Head':'Head'};
const child={};
for(const [s,S] of [['l','L'],['r','R']]){const m=(b,a,ca,cb)=>{M[`Bip01 ${S} ${b}`]=`${a}_${s}`;if(ca)child[`Bip01 ${S} ${b}`]=[`Bip01 ${S} ${ca}`,`${cb}_${s}`];};
 m('Clavicle','clavicle');m('UpperArm','upperarm','Forearm','lowerarm');m('Forearm','lowerarm','Hand','hand');m('Hand','hand','Finger2','middle_01');
 m('Thigh','thigh','Calf','calf');m('Calf','calf','Foot','foot');m('Foot','foot');m('Toe0','ball');
 ['thumb','index','middle','ring','pinky'].forEach((f,i)=>{m(`Finger${i}`,`${f}_01`,`Finger${i}1`,`${f}_02`);m(`Finger${i}1`,`${f}_02`,`Finger${i}2`,`${f}_03`);m(`Finger${i}2`,`${f}_03`);});}
const order=Object.keys(T).filter(k=>M[k]);
const doc=new Document();const buf=doc.createBuffer();const scene=doc.createScene();const nodes={};
for(const k in T){if(!k.startsWith('Bip01'))continue;nodes[k]=doc.createNode(k).setTranslation(T[k].lp.toArray()).setRotation(T[k].lq.toArray());}
for(const k in nodes){const p=nodes[T[k].par];p?p.addChild(nodes[k]):scene.addChild(nodes[k]);}
const addClip=(name,times,tracks)=>{const a=doc.createAnimation(name);const inp=doc.createAccessor().setType('SCALAR').setArray(new Float32Array(times)).setBuffer(buf);
 for(const t of tracks){const s=doc.createAnimationSampler().setInput(inp).setOutput(doc.createAccessor().setType(t.path=='rotation'?'VEC4':'VEC3').setArray(t.arr).setBuffer(buf)).setInterpolation('LINEAR');a.addSampler(s);a.addChannel(doc.createAnimationChannel().setTargetNode(nodes[t.node]).setTargetPath(t.path).setSampler(s));}};
const hipT=T['Bip01 Pelvis'].p.y;
function dedrift(pos,n,all){const dx=pos[(n-1)*3]-pos[0],dz=pos[(n-1)*3+2]-pos[2];const x0=pos[0],z0=pos[2];for(let i=0;i<n;i++){const f=i/(n-1);if(all){pos[i*3]=0;pos[i*3+2]=0}else{pos[i*3]-=x0+dx*f;pos[i*3+2]-=z0+dz*f;}}return Math.hypot(dx,dz);}
const PICK={Idle_Loop:'idle',Walk_Loop:'walk',Jog_Fwd_Loop:'jog',Sprint_Loop:'sprint',Jump_Start:'jump',Jump_Loop:'fall',Jump_Land:'land',Crouch_Idle_Loop:'crouch',Crouch_Fwd_Loop:'crouchwalk',Pistol_Idle_Loop:'gunidle',Pistol_Aim_Neutral:'aim',Pistol_Shoot:'shoot',Pistol_Reload:'reload',Punch_Jab:'jab',Punch_Cross:'cross',Melee_Hook:'hook',Hit_Chest:'hit',Hit_Head:'hithead',Hit_Knockback:'knock',Death01:'death',Roll:'roll',Driving_Loop:'drive',Sitting_Idle_Loop:'sit',Sitting_Talking_Loop:'sittalk',Swim_Fwd_Loop:'swim',Swim_Idle_Loop:'swimidle',Dance_Loop:'dance',Interact:'interact',PickUp_Table:'pickup',Sword_Attack:'swing',Sword_Regular_A:'swing2',Idle_Talking_Loop:'talk',OverhandThrow:'throw',LayToIdle:'getup',Idle_FoldArms_Loop:'foldarms',Idle_TalkingPhone_Loop:'phone',Consume:'consume'};
for(const f of [U1,U2]){const b=fs.readFileSync(f);const o=new FBXLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'');
 const B={};o.traverse(n=>{if(n.isBone)B[n.name]=n;});const mix=new THREE.AnimationMixer(o);
 const pose=(clip,t)=>{mix.stopAllAction();const a=mix.clipAction(clip);a.reset().play();a.setLoop(THREE.LoopOnce);a.clampWhenFinished=true;mix.setTime(t);o.updateMatrixWorld(true);};
 const find=n=>o.animations.find(a=>a.name.split('|').pop()==n);
 pose(find('A_TPose'),0);
 const wq=n=>B[n].getWorldQuaternion(new THREE.Quaternion),wp=n=>B[n].getWorldPosition(new THREE.Vector3);
 const toe=wp('ball_l').sub(wp('foot_l'));const yaw=Math.atan2(toe.x,toe.z);const left=wp('hand_l');const hipS=wp('pelvis').y;
 console.log('src',f.split('/').pop(),'toe',toe.toArray().map(x=>x.toFixed(2)),'lhand',left.toArray().map(x=>x.toFixed(2)),'hip',hipS,'tgt hip',hipT,'tgt lhand',T['Bip01 L Hand'].p.toArray().map(x=>x.toFixed(2)));
 const R=Math.abs(yaw)>.8?new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),-Math.round(yaw/(Math.PI/2))*Math.PI/2):new THREE.Quaternion;
 const S0inv={},Ta={},Cr={};
 for(const k of order){S0inv[k]=R.clone().multiply(wq(M[k])).invert();Ta[k]=T[k].q.clone();
  if(child[k]){const dT=T[child[k][0]].p.clone().sub(T[k].p).normalize(),dS=wp(child[k][1]).sub(wp(M[k])).applyQuaternion(R).normalize();const par=/Finger|Hand|Forearm|Calf/.test(k)?Cr[T[k].par]:null;const base=par?par.clone():new THREE.Quaternion();const d2=dT.clone().applyQuaternion(base);Cr[k]=new THREE.Quaternion().setFromUnitVectors(d2,dS).multiply(base);Ta[k]=Cr[k].clone().multiply(T[k].q);}else if(/Finger/.test(k)&&Cr[T[k].par]){Cr[k]=Cr[T[k].par];Ta[k]=Cr[k].clone().multiply(T[k].q);}}
 for(const [src,name] of Object.entries(PICK)){const clip=find(src);if(!clip)continue;const n=Math.max(2,Math.round(clip.duration*30)+1);const times=[],rot={},pos=new Float32Array(n*3);for(const k of order)rot[k]=new Float32Array(n*4);const prev={};
  mix.stopAllAction();mix.uncacheRoot(o);const act=mix.clipAction(clip);act.setLoop(THREE.LoopOnce);act.clampWhenFinished=true;act.play();
  for(let i=0;i<n;i++){const t=Math.min(clip.duration*.9999,i/(n-1)*clip.duration);times.push(i/(n-1)*clip.duration);act.time=t;act.paused=false;act.enabled=true;mix.update(0);o.updateMatrixWorld(true);
   const W={};
   for(const k in T){const par=T[k].par,pw=par?W[par]:new THREE.Quaternion();
    if(M[k]){W[k]=R.clone().multiply(wq(M[k])).multiply(S0inv[k]).multiply(Ta[k]);const l=pw.clone().invert().multiply(W[k]);if(prev[k]&&prev[k].dot(l)<0)l.set(-l.x,-l.y,-l.z,-l.w);prev[k]=l.clone();l.toArray(rot[k],i*4);}
    else W[k]=pw.clone().multiply(T[k].lq);}
   const p=wp('pelvis').applyQuaternion(R).multiplyScalar(hipT/hipS);p.toArray(pos,i*3);}
  const drift=dedrift(pos,n,false===true);
  addClip(name,times,[...order.map(k=>({node:k,path:'rotation',arr:rot[k]})),{node:'Bip01 Pelvis',path:'translation',arr:pos}]);
  console.log(name,clip.duration.toFixed(2),'drift',drift.toFixed(2),'y0',pos[1].toFixed(2));}
}
// copy selected Rocketbox native clips
for(const [f,pre] of [[RBM,'m_'],[RBF,'f_']]){const d=await io.read(f);for(const a of d.getRoot().listAnimations()){const nm=a.getName();if(!['idle','idle_look_around','walk','stroll','talk','listen','phone_text','drink','wave','sit_chair_idle','sit_table_idle'].includes(nm))continue;
 const tr=[];let times,dur;for(const c of a.listChannels()){const k=c.getTargetNode().getName();if(!M[k])continue;const s=c.getSampler();const path=c.getTargetPath();if(path=='scale'||(path=='translation'&&k!='Bip01 Pelvis'))continue;
  // resample at 20fps
  const ia=s.getInput(),oa=s.getOutput();const N=ia.getCount();const D=ia.getScalar(N-1);dur=D;const n=Math.round(D*20)+1;const sz=path=='rotation'?4:3;const arr=new Float32Array(n*sz);let j=0;const e0=[],e1=[];const tt=[];
  for(let i=0;i<n;i++){const t=i/(n-1)*D;tt.push(t);while(j<N-2&&ia.getScalar(j+1)<t)j++;const t0=ia.getScalar(j),t1=ia.getScalar(Math.min(N-1,j+1));const u=t1>t0?Math.min(1,Math.max(0,(t-t0)/(t1-t0))):0;oa.getElement(j,e0);oa.getElement(Math.min(N-1,j+1),e1);
   if(sz==4){const q=Q(e0).slerp(Q(e1),u);q.toArray(arr,i*4);}else for(let c=0;c<3;c++)arr[i*3+c]=e0[c]+(e1[c]-e0[c])*u;}
  if(path=='translation')console.log(pre+nm,D.toFixed(2),'drift',dedrift(arr,n).toFixed(2),'spd',0);times=tt;tr.push({node:k,path,arr});}
 addClip(pre+nm,times,tr);}}
await doc.transform(resample(),meshopt({encoder:MeshoptEncoder,level:'medium'}));
await io.write(OUT,doc);console.log('out KB',fs.statSync(OUT).size>>10);
