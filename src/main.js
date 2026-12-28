import {$,clamp,press} from './kit.js';
import {song} from './music.js';
import {build,END,AT} from './world.js';
import {step} from './kit.js';
const root=document.documentElement,canvas=$('#scene');
let ready=false,playing=false,at=0,clock=0,rate=1,world=null;
/* the words of each scene: they are written once the feathers have opened, and the feathers cover them again */
const pages=[...document.querySelectorAll('main section')].map(el=>({el,lines:[...el.querySelectorAll('[data-in]')],w:[]}));
document.querySelectorAll('.foil').forEach(n=>{n.dataset.t=n.innerHTML.replace(/<br\s*\/?>/g,'\n').replace(/&amp;/g,'&').trim()});
let page=-1;const words=()=>{const i=world.scene;if(i!==page){pages[page]?.el.classList.remove('live');page=i;pages[i]?.el.classList.add('live');if(pages[i])pages[i].w=[]}const p=pages[i];if(!p)return;const h=world.hole,cp=h===null?'none':`circle(${h.toFixed(1)}px at 50% 50%)`;if(p.cp!==cp)p.el.style.clipPath=p.cp=cp;p.lines.forEach((n,k)=>{const o=+p.el.dataset.after||1.25,w=step(o+k*.42,o+1.7+k*.42,world.local);if(p.w[k]===w)return;p.w[k]=w;n.style.setProperty('--w',w.toFixed(4));n.classList.toggle('ink',w<1)})};
const paint=()=>{world.draw(at,clock,playing||at>=END);words()};
const show=v=>{root.classList.toggle('held',!v&&at<END);playing=v;const b=$('#play');b.classList.toggle('paused',!v);b.setAttribute('aria-label',v?'Pause':'Play')};
const fit=()=>{world?.size(canvas.clientWidth,canvas.clientHeight);if(world)root.style.setProperty('--k',world.unit0()+'px');if(world&&ready)paint()};

/* everything first: the lettering, the 3D world and the start of the song. never shorter than two seconds */
const later=(p,ms)=>Promise.race([Promise.resolve(p).catch(()=>{}),new Promise(r=>setTimeout(r,ms))]),nap=ms=>new Promise(r=>setTimeout(r,ms));
{let got=0,seen=0;const from=performance.now(),done=n=>()=>{got+=n};const music=later(song.ready(),25000).then(done(.35)),type=Promise.all([document.fonts.load('40px Elsie'),document.fonts.load('40px Tenor'),nap(60)]).then(done(.1));
  const stage=type.then(async()=>{world=await build(canvas,()=>nap(0));world.boom=song.burst;done(.3)();await nap(20);fit();world.calm(matchMedia('(prefers-reduced-motion:reduce)').matches);await world.warm();done(.25)()}).catch(e=>{console.error(e);world=null;root.classList.add('plain');got+=.55});
  const all=Promise.all([music,stage,nap(2000)]);let whole=false;all.then(()=>{whole=true});
  const grow=()=>{const s=clamp((performance.now()-from)/2000);seen+=(Math.min(whole?1:.97,got,s*1.02)-seen)*.09;if(whole)seen=Math.min(1,seen+.012);$('#loader').style.setProperty('--p',seen.toFixed(4));$('#loader').setAttribute('aria-valuenow',Math.round(seen*100));if(seen<.9995)return requestAnimationFrame(grow);
    setTimeout(()=>{ready=true;root.classList.add('ready');requestAnimationFrame(tick);song.rest();awake();setTimeout(()=>$('#loader')?.remove(),1600)},350)};requestAnimationFrame(grow)}

/* one button begins it, and the story then tells itself */
press($('#start'),()=>{if(song.started||!ready)return;song.started=true;root.classList.add('started');if(document.activeElement===$('#start'))$('#play').focus({preventScroll:true});if(!world)return;show(true);song.rustle(2.6)});
press($('#play'),()=>{if(!song.started||!world)return;if(playing)return show(false);if(at<END)return show(true);
  const v=$('#veil');v.classList.add('down');setTimeout(()=>{at=0;paint();show(true);song.rustle(2.6);setTimeout(()=>v.classList.remove('down'),200)},850)});

