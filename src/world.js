import {T,FOV,TAN,cv,gold,gem,pearl,M,D,inst,ring,petal,gemG,ballG,HUES,plume,leaf,U,plumage,plaque,ink,soft,skyline,terrace,place} from './parts.js';
import {TAU,clamp,mix,step,R} from './kit.js';
// the opening, in 3D: the curtain of feathers, the peacock on the terrace, and the names. Everything after it is painted (pages.js)
const glide=(a,b,t)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x)};
const {PI,sin,cos,abs,max,min}=Math;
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

export const build=async(canvas,rest,LEAVE)=>{
  const rn=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});rn.toneMapping=T.ACESFilmicToneMapping;rn.toneMappingExposure=1.08;
  const S=new T.Scene(),cam=new T.PerspectiveCamera(FOV,1,.05,90);S.background=new T.Color(0x04201f);
  {const s=new T.Scene();s.background=new T.Color(0x1a0d08);const p=(x,y,z,w,h,...c)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(...c),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)};p(0,7,3,7,2,9,6.6,3.6);p(-7,2,3,1.4,6,9,6.6,3.6);p(7,1,4,1,6,6.3,4.6,2.5);p(3,3,8,2,1,8,7,6);p(-3,-6,4,8,2,1.2,2.2,2.4);p(0,1,9,5,3,1.15,.8,.42);p(0,0,-8,9,2,3.1,2.3,1.2);for(let i=0;i<14;i++)p(R(8,-8),R(8,-3),R(8,2),.25,.25,14,11,7);const g=new T.PMREMGenerator(rn);S.environment=g.fromScene(s,.015).texture;g.dispose()}
  const sun=new T.DirectionalLight(0xffdfb0,2.5);sun.position.set(-3,6,8);S.add(sun);
  const map=plume(HUES.green),shade=new T.MeshBasicMaterial({map:soft(),transparent:true,depthWrite:false,opacity:.6});

  /* --- the curtain of feathers, with the greeting hung in front --- */
  const front=new T.Group();S.add(front);const ROWS=14,COLS=21,cur=plumage(map,ROWS*COLS);front.add(cur);
  const seat=[];for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){const i=c-(COLS-1)/2+(r%2)/2-.25;seat.push({x:i*.98,y:8+r*-1.06,z:-r*.1-abs(i)*.006,k:i<0?-1:1,far:abs(i),r,rz:PI+clamp(i*.03,-.12,.12)});cur.setColorAt(seat.length-1,new T.Color().setScalar(1-(r%2)*.13))}
  const sign=new T.Group();front.add(sign);const pl=plaque(3.2,1.25,new T.MeshStandardMaterial({color:0x6d0c2a,roughness:.45,metalness:.1}));pl.scale.setScalar(.74);sign.add(pl);const hello=ink('Welcome',.62,0,0,.2,pl);for(const k of[-1,1]){inst(ballG,k<0?gold():gold(),[...Array(48).keys()].map(i=>({x:k*.9,y:.52+i*.115,z:.08,s:i%4?.036:.058})),sign);const t=new T.Group();t.position.set(k*.9,-.46,.08);sign.add(t);inst(ballG,pearl(),[0,1,2].map(i=>({y:-.09-i*.1,s:.045})),t);const q=M(gemG,gem(k<0?0x0aa58c:0x0aa58c),0,-.47,0,t);q.scale.set(.07,.12,.06)}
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
  const words=[ink('Yash',.6,0,.475,.2,med),ink('weds',.246,0,0,.2,med,'#ffdf9e'),ink('Charu',.6,0,-.475,.2,med)];

  /* gold dust that rises as the train opens */
  const DN=150,dust=new Float32Array(DN*3),seed=[...Array(DN)].map(()=>[R(3.2,-3.2),R(1),R(1.8,-.2),R(TAU),R(1,.5)]);const motes=pts(dust,.075,0xffd98a);S.add(motes);

  let W=1,H=1,F=1,FH=1,dpr=min(devicePixelRatio||1,2);
  const size=(w,h)=>{W=w;H=h;const a=w/h;cam.aspect=a;cam.updateProjectionMatrix();rn.setPixelRatio(dpr);rn.setSize(w,h,false);F=max(1,.45/a);FH=max(10.6,1.42*1.2/(TAN*a));sign.scale.setScalar(min(1,1.62*a*TAN*12.4/1.0/1.62));};
  let still=false;
  /* the terrace, the bird and its train, at a moment of their story */
  const terraceAt=(t,c,low)=>{const open=step(4.6,9,t);train.forEach((f,i)=>{const d=f.e*.55+f.r*.16,o=step(4.4+d,8.1+d,t),sp=mix(.1,1,o),rat=(still?0:1)*sin(c*34+i*2.1)*.007*step(8.2,8.9,t)*(1-step(9.4,10.3,t));place(fan,i,f.a*sp+rat,mix(-1.38,0,step(4.4+f.r*.1,7.6+f.r*.1,t)),.12,f.z,f.wd*mix(.62,1,o),f.L*mix(.8,1,o))});fan.instanceMatrix.needsUpdate=true;fan.wave.value=mix(-1,6.5,step(8,10.6,t));
      const b=still?0:1;pk.g.scale.set(1+b*sin(c*1.5)*.006,1+b*sin(c*1.5+.6)*.004,1);pk.hd.rotation.set(b*sin(c*.8)*.04-.05*open,mix(.95,-.42,step(3.4,6.8,t))+b*sin(c*.47)*.1+.34*step(8.6,10.2,t),b*sin(c*.6)*.03);pk.mant.scale.setScalar(mix(.72,1.05,open));pk.crest.rotation.z=b*sin(c*1.7)*.05;pk.crest.scale.x=mix(.45,1,open);
      moon.position.y=halo.position.y=low??mix(1.4,2.9,step(1,8,t));for(let i=0;i<lamps.length;i++){D.position.set(lamps[i][0],-2.62,lamps[i][1]);D.rotation.set(0,0,b*sin(c*5+i*1.9)*.07);D.scale.set(1,1+b*sin(c*7.3+i*2.7)*.09,1);D.updateMatrix();flame.setMatrixAt(i,D.matrix)}flame.instanceMatrix.needsUpdate=true};
  const opening=(t,c)=>{U.uS.value=still?0:1-step(9.8,11.6,t)+step(14,16,t)*.55;
    const part=t<6,room=t<14.7,deep=t>10.4;front.visible=part;night.visible=t>.3&&room;heart.visible=deep;
    // the camera: near the curtain, on to the terrace, then into one feather
    const go=glide(1,8,t),dive=glide(10.2,15,t)*.35+step(10.2,15,t)*.65;const D0=21.4*mix(1,F,.0)+(F-1)*12.4,D1=14.7*F*(1-.05*glide(5,13.5,t));let cy=mix(0,1.5,go),cz=mix(D0,D1,go),ly=mix(0,1,go);cam.up.set(0,1,0);
    if(dive>0){const z0=D1-EYE[2],z1=FH*KK;cz=EYE[2]+.5*dive+z0*(z1/z0)**dive;const s=1-(1-dive)**2.2;cy=mix(1.5,EYE[1],s);ly=mix(1,EYE[1],s)}cam.position.set(0,cy,cz);cam.lookAt(0,ly,dive>0?EYE[2]:0);
    if(part){front.position.z=9;const up=step(0,2.6,t),sw=still?0:sin(c*.9)*.022+sin(c*.53)*.012;sign.position.set(0,.62+up*7,1.0);sign.rotation.set(still?0:sin(c*.7)*.03,still?0:sin(c*.6)*.07,sw*(1+up*1.5));sign.visible=up<.999;hello.s.value=((c*.22)%1.6)*1.0-.15;
      const half=TAN*(D1-9)*cam.aspect+1.6;seat.forEach((s,i)=>{const o=step(.4+min(6,s.far)*.1+s.r*.045,4.7+min(6,s.far)*.1+s.r*.045,t),x=s.x+s.k*o*(half+1.2+max(0,6-s.far)*.12);D.position.set(x,s.y,s.z+o*.4);D.rotation.set(0,s.k*o*.55,s.rz+s.k*o*(.34+.02*s.r));D.scale.set(1.42,3.9,3.9);D.updateMatrix();cur.setMatrixAt(i,D.matrix)});cur.instanceMatrix.needsUpdate=true;cur.wave.value=still?-9:(c*.75%7)-1.2}
    if(night.visible)terraceAt(t,c);
    if(deep){const o=step(11.2,13.4,t);med.scale.setScalar(max(.0001,o));heart.scale.setScalar(KK);heart.position.z=EYE[2]+.5*step(11.2,12.8,t);rays.forEach((f,i)=>{const g=step(12.1+(5-f.r)*.2,14.1+(5-f.r)*.3,t),nap=still?0:sin(c*.8-f.L*.8)*.012*g;place(sunb,i,f.a+(1-g)*.42+nap,0,.55*o,f.z,max(.0001,f.wd*g),max(.0001,f.L*g))});sunb.instanceMatrix.needsUpdate=true;sunb.wave.value=t>16&&!still?((t>17.9?c:0)*1.5%14)-1:-9;
      words[0].w.value=step(14.5,15.9,t);words[1].w.value=step(15.5,16.4,t);words[2].w.value=step(16,17.6,t);const s=still?-1:(c*.42%4.2)-.4;words[0].s.value=s;words[1].s.value=s-.5;words[2].s.value=s-.8}
    sun.position.set(-3+(still?0:sin(c*.35)*2.6),6,8);
    const da=step(4.6,7,t)*(1-step(12.2,13.4,t));motes.visible=da>.01;if(motes.visible){motes.material.opacity=da*.9;for(let i=0;i<DN;i++){const s=seed[i],y=(s[1]+c*.045*s[4])%1;dust[i*3]=s[0]+sin(c*.5+s[3])*.25;dust[i*3+1]=-2.4+y*7;dust[i*3+2]=s[2]}motes.geometry.attributes.position.needsUpdate=true}
  };
  /* t: where the story stands, in seconds. c: the breathing clock, which never needs the story */
  const draw=(t,c)=>{U.uT.value=c;opening(t,c);const p=clamp((t-LEAVE)/1.95);cam.position.z-=(cam.position.z-EYE[2]-.5)*.2*p*p;rn.render(S,cam)};
  return {draw,size,calm:v=>{still=v},soften(){if(dpr<=1)return false;dpr=max(1,dpr*.82);size(W,H);return true},async warm(){for(const v of S.children)v.visible=true;await rn.compileAsync(S,cam);for(const t of[0,3,8,12.6,14.2,18]){draw(t,1);await rest()}draw(0,0)},rn,S,cam}};
