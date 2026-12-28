import * as T from 'three';
import {TAU,clamp,mix,step,R} from './kit.js';
const {PI,sin,cos,abs,max,min}=Math,FOV=32,TAN=Math.tan(FOV*PI/360);
const cv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
const gold=o=>new T.MeshStandardMaterial({color:0xf0b64a,metalness:1,roughness:.25,...o});
const gem=c=>new T.MeshPhysicalMaterial({color:c,metalness:.25,roughness:.06,clearcoat:1,envMapIntensity:1.5,emissive:c,emissiveIntensity:.16,flatShading:true});
const pearl=()=>new T.MeshPhysicalMaterial({color:0xfff1dd,roughness:.24,metalness:.05,clearcoat:1,clearcoatRoughness:.15});
const M=(g,m,x=0,y=0,z=0,p)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);p&&p.add(o);return o};
const D=new T.Object3D();
const inst=(g,m,list,p)=>{const o=new T.InstancedMesh(g,m,list.length);list.forEach((a,i)=>{D.position.set(a.x||0,a.y||0,a.z||0);D.rotation.set(a.rx||0,a.ry||0,a.rz||0);D.scale.set(a.sx??a.s??1,a.sy??a.s??1,a.sz??a.s??1);D.updateMatrix();o.setMatrixAt(i,D.matrix)});o.frustumCulled=false;p.add(o);return o};
const ring=(n,r,f,o=0)=>[...Array(n).keys()].map(i=>{const a=(i+o)/n*TAU+PI/2;return{x:cos(a)*r,y:sin(a)*r,rz:a-PI/2,...f?.(i,a)}});
const petal=(w,h,d=.06,b=.03)=>{const s=new T.Shape();s.moveTo(0,0);s.bezierCurveTo(w,h*.25,w*.8,h*.7,0,h);s.bezierCurveTo(-w*.8,h*.7,-w,h*.25,0,0);return new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:3,curveSegments:14})};
const gemG=new T.SphereGeometry(1,9,6),ballG=new T.SphereGeometry(1,16,12);

/* one feather, painted barb by barb */
const G4=['#d9a33a','#8a5a16'],HUES={
 green:{in:[22,106,76],up:[20,136,122],e:[G4,['#8bd06a','#1f7d4c'],['#f7c457','#b8701d'],['#37d3cf','#0c7f92']],h:'#0b1f58'},
 haldi:{in:[186,84,8],up:[230,138,20],e:[['#c9661a','#8e3a0c'],['#ffe07a','#e59a1a'],['#e2611f','#9c2412'],['#fff0b4','#f2b33a']],h:'#7a1022'},
 mehendi:{in:[62,104,30],up:[134,166,58],e:[G4,['#5e9a3c','#2a5c22'],['#f1dc8c','#b98f35'],['#2f7d4a','#0f4a2c']],h:'#3a1508'},
 sangeet:{in:[150,16,84],up:[226,60,132],e:[G4,['#ffb45a','#d8662a'],['#a0165e','#5e0a3c'],['#4fd6cc','#12858c']],h:'#33093a'},
 vivah:{in:[124,10,24],up:[204,34,40],e:[G4,['#ffd27a','#d98a2a'],['#a3142a','#5c0815'],['#ffe9b4','#efb352']],h:'#4a0410'},
 night:{in:[14,54,116],up:[34,112,186],e:[['#e6cf9a','#9a7a3c'],['#2a86c8','#0f4a86'],['#f0dca4','#b8934a'],['#43cfd0','#0d7288']],h:'#070f38'}};