let then=0,slow=0,seenN=0,pace=1/60,debt=0;
const tick=now=>{requestAnimationFrame(tick);if(!world||document.hidden){then=now;return}const raw=(now-then)/1000||0;then=now;/* one late frame is shared among its neighbours, so nothing jumps */if(raw<.25)pace+=(raw-pace)*.12,debt+=raw-pace;const pay=Math.max(-pace*.3,Math.min(pace*.3,debt*.1));debt-=pay;debt=Math.max(-.1,Math.min(.1,debt));const dt=Math.min(pace+pay,.08);
  const live=!song.started||playing||at>=END;rate+=((live?1:0)-rate)*(1-Math.exp(-dt*7));if(rate<.002&&!live)return; // a pause settles, it does not snap
  clock+=dt*rate;if(song.started&&at<END){const was=at;at=Math.min(END,at+dt*rate);if(was<4.6&&at>=4.6)song.rustle(3.2);if(at===END)show(false)}
  paint();
  // sharpness is only ever changed before the story starts, or while the feathers hide it
  if(raw<.2){seenN++;slow+=raw;if(seenN>=40&&(!song.started||world.hole!==null&&world.hole<20)){if(slow/seenN>.0215)world.soften();seenN=slow=0}if(seenN>400)seenN=slow=0}};
addEventListener('resize',fit);
// the screen stays lit while the invitation is being read
let lamp=null,dusk=0;const awake=()=>{clearTimeout(dusk);dusk=setTimeout(()=>{lamp?.release?.().catch(()=>{});lamp=null},3e5);if(lamp||document.hidden||!navigator.wakeLock)return;navigator.wakeLock.request('screen').then(l=>{lamp=l;l.addEventListener('release',()=>{if(lamp===l)lamp=null})},()=>{})};
addEventListener('pointerdown',()=>{if(ready)awake()});document.addEventListener('visibilitychange',()=>{if(ready&&!document.hidden)awake()});
if(location.hash==='#studio')window.studio={AT,go(t,c=t){at=t;clock=c;song.started=true;playing=false;rate=0;paint()},get at(){return at},world:()=>world};

/* the way there opens in Google Maps */
{const b=$('.map'),q=encodeURIComponent(b.dataset.place);$('.go').href=b.href=`https://www.google.com/maps/search/?api=1&query=${q}`}
// the timer runs to the first moment of the wedding, and bows out once it has begun
{ const box = $('.timer'), until = Date.parse(box.dataset.until), names = [['day', 86400, 1e6], ['hour', 3600, 24], ['min', 60, 60], ['sec', 1, 60]], left = () => Math.floor((until - Date.now()) / 1000);
  if (left() > 0) { const cells = names.map(([n]) => { const d = document.createElement('div'), b = d.appendChild(document.createElement('b')), w = d.appendChild(document.createElement('span')); box.append(d); return { n, b, w }; });
    const run = () => { const s = left(); if (s <= 0) { box.replaceChildren(); return; }
      names.forEach(([n, unit, wrap], i) => { const v = Math.floor(s / unit) % wrap, t = String(v).padStart(2, '0'), c = cells[i]; if (c.t === t) return; const fresh_ = c.t === undefined || c.t.length !== t.length; if (fresh_) c.b.replaceChildren(...[...t].map(() => document.createElement('i')));
        [...t].forEach((x, k) => { const d = c.b.children[k]; if (d.textContent === x) return; d.textContent = x; if (!fresh_ && box.closest('.live') && !matchMedia('(prefers-reduced-motion:reduce)').matches) d.animate([{ transform: 'translateY(-.32em)', opacity: .1 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2,.7,.2,1)' }); }); c.t = t; c.w.textContent = v === 1 ? n : n + 's'; });
      setTimeout(run, 1000 - (((Date.now() - until) % 1000) + 1000) % 1000 + 8); }; run(); } }
