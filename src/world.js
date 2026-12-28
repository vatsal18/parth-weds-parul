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
const plume=()=>cv(384,1536,(g,w,h)=>{const cx=w/2,ey=235;for(let i=0;i<1100;i++){const t=i/1100,y=52+t*(h-72),up=.55+.8*(1-t),near=max(0,1-abs(y-ey)/250),len=(48+112*Math.pow(1-t,.8)+30*near)*(.86+R(.16))*(y<ey?Math.sqrt(max(.03,1-((ey-y)/188)**2))*.78:mix(.78,1,min(1,(y-ey)/330)));for(const k of[-1,1]){const l=g.createLinearGradient(cx,0,cx+k*len,0),hue=t<.35?`${22+t*60},${116+R(40)},${84+R(34)}`:`${26+R(20)},${98+R(36)},${74+R(28)}`;l.addColorStop(0,`rgba(${150+R(50)},${120+R(30)},50,1)`);l.addColorStop(.25,`rgba(${hue},1)`);l.addColorStop(.85,`rgba(16,${116+R(50)},${104+R(46)},1)`);l.addColorStop(1,'rgba(222,176,76,.9)');g.strokeStyle=l;g.lineWidth=2.1;g.beginPath();g.moveTo(cx,y+40);g.quadraticCurveTo(cx+k*len*.5,y+20,cx+k*len,y-len*up*.55);g.stroke()}}
  g.strokeStyle='#f3deb0';g.lineWidth=6;g.beginPath();g.moveTo(cx,h);g.lineTo(cx,ey+40);g.stroke();
  const el=(rx,ry,dy,a,b)=>{const l=g.createRadialGradient(cx-rx*.3,ey+dy-ry*.35,2,cx,ey+dy,ry);l.addColorStop(0,a);l.addColorStop(1,b);g.fillStyle=l;g.beginPath();g.ellipse(cx,ey+dy,rx,ry,0,0,TAU);g.fill()};el(116,146,0,'#d9a33a','#8a5a16');el(100,128,3,'#8bd06a','#1f7d4c');el(84,106,8,'#f7c457','#b8701d');el(64,80,14,'#37d3cf','#0c7f92');
  g.fillStyle='#0b1f58';g.beginPath();g.moveTo(cx,ey+72);g.bezierCurveTo(cx-62,ey+44,cx-52,ey-34,cx-14,ey-26);g.quadraticCurveTo(cx,ey-22,cx,ey-6);g.quadraticCurveTo(cx,ey-22,cx+14,ey-26);g.bezierCurveTo(cx+52,ey-34,cx+62,ey+44,cx,ey+72);g.fill();
  // fine barbs run through the eye as well, so it is feather and not enamel
  g.globalAlpha=.16;g.lineWidth=1.3;for(let i=0;i<170;i++){const y=ey+150-i*1.75,q=1-((y-ey)/146)**2;if(q<=0)continue;const len=112*Math.sqrt(q);for(const k of[-1,1]){g.strokeStyle=i%2?'#fff3c4':'#04201f';g.beginPath();g.moveTo(cx,y+20);g.quadraticCurveTo(cx+k*len*.5,y+8,cx+k*len,y-22);g.stroke()}}g.globalAlpha=1;
  g.strokeStyle='rgba(255,226,150,.8)';g.lineWidth=2.5;g.beginPath();g.ellipse(cx,ey+8,84,106,0,0,TAU);g.stroke()});
// a single feather, one unit wide and one tall, cupped and bowed; every feather in the story is this one, placed
const leaf=()=>{const g=new T.PlaneGeometry(1,1,4,16);g.translate(0,.5,0);const p=g.attributes.position;for(let i=0;i<p.count;i++){const t=p.getY(i),x=p.getX(i);p.setZ(i,.05*t*t-abs(x)*.05)}g.computeVertexNormals();return g};
const U={uT:{value:0},uS:{value:1}};
const plumage=(map,n)=>{const u={uW:{value:-9},...U},m=new T.MeshStandardMaterial({map,side:2,metalness:.35,roughness:.42,envMapIntensity:.85,alphaTest:.35,alphaToCoverage:true});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader='attribute float aP;uniform float uT,uS;varying float vH,vL;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvH=position.y;vL=length(instanceMatrix[1].xyz);transformed.x+=(sin(uT*1.05+aP)+.4*sin(uT*2.3+aP*1.7))*.075*uS*vH*vH;transformed.z+=sin(uT*.9+aP*1.3)*.022*uS*vH*vH;');
    s.fragmentShader='uniform float uW;varying float vH,vL;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb*=mix(.32,1.,smoothstep(.0,.55,vH));').replace('#include <emissivemap_fragment>','float b_=smoothstep(.75,0.,abs(vH*vL-uW));totalEmissiveRadiance+=vec3(1.,.78,.4)*b_*b_*(diffuseColor.rgb*1.5+.05);')};
  const g=leaf();g.setAttribute('aP',new T.InstancedBufferAttribute(new Float32Array(n).map(()=>R(TAU)),1));const o=new T.InstancedMesh(g,m,n);o.frustumCulled=false;o.instanceColor=new T.InstancedBufferAttribute(new Float32Array(n*3).fill(1),3);o.wave=u.uW;return o};
