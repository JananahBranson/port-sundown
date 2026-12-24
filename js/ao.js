// Screen-space ambient occlusion from the depth buffer: darkens creases, corners and the ground under cars.
import * as THREE from 'three';import {Pass,FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
export class AOPass extends Pass{
 constructor(cam){super();this.cam=cam;const vs='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';this.rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.UnsignedByteType});
  this.ao=new THREE.ShaderMaterial({uniforms:{d:{value:null},P:{value:cam.projectionMatrix},I:{value:cam.projectionMatrixInverse},px:{value:new THREE.Vector2}},vertexShader:vs,depthTest:false,depthWrite:false,fragmentShader:`varying vec2 v;uniform sampler2D d;uniform mat4 P,I;uniform vec2 px;
vec3 pos(vec2 u){float z=texture2D(d,u).r;vec4 p=I*vec4(vec3(u,z)*2.-1.,1.);return p.xyz/p.w;}
void main(){float z=texture2D(d,v).r;if(z>=.99999){gl_FragColor=vec4(1.,1.,0.,1.);return;}vec3 p=pos(v);vec3 a=pos(v+vec2(px.x,0.))-p,b=p-pos(v-vec2(px.x,0.)),c=pos(v+vec2(0.,px.y))-p,e=p-pos(v-vec2(0.,px.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));
 float R=clamp(-p.z*.035,.35,1.6),o=0.,r0=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831;float sr=R*P[1][1]*.5/-p.z;if(sr<px.y*2.){gl_FragColor=vec4(1.,clamp(-p.z/400.,0.,1.),0.,1.);return;}
 for(int i=0;i<12;i++){float f=(float(i)+.5)/12.,t=r0+float(i)*2.39996;vec2 u=v+vec2(cos(t)*px.x/px.y,sin(t))*sr*sqrt(f);vec3 q=pos(u)-p;float l=length(q);o+=max(0.,dot(n,q)/(l+1e-4)-.12)*smoothstep(R*1.6,R*.2,l);}
 gl_FragColor=vec4(clamp(1.-o/12.*2.1,0.,1.),clamp(-p.z/400.,0.,1.),0.,1.);}`});
  this.mix=new THREE.ShaderMaterial({uniforms:{t:{value:null},a:{value:this.rt.texture},px:{value:new THREE.Vector2}},vertexShader:vs,depthTest:false,depthWrite:false,fragmentShader:`varying vec2 v;uniform sampler2D t,a;uniform vec2 px;void main(){vec2 c=texture2D(a,v).rg;float s=0.,w=0.;for(int x=-2;x<=2;x++)for(int y=-2;y<=2;y++){vec2 q=texture2D(a,v+vec2(x,y)*px).rg;float k=exp(-abs(q.g-c.g)*400.);s+=q.r*k;w+=k;}float o=s/w;vec4 col=texture2D(t,v);float l=dot(col.rgb,vec3(.3,.6,.1));o=mix(o,1.,smoothstep(1.,3.,l));gl_FragColor=vec4(col.rgb*mix(vec3(o),vec3(1.),.08),col.a);}`});this.fs=new FullScreenQuad();}
 setSize(w,h){const a=Math.max(1,w>>1),b=Math.max(1,h>>1);this.rt.setSize(a,b);this.ao.uniforms.px.value.set(1/a,1/b);this.mix.uniforms.px.value.set(1/a,1/b);}
 render(r,wb,rb){this.ao.uniforms.d.value=rb.depthTexture;this.fs.material=this.ao;r.setRenderTarget(this.rt);this.fs.render(r);this.mix.uniforms.t.value=rb.texture;this.fs.material=this.mix;r.setRenderTarget(this.renderToScreen?null:wb);this.fs.render(r);}
}