const plume=(c,W=384)=>cv(W,W*4,(g,w,h)=>{g.scale(w/384,w/384);w=384;h=1536;const cx=w/2,ey=235;for(let i=0;i<1100;i++){const t=i/1100,y=52+t*(h-72),up=.55+.8*(1-t),near=max(0,1-abs(y-ey)/250),len=(48+112*Math.pow(1-t,.8)+30*near)*(.86+R(.16))*(y<ey?Math.sqrt(max(.03,1-((ey-y)/188)**2))*.78:mix(.78,1,min(1,(y-ey)/330)));for(const k of[-1,1]){const l=g.createLinearGradient(cx,0,cx+k*len,0),hue=c.in.map((v,i)=>v+(c.up[i]-v)*(t<.35?.55+t:.3)+R(30,-8)|0).join();l.addColorStop(0,`rgba(${150+R(50)},${120+R(30)},50,1)`);l.addColorStop(.25,`rgba(${hue},1)`);l.addColorStop(.85,`rgba(${c.up.map(v=>v+R(36,-12)|0).join()},1)`);l.addColorStop(1,'rgba(222,176,76,.9)');g.strokeStyle=l;g.lineWidth=2.1;g.beginPath();g.moveTo(cx,y+40);g.quadraticCurveTo(cx+k*len*.5,y+20,cx+k*len,y-len*up*.55);g.stroke()}}
  g.strokeStyle='#f3deb0';g.lineWidth=6;g.beginPath();g.moveTo(cx,h);g.lineTo(cx,ey+40);g.stroke();
  const el=(rx,ry,dy,a,b)=>{const l=g.createRadialGradient(cx-rx*.3,ey+dy-ry*.35,2,cx,ey+dy,ry);l.addColorStop(0,a);l.addColorStop(1,b);g.fillStyle=l;g.beginPath();g.ellipse(cx,ey+dy,rx,ry,0,0,TAU);g.fill()};el(116,146,0,...c.e[0]);el(100,128,3,...c.e[1]);el(84,106,8,...c.e[2]);el(64,80,14,...c.e[3]);
  g.fillStyle=c.h;g.beginPath();g.moveTo(cx,ey+72);g.bezierCurveTo(cx-62,ey+44,cx-52,ey-34,cx-14,ey-26);g.quadraticCurveTo(cx,ey-22,cx,ey-6);g.quadraticCurveTo(cx,ey-22,cx+14,ey-26);g.bezierCurveTo(cx+52,ey-34,cx+62,ey+44,cx,ey+72);g.fill();
  // fine barbs run through the eye as well, so it is feather and not enamel
  g.globalAlpha=.16;g.lineWidth=1.3;for(let i=0;i<170;i++){const y=ey+150-i*1.75,q=1-((y-ey)/146)**2;if(q<=0)continue;const len=112*Math.sqrt(q);for(const k of[-1,1]){g.strokeStyle=i%2?'#fff3c4':'#04201f';g.beginPath();g.moveTo(cx,y+20);g.quadraticCurveTo(cx+k*len*.5,y+8,cx+k*len,y-22);g.stroke()}}g.globalAlpha=1;
  g.strokeStyle='rgba(255,226,150,.8)';g.lineWidth=2.5;g.beginPath();g.ellipse(cx,ey+8,84,106,0,0,TAU);g.stroke()});
// a single feather, one unit wide and one tall, cupped and bowed; every feather in the story is this one, placed
const leaf=()=>{const g=new T.PlaneGeometry(1,1,4,16);g.translate(0,.5,0);const p=g.attributes.position;for(let i=0;i<p.count;i++){const t=p.getY(i),x=p.getX(i);p.setZ(i,.05*t*t-abs(x)*.05)}g.computeVertexNormals();return g};
const U={uT:{value:0},uS:{value:1}};
const plumage=(map,n,tp=.8)=>{const u={uW:{value:-9},uP:{value:tp},...U},m=new T.MeshStandardMaterial({map,side:2,metalness:.28,roughness:.5,envMapIntensity:.72,alphaTest:.35,alphaToCoverage:true});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader='attribute float aP;uniform float uT,uS,uP;varying float vH,vL;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvH=position.y;vL=length(instanceMatrix[1].xyz);transformed.x*=mix(uP,1.,smoothstep(0.,.8,vH));transformed.x+=(sin(uT*1.05+aP)+.4*sin(uT*2.3+aP*1.7))*.075*uS*vH*vH;transformed.z+=sin(uT*.9+aP*1.3)*.022*uS*vH*vH;');
    s.fragmentShader='uniform float uW;varying float vH,vL;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb*=mix(.32,1.,smoothstep(.0,.55,vH));').replace('#include <emissivemap_fragment>','float b_=smoothstep(.75,0.,abs(vH*vL-uW));totalEmissiveRadiance+=vec3(1.,.78,.4)*b_*b_*(diffuseColor.rgb*1.5+.05);')};
  const g=leaf();g.setAttribute('aP',new T.InstancedBufferAttribute(new Float32Array(n).map(()=>R(TAU)),1));const o=new T.InstancedMesh(g,m,n);o.frustumCulled=false;o.instanceColor=new T.InstancedBufferAttribute(new Float32Array(n*3).fill(1),3);o.wave=u.uW;return o};
const q1=new T.Quaternion,q2=new T.Quaternion,v1=new T.Vector3,v2=new T.Vector3,m4=new T.Matrix4,X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1);