const q1=new T.Quaternion,q2=new T.Quaternion,v1=new T.Vector3,v2=new T.Vector3,m4=new T.Matrix4,X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1);

const plaqueShape=(w,h)=>{const s=new T.Shape(),a=w/2,b=h/2,n=.16*h;s.moveTo(-a+n,-b);s.lineTo(a-n,-b);s.quadraticCurveTo(a-n,-b+n,a,-b+n);s.lineTo(a+.12*h,0);s.lineTo(a,b-n);s.quadraticCurveTo(a-n,b-n,a-n,b);s.lineTo(-a+n,b);s.quadraticCurveTo(-a+n,b-n,-a,b-n);s.lineTo(-a-.12*h,0);s.lineTo(-a,-b+n);s.quadraticCurveTo(-a+n,-b+n,-a+n,-b);return s};
export const plaque=(w,h,face)=>{const g=new T.Group(),s=plaqueShape(w,h);M(new T.ExtrudeGeometry(s,{depth:.08,bevelSize:.05,bevelThickness:.05,bevelSegments:5}),gold(),0,0,0,g);const f=M(new T.ExtrudeGeometry(s,{depth:.05,bevelEnabled:false}),face,0,0,.1,g);f.scale.set(.93,.84,1);return g};
/* lettering in gold: it is written from left to right, and a light passes over it now and then */
const ink=(t,px,w,h,wide,x,y,z,p,col=['#fff6d8','#f9d68a'])=>{const map=cv(w,h,g=>{g.font=`${px}px Federo`;g.textAlign='center';g.textBaseline='alphabetic';const m=g.measureText(t),l=g.createLinearGradient(0,h*.2,0,h*.8);l.addColorStop(0,col[0]);l.addColorStop(1,col[1]);g.fillStyle=l;g.fillText(t,w/2+(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,h/2+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2)});
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,uniforms:{map:{value:map},w:{value:1},s:{value:-1}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform sampler2D map;uniform float w,s;varying vec2 u;void main(){vec4 c=texture2D(map,u);float b=smoothstep(.13,0.,abs(u.x+u.y*.18-s));gl_FragColor=vec4(c.rgb,c.a*(1.-smoothstep(w*1.2-.2,w*1.2,u.x)));gl_FragColor.rgb+=vec3(.35,.32,.26)*b*c.a;\n#include <colorspace_fragment>\n}'});
  const o=new T.Mesh(new T.PlaneGeometry(wide,wide*h/w),m);o.position.set(x,y,z);o.renderOrder=9;p.add(o);return m.uniforms};
const soft=()=>cv(256,256,(g,w)=>{const l=g.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);for(let i=0;i<=12;i++){const t=i/12;l.addColorStop(t,`rgba(0,0,0,${(1-t)**2*(1+2*t)})`)}g.fillStyle=l;g.fillRect(0,0,w,w)});

const medal=(p,r)=>{const g=new T.Group();
  M(new T.TorusGeometry(r,r*.075,20,110),gold(),0,0,.06,g);
  M(new T.CircleGeometry(r,90),new T.MeshBasicMaterial({toneMapped:false,map:cv(512,512,(c,w)=>{const l=c.createRadialGradient(w/2,w*.42,10,w/2,w/2,w/2);l.addColorStop(0,'#143a78');l.addColorStop(.6,'#0b2257');l.addColorStop(1,'#061338');c.fillStyle=l;c.fillRect(0,0,w,w)})}),0,0,.07,g);
  inst(gemG,gem(0xc8102e),ring(20,r*.885,()=>({z:.1,sx:.062*r,sy:.078*r,sz:.05*r})),g);inst(gemG,gem(0x0aa58c),ring(20,r*.885,()=>({z:.1,s:.03*r}),.5),g);
  inst(ballG,pearl(),ring(44,r*1.112,()=>({z:.08,s:.04*r})),g);M(new T.TorusGeometry(r*.795,r*.014,10,110),gold(),0,0,.1,g);
  p.add(g);return g};

const peacock=p=>{const g=new T.Group(),cu=new T.CatmullRomCurve3([[0,-1.2,.1],[0,-.85,.42],[0,-.35,.72],[0,.1,.82],[0,.5,.7],[0,.9,.46],[0,1.3,.4],[0,1.66,.58]].map(a=>new T.Vector3(...a))),e=x=>x*x*(3-2*x),rad=t=>t<.22?.8*Math.sqrt(max(.001,1-(1-t/.22)**2)):.17+.63*(1-Math.sin(clamp((t-.22)/.5)*PI/2)**1.25)*(1-.12*clamp((t-.22)/.5))+.035*e(clamp((t-.86)/.14)),surf=(t,a,o=0)=>{const c=cu.getPoint(t),r=rad(t)+o;return[c.x+cos(a)*r,c.y,c.z+sin(a)*r*.88]};
  const N=80,K=36,v=[],uv=[],ix=[];for(let i=0;i<=N;i++)for(let k=0;k<=K;k++){v.push(...surf(i/N,k/K*TAU));uv.push(k/K,i/N)}for(let i=0;i<N;i++)for(let k=0;k<K;k++){const a=i*(K+1)+k,b=a+K+1;ix.push(a,b,a+1,b,b+1,a+1)}const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(v,3));G.setAttribute('uv',new T.Float32BufferAttribute(uv,2));G.setIndex(ix);G.computeVertexNormals();
  const sc=cv(1024,1024,(c,w,h)=>{c.fillStyle='#07335f';c.fillRect(0,0,w,h);for(let y=0;y<54;y++)for(let x=-1;x<42;x++){const X=(x+(y%2)/2)*25.6,Y=y*19.4,f=y/54,l=c.createRadialGradient(X,Y+3,1,X,Y,19);l.addColorStop(0,f>.5?'#1a6fe0':`rgb(${14+f*20},${150-f*60},${150+f*110})`);l.addColorStop(.72,f>.5?'#0b3fa4':'#0a5c7e');l.addColorStop(1,f>.5?'#46b8ee':'#4fd8c0');c.fillStyle=l;c.beginPath();c.arc(X,Y,17,0,PI);c.fill()}});sc.flipY=false;
  M(G,new T.MeshPhysicalMaterial({map:sc,metalness:.4,roughness:.32,iridescence:.8,iridescenceIOR:1.5,clearcoat:.35}),0,0,0,g);
  // the head turns on its own
  const hd=new T.Group();hd.position.set(0,1.66,.6);g.add(hd);const blue=new T.MeshPhysicalMaterial({color:0x0d50bd,metalness:.4,roughness:.3,clearcoat:.5}),white=new T.MeshStandardMaterial({color:0xfdf3df,roughness:.6}),dark=new T.MeshPhysicalMaterial({color:0x0a0608,roughness:.05,clearcoat:1});
  M(new T.SphereGeometry(.225,28,20),blue,0,.05,.05,hd).scale.set(.9,.96,1.16);const beak=M(new T.ConeGeometry(.078,.36,18),gold({color:0xe3c38a,metalness:.35,roughness:.45}),0,.0,.42,hd);beak.rotation.x=PI/2+.22;
  for(const k of[-1,1]){const w1=M(ballG,white,k*.163,.135,.13,hd);w1.scale.set(.018,.02,.1);w1.rotation.set(-.15,k*.22,0);const w2=M(ballG,white,k*.185,.0,.115,hd);w2.scale.set(.018,.03,.085);w2.rotation.y=k*.22;M(ballG,dark,k*.182,.072,.145,hd).scale.set(.034,.045,.045)}
  const crest=new T.Group();crest.position.set(0,.2,-.02);hd.add(crest);for(let i=-3;i<4;i++){const a=i*.155,l=M(new T.CylinderGeometry(.008,.011,.46,6),gold(),-sin(a)*.23,cos(a)*.23,0,crest);l.rotation.z=a;const f=M(petal(.07,.17,.012,.012),blue,-sin(a)*.42,cos(a)*.42,0,crest);f.rotation.z=a}
  // wings, folded close, and a small mantle that hides where the train begins
  const teal=new T.MeshPhysicalMaterial({color:0x0f7a80,metalness:.5,roughness:.32,clearcoat:.4}),bronze=gold({color:0xc58d3c,roughness:.36}),wp=petal(.16,1,.02,.016);for(const k of[-1,1])for(let i=0;i<9;i++){const w=M(wp,i%2?bronze:teal,k*(.5+i*.036),.2-i*.055,.5-i*.09,g);w.scale.setScalar(.95-i*.045);w.rotation.set(-.12,k*.7,PI+k*(.32+i*.075))}
  const mp=petal(.115,.44,.014,.012),mant=new T.Group();g.add(mant);for(let r=0;r<3;r++)inst(mp,r%2?bronze:teal,[...Array(19+r*4).keys()].map(i=>{const n=19+r*4,a=((i+.5)/n-.5)*4.1;return{x:-sin(a)*(.42+r*.24),y:cos(a)*(.42+r*.24),z:-.02-r*.04,rz:a}}),mant);
  // jewels lie on the feathers, following the neck
  const lie=(n,back,front,o,s,m)=>inst(ballG,m,[...Array(n).keys()].map(i=>{const a=i/n*TAU,[x,y,z]=surf(mix(back,front,(sin(a)+1)/2),a,o);return{x,y,z,s}}),g);lie(30,.66,.49,.035,.042,pearl());lie(38,.62,.42,.04,.05,pearl());
  const P=surf(.39,PI/2,.03),pd=new T.Group();pd.position.set(...P);pd.rotation.x=-.5;g.add(pd);inst(petal(.065,.19,.02,.01),gold(),ring(10,.1),pd);const st=M(gemG,gem(0xc8102e),0,0,.05,pd);st.scale.set(.115,.15,.07);inst(ballG,pearl(),ring(10,.31,()=>({z:.02,s:.03})),pd);
  for(const k of[-1,1]){M(new T.CylinderGeometry(.045,.055,.5,10),gold({color:0xd9a86a,roughness:.5}),k*.24,-1.38,.36,g);for(let i=-1;i<2;i++){const f=M(ballG,gold({color:0xd9a86a,roughness:.5}),k*.24+i*.075,-1.6,.47,g);f.scale.set(.034,.034,.14);f.rotation.y=i*.5}}
  p.add(g);return{g,hd,crest,mant}};

/* the palace asleep across the lake, and the marble terrace */
const skyline=()=>cv(2048,512,(g,w,h)=>{const dome=(x,b,r,c)=>{g.fillStyle=c;g.beginPath();g.moveTo(x-r,b);g.bezierCurveTo(x-r*1.25,b-r*.9,x-r*.3,b-r*1.15,x,b-r*1.75);g.bezierCurveTo(x+r*.3,b-r*1.15,x+r*1.25,b-r*.9,x+r,b);g.fill();g.fillRect(x-1.5,b-r*2.1,3,r*.5);g.beginPath();g.arc(x,b-r*1.85,r*.09,0,TAU);g.fill()},win=(x,y,s,on)=>{g.fillStyle=on?'#ffcf78':'#0c3b3c';g.beginPath();g.moveTo(x-s,y);g.lineTo(x-s,y-s*2);g.quadraticCurveTo(x-s*.8,y-s*3,x,y-s*3.6);g.quadraticCurveTo(x+s*.8,y-s*3,x+s,y-s*2);g.lineTo(x+s,y);g.fill()};
  const block=(x,ww,t,c,lit)=>{g.fillStyle=c;g.fillRect(x,t,ww,h-t);for(let k=0;k<ww/14-1;k++){g.beginPath();g.arc(x+7+k*14,t,6,PI,TAU);g.fill()}g.fillStyle='rgba(240,190,100,.28)';g.fillRect(x,t+10,ww,2);for(let y=t+52;y<h-6;y+=46)for(let q=x+20;q<x+ww-12;q+=30)win(q,y,6,R()<lit)};
  const row=(base,c,n,lit)=>{for(let i=0;i<n;i++){const ww=w/n,x=i*ww,t=base-R(80,0);block(x-2,ww+4,t,c,lit);if(i%2){const r=R(30,20);for(const k of[-1,1]){g.fillStyle=c;g.fillRect(x+ww/2+k*r*.8-2,t-30,4,32)}g.fillRect(x+ww/2-r*1.1,t-32,r*2.2,5);dome(x+ww/2,t-31,r,c)}}};
  row(330,'#0b4a48',13,.3);block(w/2-300,600,270,'#0a4241',.6);dome(w/2,271,92,'#0a4241');for(const k of[-1,1]){block(w/2+k*240-38,76,205,'#0a4241',.7);dome(w/2+k*240,206,40,'#0a4241')}row(420,'#073433',17,.42)});
const terrace=()=>cv(1024,1024,(g,w)=>{g.translate(w/2,w/2);g.fillStyle='#0b3f3b';g.fillRect(-w/2,-w/2,w,w);const p=(n,r0,r1,wd,c,o=0)=>{g.fillStyle=c;for(let i=0;i<n;i++){g.save();g.rotate((i+o)/n*TAU);g.beginPath();g.moveTo(0,-r0);g.quadraticCurveTo(wd,-(r0+r1)/2,0,-r1);g.quadraticCurveTo(-wd,-(r0+r1)/2,0,-r0);g.fill();g.restore()}},c=(r,l,s)=>{g.strokeStyle=s;g.lineWidth=l;g.beginPath();g.arc(0,0,r,0,TAU);g.stroke()};p(24,190,330,32,'#e9d3a2');p(24,200,318,22,'#17635a');p(24,240,300,9,'#e9d3a2');c(178,8,'#e0a94c');c(342,5,'#e0a94c');p(48,352,404,14,'#c98c3a');c(414,5,'#e0a94c');p(36,424,498,28,'#e9d3a2');p(36,432,488,18,'#0b3f3b');c(506,6,'#e0a94c')});

export const build=canvas=>{
  const rn=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});rn.toneMapping=T.ACESFilmicToneMapping;rn.toneMappingExposure=1.08;
  const S=new T.Scene(),cam=new T.PerspectiveCamera(FOV,1,.05,90);S.background=new T.Color(0x04201f);
  {const s=new T.Scene();s.background=new T.Color(0x1a0d08);const p=(x,y,z,w,h,...c)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(...c),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)};p(0,7,3,7,2,9,6.6,3.6);p(-7,2,3,1.4,6,9,6.6,3.6);p(7,1,4,1,6,6.3,4.6,2.5);p(3,3,8,2,1,8,7,6);p(-3,-6,4,8,2,1.2,2.2,2.4);p(0,1,9,5,3,1.15,.8,.42);p(0,0,-8,9,2,3.1,2.3,1.2);for(let i=0;i<14;i++)p(R(8,-8),R(8,-3),R(8,2),.25,.25,14,11,7);const g=new T.PMREMGenerator(rn);S.environment=g.fromScene(s,.015).texture;g.dispose()}
  const sun=new T.DirectionalLight(0xffdfb0,2.5);sun.position.set(-3,6,8);S.add(sun);
  const map=plume(),shade=new T.MeshBasicMaterial({map:soft(),transparent:true,depthWrite:false,opacity:.6});

  /* --- the curtain of feathers, with the greeting hung in front --- */
  const front=new T.Group();S.add(front);const ROWS=14,COLS=21,cur=plumage(map,ROWS*COLS);front.add(cur);
  const seat=[];for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){const i=c-(COLS-1)/2+(r%2)/2-.25;seat.push({x:i*.98,y:8+r*-1.06,z:-r*.1-abs(i)*.006,k:i<0?-1:1,far:abs(i),r,rz:PI+clamp(i*.03,-.12,.12)});cur.setColorAt(seat.length-1,new T.Color().setScalar(1-(r%2)*.13))}
  const sign=new T.Group();front.add(sign);const pl=plaque(3.2,1.25,new T.MeshStandardMaterial({color:0x6d0c2a,roughness:.45,metalness:.1}));pl.scale.setScalar(.74);sign.add(pl);const hello=ink('Welcome',240,1100,360,2.95,0,.0,.2,pl);for(const k of[-1,1]){inst(ballG,k<0?gold():gold(),[...Array(48).keys()].map(i=>({x:k*.9,y:.52+i*.115,z:.08,s:i%4?.036:.058})),sign);const t=new T.Group();t.position.set(k*.9,-.46,.08);sign.add(t);inst(ballG,pearl(),[0,1,2].map(i=>({y:-.09-i*.1,s:.045})),t);const q=M(gemG,gem(k<0?0x0aa58c:0x0aa58c),0,-.47,0,t);q.scale.set(.07,.12,.06)}
  const cast=M(new T.PlaneGeometry(4.2,2.3),shade,.12,-.2,-.22,sign);

  /* --- the terrace by the lake, under the moon --- */
  const night=new T.Group();S.add(night);
  const air=M(new T.PlaneGeometry(90,40),new T.MeshBasicMaterial({toneMapped:false,fog:false,map:cv(4,1024,(g,w,h)=>{const l=g.createLinearGradient(0,0,0,h);[[0,'#021514'],[.35,'#05302e'],[.62,'#0c5450'],[.7,'#1d7466'],[.72,'#0a4442'],[1,'#04201f']].forEach(a=>l.addColorStop(...a));g.fillStyle=l;g.fillRect(0,0,w,h)})}),0,2,-18,night);air.renderOrder=-6;
  const moon=M(new T.CircleGeometry(3.5,96),new T.MeshBasicMaterial({toneMapped:false,map:cv(1024,1024,(g,w)=>{const l=g.createRadialGradient(w*.4,w*.36,20,w/2,w/2,w*.52);l.addColorStop(0,'#fff6d6');l.addColorStop(.65,'#fbe3a6');l.addColorStop(1,'#eec678');g.fillStyle=l;g.fillRect(0,0,w,w);for(let i=0;i<26;i++){const x=R(w*.85,w*.15),y=R(w*.85,w*.15),r=R(120,24);const q=g.createRadialGradient(x,y,0,x,y,r),a=R(.2,.07);q.addColorStop(0,`rgba(206,148,72,${a})`);q.addColorStop(.5,`rgba(206,148,72,${a*.7})`);q.addColorStop(1,'rgba(206,148,72,0)');g.fillStyle=q;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}})}),0,2.9,-12,night);
  const halo=M(new T.PlaneGeometry(20,20),new T.MeshBasicMaterial({toneMapped:false,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.34,map:cv(256,256,(g,w)=>{const l=g.createRadialGradient(w/2,w/2,w*.16,w/2,w/2,w/2);for(let i=0;i<=10;i++){const t=i/10;l.addColorStop(t,`rgba(255,214,130,${(1-t)**3})`)}g.fillStyle=l;g.fillRect(0,0,w,w)})}),0,2.9,-12.1,night);
  const sky=new Float32Array(260*3);for(let i=0;i<260;i++)sky.set([R(24,-24),R(15,1.5),-17],i*3);const pts=(a,size,c)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(a,3));const p=new T.Points(g,new T.PointsMaterial({size,color:c,transparent:true,depthWrite:false,toneMapped:false,map:dot}));p.frustumCulled=false;return p};const dot=cv(64,64,g=>{const l=g.createRadialGradient(32,32,0,32,32,32);l.addColorStop(0,'rgba(255,255,255,1)');l.addColorStop(.35,'rgba(255,255,255,.9)');l.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=l;g.fillRect(0,0,64,64)});night.add(pts(sky,.11,0xffeec2));
  const pal=M(new T.PlaneGeometry(30,7.5),new T.MeshBasicMaterial({toneMapped:false,transparent:true,map:skyline()}),0,.6,-11,night);for(const k of[-1,1]){const o=pal.clone();o.position.x=k*30;o.scale.x=-1;o.material=pal.material.clone();o.material.side=2;night.add(o)}
  const fl=M(new T.PlaneGeometry(70,40),new T.MeshStandardMaterial({color:0x063836,roughness:.7,metalness:0}),0,-2.76,-13.8,night);fl.rotation.x=-PI/2;const near=M(fl.geometry,fl.material.clone(),0,-2.76,26.2,night);near.rotation.x=-PI/2;near.material.depthWrite=false;near.renderOrder=-5; // the curtain hangs in front of this half
  const disc=M(new T.CircleGeometry(5.2,96),new T.MeshStandardMaterial({map:terrace(),roughness:.35,metalness:.25}),0,-2.74,.4,night);disc.rotation.x=-PI/2;
  M(new T.CylinderGeometry(1.35,1.6,.26,72),gold(),0,-2.62,.4,night);M(new T.CylinderGeometry(1.24,1.24,.3,72),new T.MeshStandardMaterial({color:0x7c1030,roughness:.6}),0,-2.58,.4,night);inst(gemG,gem(0x0aa58c),ring(30,1,(i,a)=>({x:cos(a)*1.5,y:-2.59,z:.4+sin(a)*1.5,s:.06,rz:0})),night);const sh=M(new T.PlaneGeometry(2.6,2),shade,0,-2.42,.5,night);sh.rotation.x=-PI/2;
  // little lamps around the terrace
  const lamps=[];for(const k of[-1,1])for(let i=0;i<7;i++){const a=.42+i*.21;lamps.push([k*sin(a)*4.3,cos(a)*3.6+.2])}const cup=new T.SphereGeometry(1,18,9,0,TAU,PI/2,PI/2);inst(cup,new T.MeshStandardMaterial({color:0xb5602c,roughness:.6,side:2}),lamps.map(([x,z])=>({x,y:-2.6,z,sx:.17,sy:.13,sz:.17})),night);const flame=inst(petal(.055,.22,.02,.02),new T.MeshBasicMaterial({color:0xffc25a,toneMapped:false}),lamps.map(([x,z])=>({x,y:-2.62,z})),night);

  /* --- the bird and its train --- */
  const bird=new T.Group();bird.position.y=-1.3;night.add(bird);const pk=peacock(bird);pk.g.position.set(0,.34,.1);
  const rows=[[29,4.35,1.15,4.3,-.5,.8],[27,3.6,1.02,4.2,-.38,.88],[23,2.85,.9,4.1,-.26,.95],[19,2.1,.74,4,-.14,1]],train=[];rows.forEach(([n,L,wd,sp,z,t],r)=>{for(let i=0;i<n;i++)train.push({a:((i+.5)/n-.5)*sp,L,wd,z:z-abs(i-(n-1)/2)*.0045,t,r,e:abs((i+.5)/n-.5)*2})});const fan=plumage(map,train.length);bird.add(fan);train.forEach((f,i)=>fan.setColorAt(i,new T.Color().setScalar(f.t)));
  const EYE=[0,-1.3+.12+4.35*(1-243/1536),-.36];

  /* --- the heart of one feather becomes the frame for their names --- */
  const KK=.17,heart=new T.Group();heart.position.set(...EYE);S.add(heart);const HR=[[44,9.2,1.7,-.95,.6],[40,6.9,1.45,-.8,.68],[34,5,1.25,-.62,.78],[30,3.9,1.12,-.46,.86],[26,3,1,-.3,.94],[22,2.3,.82,-.15,1]],rays=[];HR.forEach(([n,L,wd,z,t],r)=>{for(let i=0;i<n;i++)rays.push({a:(i+(r%2)/2)/n*TAU,L:L-.55,wd,z:z+(i%2)*.012,t,r})});const sunb=plumage(map,rays.length);heart.add(sunb);rays.forEach((f,i)=>sunb.setColorAt(i,new T.Color().setScalar(f.t)));
  const med=new T.Group();heart.add(med);medal(med,1.42);const mb=M(new T.CircleGeometry(1.5,80),shade,0,-.05,-.03,med);mb.scale.setScalar(1.35);
  const words=[ink('Yash',330,900,460,1.52,0,.46,.2,med),ink('weds',150,500,240,.92,0,.0,.2,med,['#ffe2a6','#f3bf74']),ink('Charu',330,1000,460,1.68,0,-.47,.2,med)];

  /* gold dust that rises as the train opens */
  const DN=150,dust=new Float32Array(DN*3),seed=[...Array(DN)].map(()=>[R(3.2,-3.2),R(1),R(1.8,-.2),R(TAU),R(1,.5)]);const motes=pts(dust,.075,0xffd98a);S.add(motes);

  let W=1,H=1,F=1,FH=1,dpr=min(devicePixelRatio||1,2);
  const size=(w,h)=>{W=w;H=h;const a=w/h;cam.aspect=a;cam.updateProjectionMatrix();rn.setPixelRatio(dpr);rn.setSize(w,h,false);F=max(1,.45/a);FH=max(10.6,1.42*1.2/(TAN*a));sign.scale.setScalar(min(1,1.62*a*TAN*12.4/1.0/1.62));};
  const place=(o,i,a,tilt,r0,z,wd,L,twist=0)=>{q1.setFromAxisAngle(X,tilt).multiply(q2.setFromAxisAngle(Z,a));v1.set(0,r0,z).applyQuaternion(q1);if(twist)q1.multiply(q2.setFromAxisAngle(Y,twist));m4.compose(v1,q1,v2.set(wd,L,L));o.setMatrixAt(i,m4)};
  let still=false;
  /* t: where the story stands, in seconds. c: the breathing clock, which never needs the story */
  const draw=(t,c)=>{U.uT.value=c;U.uS.value=still?0:1-step(9.8,11.6,t)+step(14,16,t)*.55;
    const part=t<6,room=t<14.7,deep=t>10.4;front.visible=part;night.visible=t>.3&&room;heart.visible=deep;
    // the camera: near the curtain, on to the terrace, then into one feather
    const go=step(1.4,7.2,t),dive=step(10.5,14.6,t);const D0=21.4*mix(1,F,.0)+(F-1)*12.4,D1=9+(14.7-9)*1+(F-1)*14.7;let cy=mix(0,1.5,go),cz=mix(D0,D1,go),ly=mix(0,1,go);cam.up.set(0,1,0);
    if(dive>0){const z0=D1-EYE[2],z1=FH*KK;cz=EYE[2]+.5*dive+z0*(z1/z0)**dive;const s=1-(1-dive)**2.2;cy=mix(1.5,EYE[1],s);ly=mix(1,EYE[1],s)}cam.position.set(0,cy,cz);cam.lookAt(0,ly,dive>0?EYE[2]:0);
    if(part){front.position.z=9;const up=step(0,2.6,t),sw=still?0:sin(c*.9)*.022+sin(c*.53)*.012;sign.position.set(0,.62+up*7,1.0);sign.rotation.set(still?0:sin(c*.7)*.03,still?0:sin(c*.6)*.07,sw*(1+up*1.5));sign.visible=up<.999;hello.s.value=((c*.22)%1.6)*1.0-.15;
      const half=TAN*(D1-9)*cam.aspect+1.6;seat.forEach((s,i)=>{const o=step(.4+min(6,s.far)*.1+s.r*.045,4.7+min(6,s.far)*.1+s.r*.045,t),x=s.x+s.k*o*(half+1.2+max(0,6-s.far)*.12);D.position.set(x,s.y,s.z+o*.4);D.rotation.set(0,s.k*o*.55,s.rz+s.k*o*(.34+.02*s.r));D.scale.set(1.42,3.9,3.9);D.updateMatrix();cur.setMatrixAt(i,D.matrix)});cur.instanceMatrix.needsUpdate=true;cur.wave.value=still?-9:(c*.75%7)-1.2}
    if(night.visible){const open=step(4.6,9,t);train.forEach((f,i)=>{const d=f.e*.55+f.r*.16,o=step(4.4+d,8.1+d,t),sp=mix(.1,1,o),rat=(still?0:1)*sin(c*34+i*2.1)*.007*step(8.2,8.9,t)*(1-step(9.4,10.3,t));place(fan,i,f.a*sp+rat,mix(-1.38,0,step(4.4+f.r*.1,7.6+f.r*.1,t)),.12,f.z,f.wd*mix(.62,1,o),f.L*mix(.8,1,o))});fan.instanceMatrix.needsUpdate=true;fan.wave.value=mix(-1,6.5,step(8,10.6,t));
      const b=still?0:1;pk.g.scale.set(1+b*sin(c*1.5)*.006,1+b*sin(c*1.5+.6)*.004,1);pk.hd.rotation.set(b*sin(c*.8)*.04-.05*open,mix(.95,-.42,step(3.4,6.8,t))+b*sin(c*.47)*.1+.34*step(8.6,10.2,t),b*sin(c*.6)*.03);pk.mant.scale.setScalar(mix(.72,1.05,open));pk.crest.rotation.z=b*sin(c*1.7)*.05;pk.crest.scale.x=mix(.45,1,open);
      moon.position.y=halo.position.y=mix(1.4,2.9,step(1,8,t));for(let i=0;i<lamps.length;i++){D.position.set(lamps[i][0],-2.62,lamps[i][1]);D.rotation.set(0,0,b*sin(c*5+i*1.9)*.07);D.scale.set(1,1+b*sin(c*7.3+i*2.7)*.09,1);D.updateMatrix();flame.setMatrixAt(i,D.matrix)}flame.instanceMatrix.needsUpdate=true}
    if(deep){const o=step(11.2,13.4,t);med.scale.setScalar(max(.0001,o));heart.scale.setScalar(KK);heart.position.z=EYE[2]+.5*step(11.2,12.8,t);rays.forEach((f,i)=>{const g=step(12.1+(5-f.r)*.2,14.1+(5-f.r)*.3,t),nap=still?0:sin(c*.8-f.L*.8)*.012*g;place(sunb,i,f.a+(1-g)*.42+nap,0,.55*o,f.z,max(.0001,f.wd*g),max(.0001,f.L*g))});sunb.instanceMatrix.needsUpdate=true;sunb.wave.value=t>16&&!still?((t>17.9?c:0)*1.5%14)-1:-9;
      words[0].w.value=step(14.5,15.9,t);words[1].w.value=step(15.5,16.4,t);words[2].w.value=step(16,17.6,t);const s=still?-1:(c*.42%4.2)-.4;words[0].s.value=s;words[1].s.value=s-.5;words[2].s.value=s-.8}
    sun.position.set(-3+(still?0:sin(c*.35)*2.6),6,8);
    const da=step(4.6,7,t)*(1-step(12.2,13.4,t));motes.visible=da>.01;if(motes.visible){motes.material.opacity=da*.9;for(let i=0;i<DN;i++){const s=seed[i],y=(s[1]+c*.045*s[4])%1;dust[i*3]=s[0]+sin(c*.5+s[3])*.25;dust[i*3+1]=-2.4+y*7;dust[i*3+2]=s[2]}motes.geometry.attributes.position.needsUpdate=true}
    rn.render(S,cam)};
  return{draw,size,calm:v=>{still=v},soften(){if(dpr<=1)return false;dpr=max(1,dpr*.82);size(W,H);return true},async warm(){for(const v of[front,night,heart])v.visible=true;motes.visible=true;await rn.compileAsync(S,cam);for(const t of[0,3,8,12.6,18]){draw(t,1);await new Promise(r=>setTimeout(r))}},rn,S,cam}};
