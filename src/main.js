import {$,clamp,press} from './kit.js';
import {song} from './music.js';
import {build} from './world.js';
const END=18.2,root=document.documentElement,canvas=$('#scene');
let ready=false,playing=false,at=0,clock=0,rate=1,world=null;
const show=v=>{playing=v;const b=$('#play');b.classList.toggle('paused',!v);b.setAttribute('aria-label',v?'Pause':'Play')};
const fit=()=>{world?.size(canvas.clientWidth,canvas.clientHeight);if(world&&ready)world.draw(at,clock)};

/* everything first: the lettering, the 3D world and the start of the song. never shorter than two seconds */
const later=(p,ms)=>Promise.race([Promise.resolve(p).catch(()=>{}),new Promise(r=>setTimeout(r,ms))]),nap=ms=>new Promise(r=>setTimeout(r,ms));
{let got=0,seen=0;const from=performance.now(),done=n=>()=>{got+=n};const music=later(song.ready(),25000).then(done(.35)),type=Promise.all([document.fonts.load('40px Federo'),nap(60)]).then(done(.1));
  const stage=type.then(async()=>{world=build(canvas);done(.3)();await nap(20);fit();world.calm(matchMedia('(prefers-reduced-motion:reduce)').matches);await world.warm();done(.25)()}).catch(e=>{console.error(e);world=null;root.classList.add('plain');got+=.55});
  const all=Promise.all([music,stage,nap(2000)]);let whole=false;all.then(()=>{whole=true});
  const grow=()=>{const s=clamp((performance.now()-from)/2000);seen+=(Math.min(whole?1:.97,got,s*1.02)-seen)*.09;if(whole)seen=Math.min(1,seen+.012);$('#loader').style.setProperty('--p',seen.toFixed(4));$('#loader').setAttribute('aria-valuenow',Math.round(seen*100));if(seen<.9995)return requestAnimationFrame(grow);
    setTimeout(()=>{ready=true;root.classList.add('ready');requestAnimationFrame(tick);song.rest();awake();setTimeout(()=>$('#loader')?.remove(),1600)},350)};requestAnimationFrame(grow)}

/* one button begins it, and the story then tells itself */
press($('#start'),()=>{if(song.started||!ready)return;song.started=true;root.classList.add('started');if(document.activeElement===$('#start'))$('#play').focus({preventScroll:true});if(!world)return;show(true);song.rustle(2.6)});
press($('#play'),()=>{if(!song.started||!world)return;if(playing)return show(false);if(at<END)return show(true);
  const v=$('#veil');v.classList.add('down');setTimeout(()=>{at=0;world.draw(at,clock);show(true);song.rustle(2.6);setTimeout(()=>v.classList.remove('down'),200)},850)});

let then=0,slow=0,seenN=0;
const tick=now=>{requestAnimationFrame(tick);if(!world||document.hidden){then=now;return}const raw=(now-then)/1000||0;then=now;const dt=Math.min(raw,.05);
  const live=!song.started||playing||at>=END;rate+=((live?1:0)-rate)*(1-Math.exp(-dt*7));if(rate<.002&&!live)return; // a pause settles, it does not snap
  clock+=dt*rate;if(song.started&&at<END){const was=at;at=Math.min(END,at+dt*rate);if(was<4.6&&at>=4.6)song.rustle(3.2);if(at===END)show(false)}
  world.draw(at,clock);
  if(raw<.2){seenN++;slow+=raw;if(seenN===50){if(slow/50>.0235)world.soften();seenN=slow=0}}};
addEventListener('resize',fit);
// the screen stays lit while the invitation is being read
let lamp=null,dusk=0;const awake=()=>{clearTimeout(dusk);dusk=setTimeout(()=>{lamp?.release?.().catch(()=>{});lamp=null},3e5);if(lamp||document.hidden||!navigator.wakeLock)return;navigator.wakeLock.request('screen').then(l=>{lamp=l;l.addEventListener('release',()=>{if(lamp===l)lamp=null})},()=>{})};
addEventListener('pointerdown',()=>{if(ready)awake()});document.addEventListener('visibilitychange',()=>{if(ready&&!document.hidden)awake()});
if(location.hash==='#studio')window.studio={go(t,c=t){at=t;clock=c;song.started=true;playing=false;rate=0;world.draw(t,c)},get at(){return at},world:()=>world};