const plaqueShape=(w,h)=>{const s=new T.Shape(),a=w/2,b=h/2,n=.16*h;s.moveTo(-a+n,-b);s.lineTo(a-n,-b);s.quadraticCurveTo(a-n,-b+n,a,-b+n);s.lineTo(a+.12*h,0);s.lineTo(a,b-n);s.quadraticCurveTo(a-n,b-n,a-n,b);s.lineTo(-a+n,b);s.quadraticCurveTo(-a+n,b-n,-a,b-n);s.lineTo(-a-.12*h,0);s.lineTo(-a,-b+n);s.quadraticCurveTo(-a+n,-b+n,-a+n,-b);return s};
const plaque=(w,h,face)=>{const g=new T.Group(),s=plaqueShape(w,h);M(new T.ExtrudeGeometry(s,{depth:.08,bevelSize:.05,bevelThickness:.05,bevelSegments:5}),gold(),0,0,0,g);const f=M(new T.ExtrudeGeometry(s,{depth:.05,bevelEnabled:false}),face,0,0,.1,g);f.scale.set(.93,.84,1);return g};
/* the same lettering as on the page: Elsie in gold leaf, written from left to right, with a light that passes over it */
const LEAF=[[.12,'#fffaf0'],[.42,'#ffedc4'],[.68,'#ffcb70'],[.92,'#fff0cc']];
const ink=(t,em,x,y,z,p,flat)=>{const px=300;let W,H;const f=`${px}px Elsie`,map=cv(4,4,(g)=>{const c=g.canvas;g.font=f;let m=g.measureText(t);const l=m.actualBoundingBoxLeft,r=m.actualBoundingBoxRight,a=m.actualBoundingBoxAscent,b=m.actualBoundingBoxDescent,q=36;W=c.width=Math.ceil(l+r+q*2);H=c.height=Math.ceil(a+b+q*2);g.font=f;const G=g.createLinearGradient(0,q+a-px*.76,0,q+a+px*.24);LEAF.forEach(s=>G.addColorStop(...s));g.save();g.shadowColor='rgba(20,0,10,.55)';g.shadowBlur=px*.07;g.shadowOffsetY=px*.05;g.fillStyle='#a3602a';g.fillText(t,q+l,q+a+px*.022);g.restore();g.fillStyle=flat||G;g.fillText(t,q+l,q+a)});
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,uniforms:{map:{value:map},w:{value:1},s:{value:-1}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform sampler2D map;uniform float w,s;varying vec2 u;void main(){vec4 c=texture2D(map,u);float b=smoothstep(.14,0.,abs(u.x+u.y*.18-s));gl_FragColor=vec4(c.rgb,c.a*(1.-smoothstep(w*1.3-.3,w*1.3,u.x)));gl_FragColor.rgb+=vec3(.35,.32,.26)*b;\n#include <colorspace_fragment>\n}'});
  const o=new T.Mesh(new T.PlaneGeometry(W/px*em,H/px*em),m);o.position.set(x,y,z);o.renderOrder=9;p.add(o);return m.uniforms};
const soft=()=>cv(256,256,(g,w)=>{const l=g.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);for(let i=0;i<=12;i++){const t=i/12;l.addColorStop(t,`rgba(0,0,0,${(1-t)**2*(1+2*t)})`)}g.fillStyle=l;g.fillRect(0,0,w,w)});

/* the palace asleep across the lake, and the marble terrace */
const skyline=(A='#0b4a48',B='#0a4241',C='#073433',on='#ffcf78',off='#0c3b3c')=>cv(2048,512,(g,w,h)=>{const dome=(x,b,r,c)=>{g.fillStyle=c;g.beginPath();g.moveTo(x-r,b);g.bezierCurveTo(x-r*1.25,b-r*.9,x-r*.3,b-r*1.15,x,b-r*1.75);g.bezierCurveTo(x+r*.3,b-r*1.15,x+r*1.25,b-r*.9,x+r,b);g.fill();g.fillRect(x-1.5,b-r*2.1,3,r*.5);g.beginPath();g.arc(x,b-r*1.85,r*.09,0,TAU);g.fill()},win=(x,y,s,lit)=>{g.fillStyle=lit?on:off;g.beginPath();g.moveTo(x-s,y);g.lineTo(x-s,y-s*2);g.quadraticCurveTo(x-s*.8,y-s*3,x,y-s*3.6);g.quadraticCurveTo(x+s*.8,y-s*3,x+s,y-s*2);g.lineTo(x+s,y);g.fill()};
  const block=(x,ww,t,c,lit)=>{g.fillStyle=c;g.fillRect(x,t,ww,h-t);for(let k=0;k<ww/14-1;k++){g.beginPath();g.arc(x+7+k*14,t,6,PI,TAU);g.fill()}g.fillStyle='rgba(240,190,100,.28)';g.fillRect(x,t+10,ww,2);for(let y=t+52;y<h-6;y+=46)for(let q=x+20;q<x+ww-12;q+=30)win(q,y,6,R()<lit)};
  const row=(base,c,n,lit)=>{for(let i=0;i<n;i++){const ww=w/n,x=i*ww,t=base-R(80,0);block(x-2,ww+4,t,c,lit);if(i%2){const r=R(30,20);for(const k of[-1,1]){g.fillStyle=c;g.fillRect(x+ww/2+k*r*.8-2,t-30,4,32)}g.fillRect(x+ww/2-r*1.1,t-32,r*2.2,5);dome(x+ww/2,t-31,r,c)}}};
  row(330,A,13,.3);block(w/2-300,600,270,B,.6);dome(w/2,271,92,B);for(const k of[-1,1]){block(w/2+k*240-38,76,205,B,.7);dome(w/2+k*240,206,40,B)}row(420,C,17,.42)});
const terrace=()=>cv(1024,1024,(g,w)=>{g.translate(w/2,w/2);g.fillStyle='#0b3f3b';g.fillRect(-w/2,-w/2,w,w);const p=(n,r0,r1,wd,c,o=0)=>{g.fillStyle=c;for(let i=0;i<n;i++){g.save();g.rotate((i+o)/n*TAU);g.beginPath();g.moveTo(0,-r0);g.quadraticCurveTo(wd,-(r0+r1)/2,0,-r1);g.quadraticCurveTo(-wd,-(r0+r1)/2,0,-r0);g.fill();g.restore()}},c=(r,l,s)=>{g.strokeStyle=s;g.lineWidth=l;g.beginPath();g.arc(0,0,r,0,TAU);g.stroke()};p(24,190,330,32,'#e9d3a2');p(24,200,318,22,'#17635a');p(24,240,300,9,'#e9d3a2');c(178,8,'#e0a94c');c(342,5,'#e0a94c');p(48,352,404,14,'#c98c3a');c(414,5,'#e0a94c');p(36,424,498,28,'#e9d3a2');p(36,432,488,18,'#0b3f3b');c(506,6,'#e0a94c')});


const place=(o,i,a,tilt,r0,z,wd,L,twist=0)=>{q1.setFromAxisAngle(X,tilt).multiply(q2.setFromAxisAngle(Z,a));v1.set(0,r0,z).applyQuaternion(q1);if(twist)q1.multiply(q2.setFromAxisAngle(Y,twist));m4.compose(v1,q1,v2.set(wd,L,L));o.setMatrixAt(i,m4)};
// a limb: a tube along a curve whose thickness changes
const limb=(pts,rad,m,p,N=48,K=20)=>{const cu=new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a))),F=cu.computeFrenetFrames(N),v=[],uv=[],ix=[];for(let i=0;i<=N;i++){const c=cu.getPointAt(i/N),r=rad(i/N);for(let k=0;k<=K;k++){const a=k/K*TAU,s=-cos(a)*r,q=sin(a)*r,n=F.normals[i],b=F.binormals[i];v.push(c.x+n.x*s+b.x*q,c.y+n.y*s+b.y*q,c.z+n.z*s+b.z*q);uv.push(k/K,i/N)}}for(let i=0;i<N;i++)for(let k=0;k<K;k++){const a=i*(K+1)+k,b=a+K+1;ix.push(a,b,a+1,b,b+1,a+1)}const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(v,3));G.setAttribute('uv',new T.Float32BufferAttribute(uv,2));G.setIndex(ix);G.computeVertexNormals();const mm=m.clone();mm.side=2;return M(G,mm,0,0,0,p)};
const lathe=(pts,m,p,x=0,y=0,z=0,seg=72)=>M(new T.LatheGeometry(pts.map(a=>new T.Vector2(...a)),seg),m,x,y,z,p);
export{T,FOV,TAN,cv,gold,gem,pearl,M,D,inst,ring,petal,gemG,ballG,HUES,plume,leaf,U,plumage,q1,q2,v1,v2,m4,X,Y,Z,plaqueShape,plaque,ink,soft,skyline,terrace,place,limb,lathe};
