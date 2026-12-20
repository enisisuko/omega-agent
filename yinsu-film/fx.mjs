// Short mechanical accents and long, sparse air tails for the master soundtrack.
import {writeFileSync} from 'node:fs'
const rate=48000, T=2*Math.PI, N=420*rate, out=new Float32Array(N*2)
let seed=168712;function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/2147483648-1}
function layer(sec,duration,gain,pan,voice){
 let start=Math.round(sec*rate);const l=gain*Math.sqrt((1-pan)/2),r=gain*Math.sqrt((1+pan)/2)
 for(let i=0;i<duration*rate&&i+start<N;i++){
  let t=i/rate, n=2*(start+i), v=voice(t,t/duration)*Math.min(1,i/42,(duration*rate-i)/360)
  out[n]+=l*v;out[n+1]+=r*v
 }
}
function impact(t,g=.5){
 layer(t,3.2,g,0,x=>Math.sin(T*(44*x-2.5*Math.exp(-x*34)))*Math.exp(-x*2.94))
 let lp=0
 layer(t,1.68,g*.72,0,x=>(lp=lp*.915+random()*.085)*Math.exp(-x*5))
 for(let j=0;j<6;j++){
  let note=[179,265,346,739,1236,2332][j]
  layer(t+.006,3.8,g*.16/(1+j*.63),j%2?-.56:.55,x=>Math.sin(x*T*note)*Math.exp(-x*(2+j*.6)))
 }
}
function tick(t,g=.18,pan=.06){
 let lp=0;layer(t,.219,g,pan,x=>((lp=lp*.5+random()*.5)*2.4*Math.exp(-x*129)+Math.sin(x*4172)*Math.exp(-x*49)))
}
function air(t,d,g,pan=0){
 let a=0,b=0
 layer(t,d,g,pan,(x,u)=>{let k=.004+.132*u*u;a+=k*(random()-a);b+=.045*(a-b);return(a-b)*Math.sin(u*Math.PI)**1.7})
}
for(let [t,g] of [[.08,.68],[7,.39],[14.04,.56],[20,.58],[32,.31],[46,.42],[57,.43],[93,.2],[111,.25],[163,.27],[203,.26],[230,.45],[242,.22],[282,.4],[309,.45],[334,.22],[353,.34],[391.9,.45],[393.16,.59],[401,.37],[411,.27],[415,.18]])impact(t,g)
for(let t of [6.95,14,20,23.9,32,45.99,52.95,57,75.95,92.94,105,116,129,158,170,205,230,242,272,282,299.9,309,323,335,352,362,377,385,392,400.8,411]){
 air(t-1.08,1.47,.52,-.65);air(t-.78,1.28,.46,.66)
}
for(let t of [4.67,9,12,24,26.5,28,30,40,62,70,77.1,78.28,79.46,80.64,85.3,87.6,122.25,149,179,185,191,202.76,207,252.54,256.4,261.42,266.12,268.9,385.35,385.68]){
 tick(t);tick(t+.048,.063,-.34)
}
for(let j=0;j<12;j++)tick(14.46+j*.341,.22,Math.sin(j*.62)*.58)
for(let j=0;j<5;j++)tick(217.02+2.25*j,.1,-.52)
for(let j=0;j<8;j++){tick(272+j*.714,.103,-.16);tick(329.5+.38*j,.23,Math.cos(j*T/8)*.64)}
for(let t of [198.62,199.95,201.28,202.76]){
 let note=t<199?587.33:t<201?659.26:t<202?880:1174.66
 layer(t,.72,.078,0,x=>Math.sin(T*note*x)*Math.exp(-x*7.7));tick(t,.13)
}
air(204.9,4.2,.55,.25);air(391,8.8,.44,-.1)
for(let j=0;j<3;j++)layer(415+.023*j,4.95,[.086,.05,.029][j],(j-1)*.43,x=>Math.sin(x*T*[293.665,440,659.25][j])*Math.exp(-x*.92))
let delayL=Math.round(rate*.239),delayR=Math.round(rate*.341)
for(let i=delayR;i<N;i++){
 out[i*2]+=out[(i-delayL)*2+1]*.227
 out[i*2+1]+=out[(i-delayR)*2]*.184
}
writeFileSync('fx.f32',Buffer.from(out.buffer))
