export const $=q=>document.querySelector(q),TAU=Math.PI*2,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t;
// a slow start and a slow end, between two moments
export const step=(a,b,t)=>{const x=clamp((t-a)/(b-a));return x*x*x*(x*(6*x-15)+10)};
// a button answers when the finger lifts from it, even one that trembled on the way
export const press=(b,f)=>{let done=-1e9;b.addEventListener('pointerup',e=>{const r=b.getBoundingClientRect();if(e.button||e.clientX<r.left-14||e.clientX>r.right+14||e.clientY<r.top-14||e.clientY>r.bottom+14)return;done=performance.now();f()});b.addEventListener('click',()=>{if(performance.now()-done>600)f()})};
let sd=9;export const R=(a=1,b=0)=>{sd=sd*16807%2147483647;return b+(a-b)*sd/2147483647};
