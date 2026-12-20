import {createCanvas,loadImage} from '@napi-rs/canvas'
import {gate} from './gate.mjs'
import {room} from './room.mjs'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {once} from 'node:events'
import {spawn} from 'node:child_process'

const W=1920,H=1080,PI=Math.PI,T=2*PI,{sin,cos,pow,abs,min,max,sqrt,floor}=Math
const C='#ff552c',L='#f8f5eb',D='#0a0d10',G='#adb8c0',Y='#ff9560'
const clamp=x=>max(0,min(x,1)),b=(a,z,t)=>clamp((t-a)/(z-a)),s=(a,z,t)=>{let x=b(a,z,t);return x*x*(3-2*x)},out=x=>1-pow(1-clamp(x),4),mix=(x,y,u)=>x+(y-x)*u,rr=i=>(sin(i*71.782+45.305)*46157.845)%1*.5+.5, rnd=i=>(rr(i)*2+3)%1
const WN='"Noto Sans CJK SC"',MN='"DejaVu Sans Mono", "Noto Sans CJK SC"',EN='"DejaVu Sans", "Noto Sans CJK SC"'
let c,photos,imgs,example,sub,shots,grain
function f(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
function line(x,y,X,Y,col=L,lw=2){c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=col;c.lineWidth=lw;c.stroke()}
function circle(x,y,r,col,lw=0,from=0,to=T){if(r<=0)return;c.beginPath();c.arc(x,y,r,from,to);if(lw){c.lineWidth=lw;c.strokeStyle=col;c.stroke()}else{c.fillStyle=col;c.fill()}}
function txt(str,x,y,size,col=L,align='left',weight=500,font=WN,maxW=1740){c.font=weight+' '+size+'px '+font;c.fillStyle=col;c.textAlign=align;c.textBaseline='middle';c.fillText(String(str),x,y,maxW)}
function mid(str,y,size,col=L,w=700,font=WN){txt(str,960,y,size,col,'center',w,font)}
function withA(a,fn){if(a<=0)return;c.save();c.globalAlpha*=clamp(a);fn();c.restore()}
function mask(x,y,w,h,fn){c.save();c.beginPath();c.rect(x,y,w,h);c.clip();fn();c.restore()}
function ramp(x,y,X,Y,colors){let g=c.createLinearGradient(x,y,X,Y);colors.forEach((z,i)=>g.addColorStop(i/(colors.length-1),z));return g}
function glow(x,y,r,color,a=1){let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');withA(a,()=>f(x-r,y-r,r*2,r*2,g))}
function mark(x,y,r,u=1,inverse=false){
 c.save();c.translate(x,y);c.rotate(-PI/2+PI*2*(1-out(u)))
 circle(0,0,.76*r,inverse?D:L,.41*r,.13*PI+.02,1.62*PI-.02)
 circle(0,0,.76*r,C,.41*r,1.62*PI,2.13*PI)
 c.rotate(2.13*PI);f(.56*r,-r*.02,r*.42,.24*r,C);c.restore()
}
function cross(x,y,col,r=11){line(x-r,y,x+r,y,col,1.5);line(x,y-r,x,y+r,col,1.5)}
function introText(str,x,y,h,u,col=L,align='left',weight=800,font=WN){
 let t=out(u); mask(-W,y-h*.68,W*3,h*1.44,()=>txt(str,x,y+1.27*h*(1-t),h,col,align,weight,font))
}
function shade(a=1){withA(a,()=>f(0,0,W,H,ramp(0,0,0,H,['#040608a9','#06080b18','#04050600','#0405060b','#05070aa0'])))}
function dust(t,k=1,tint='#ffe5bd'){
 c.save();c.globalCompositeOperation='screen';for(let i=0;i<220;i++){let z=rnd(i*7+1),x=(rnd(i+1.12)*2300+50*sin(2*i+t*.2)+t*(z*10+8))%2300-150,y=(rnd(i+130)*1230+1230*9-t*(4+z*12))%1230-55;c.globalAlpha=k*(.025+z*.42)*(.53+.47*sin(i+t*.8));circle(x,y,z*z*3+.6,tint)}c.restore()
}
function photo(i,u,zoom=1.07,dx=0,dy=0,x=0,y=0,w=W,h=H){
 const p=photos[floor(i/4)],ww=p.width/2,hh=p.height/2
 let sc=max(w/(ww-14),h/(hh-14))*zoom,sw=w/sc,sh=h/sc
 c.drawImage(p,ww*(i%2)+(ww-sw)/2+dx*(ww-sw-14)/2,hh*(floor(i/2)%2)+(hh-sh)/2+dy*(hh-sh-14)/2,sw,sh,x,y,w,h)
}
function still(i,u,t,a=.1,dir=1){let p=dir>0?u:1-u;photo(i,u,1.02+.106*p,-.4+.7*p,.35-p*.6);f(0,0,W,H,'rgba(1,4,8,'+a+')');dust(t,.56);shade(.58)}
function nameplate(n,str,t,invert=false){
 c.save();let off=1-out(t/.7);c.translate(0,-40*off);let col=invert?D:L
 if(!invert){f(0,0,W,185,ramp(0,0,0,185,['#05080cad','#05080c00']))}
 mark(102,76,23,1,invert);txt('引素',142,74,31,col,'left',700)
 line(238,60,238,92,invert?'#10141477':'#ffffff77',2)
 txt(n,272,76,22,invert?'#dc4822':Y,'left',700,MN);txt(str,331,74,25,col,'left',500)
 c.restore()
}
function label(text,invert=false){
 c.font='500 24px '+WN;let wide=c.measureText(text).width+52
 f(1830-wide,54,wide,48,invert?'#f9f9f2e8':'#080b10c8')
 f(1830-wide,54,5,48,C);txt(text,1830-wide/2+2,76,24,invert?D:L,'center',500)
}
function ticker(x,y,w,t,color){for(let i=0;i<83;i++){let xx=x+w*i/82;line(xx,y,xx,y+(i%10?7:20),color,1.4)}let a=x+w*t;f(a-2,y-3,5,26,C)}
function titlePlate(t,u,dark=true){
 let a=dark?L:D
 let y=485+50*(1-out(t/1.5))
 c.save();c.translate(960,y);let z=1+.04*u;c.scale(z,z)
 mark(-225,2,98,t, !dark);introText('引 素',-80,-6,156,t/.86,a,'left',900)
 c.restore()
 withA(s(.45,1.3,t),()=>{mid('推 开 这 扇 门',682,40,a,500);line(825,608,1095,608,C,3)})
}
function beam(x,y,w,h,col){c.save();c.globalCompositeOperation='screen';f(x-w/2,y-h/2,w,h,ramp(x-w/2,y,x+w/2,y,[col+'00',col+'99',col+'00']));c.restore()}
function field(t,mode=0,m=1){
 f(0,0,W,H,'#070b10');glow(mode===1?1200:950,510,1000,'#233043',.74)
 c.save();c.globalCompositeOperation='lighter'
 let cx=mode===1?1350:960,cy=500,r=t*.48
 for(let k=0;k<46;k++){
  let z=((k/46+t*.025)%1),e=.4+1.3*z,al=.15+.4*sin(k/12+r)**2
  c.beginPath()
  for(let j=0;j<=172;j++){
   let a=j/172*T,q=1+.15*cos(5*a+4*z+r)+.084*sin(11*a-7*z-r*2)
   let x,y
   if(mode===2){
     x=j*12-80;let h=exp(-(((x-960)/730)**2));y=cy+(z-.5)*420+sin(r*2+a*2.5+z*7)*84+sin(7*a+r*3-z*8)*h*(40+130*m)
   }else{
     let rr=e*296*q;x=cx+cos(a+r*.16)*rr*(mode===1?1.1:1.5)+sin(z*3+r)*77;y=cy+sin(a+r*.16)*rr*.8+cos(2*z+r)*78
   }
   if(j===0)c.moveTo(x,y);else c.lineTo(x,y);
   if((j+k)%9===0){c.globalAlpha=.25+.56*sin(z*12+r)**2;c.fillStyle=(k%7===1?C:'#bae2ff');let n=1+3.2*z;c.fillRect(x,y,n,n)}
  }
  c.globalAlpha=al*.72;c.strokeStyle=k%7===1?C:'#87abc9';c.lineWidth=.7+.62*z;c.stroke()
 }
 c.restore();shade();dust(t,.7)
}
const exp=Math.exp
function paper(){
 f(0,0,W,H,'#eeeae0')
 for(let i=0;i<=48;i++)line(i*40,0,i*40,H,i%5?'#22281d0c':'#22281d14',1)
 for(let i=0;i<=27;i++)line(0,i*40,W,i*40,i%5?'#22281d0c':'#22281d14',1)
}
function rotor(cx,cy,r,N,u,theta=0,col=D,bold=C){
 c.save();c.translate(cx,cy);c.rotate(theta)
 let a=out(u*1.6)
 for(let q of [1,25/60])circle(0,0,q*r,col,3,-PI/2,T*a-PI/2)
 c.setLineDash([15,10,3,10]);circle(0,0,.75*r,col,1.6);c.setLineDash([])
 line(-r*1.09,0,r*1.09,0,col,1);line(0,-1.09*r,0,1.09*r,col,1)
 for(let k=0;k<N;k++){
  let rad=k*T/N,x=cos(rad)*.75*r,y=sin(rad)*.75*r,h=out((u-k/N*.52)*3)
  circle(x,y,r/15*h,bold,3);cross(x,y,bold,.1*r*h)
 }
 c.restore()
}

function fork(t,u,compact=false){
 let reverse=t>10.5&&!compact
 if(!reverse){f(0,0,W,H,'#10151a');glow(1180,550,920,'#283446',.6)}else paper()
 let ink=reverse?D:L,dim=reverse?'#555c62':'#abb7bd'
 let split=s(8.3,10,t);let startY=502,high=502-138*split,low=502+180*split
 let areas=[212,662,1112,1562],titles=example.fork.map(x=>x[0])
 if(!compact){
   introText(t<8.4?'一件事，分四步。':'从第三步，再试一次。',120,230,68,t/.9,ink)
 }
 for(let i=0;i<4;i++){
   let x=areas[i],y=i<2?startY:high
   let v=out((t-(compact?.3:1.1)-i*1.18)/1.25)
   if(i){
     let x0=areas[i-1],y0=i===2?startY:y
     line(x0,y0,mix(x0,x,v),mix(y0,y,v),dim,3)
     if(i>=2&&split>0){
       let ly=i===2?startY:low,amount=out((t-9.2-(i-2)*2.4)/1.8)
       line(x0,ly,x,low,'#92969a',1)
       line(x0,ly,mix(x0,x,amount),mix(ly,low,amount),C,6)
     }
   }
   withA(v,()=>{
    circle(x,y,35,reverse?'#efece2':D);circle(x,y,35,ink,2);txt('0'+(i+1),x,y,22,ink,'center',700,MN)
    txt(titles[i],x,y+80,36,ink,'center',700)
    if(i<2)txt(t>9?'已继承':['Ø 120 / Ø 50','11 mm  /  16 mm'][i],x,y+141,25,dim,'center',500)
    else txt(i===2?'6 × Ø 8':'06  /  CSV',x,y-92,25,dim,'center',500,MN)
   })
   if(i>=2){
     withA(out((t-9.1-(i-2)*2.3)/1.6),()=>{
      circle(x,low,36,C);txt('0'+(i+1),x,low,23,L,'center',700,MN);txt(i===2?'重新排布':'重新导出',x,low+80,36,ink,'center',700)
      txt(i===2?'8 × Ø 8':'08  /  CSV',x,low+138,26,C,'center',700,MN)
     })
   }
 }
}
function table(t,u,check){
 paper()
 let N=8;let data=example.listed[4][1]
 rotor(536,533,327,N,.5+.5*u,0,D,'#cc3e1d')
 let index=min(7,floor(t*1.4));let a=index*T/N; circle(536+245.25*cos(a),533+245.25*sin(a),20,C)
 txt(check?'图纸与坐标，逐孔核对。':'八个孔，八组坐标。',1035,208,50,D,'left',800)
 let x0=1060,y0=311
 ;['NO.', 'X / mm','Y / mm',check?'DXF   CSV':''].forEach((p,k)=>txt(p,[x0,1250,1490,1648][k],y0,22,'#485057',k===1||k===2?'right':'left',600,MN))
 for(let j=0;j<N;j++){
  let y=378+j*61
  if(j===index)f(x0-14,y-26,742,55,'#fa55261d')
  line(x0-14,y-31,1785,y-31,'#86867f',1)
  txt('0'+(j+1),x0,y,24,D,'left',600,MN)
  txt(data[j][0].toFixed(3),1250,y,26,D,'right',500,MN)
  txt(data[j][1].toFixed(3),1490,y,26,D,'right',500,MN)
  if(check&&index>=j)txt('吻合',1715,y,24,'#127455','center',700)
 }
 if(check&&t>5.15){withA(s(5.15,5.65,t),()=>{circle(536,533,116,D);txt('8/8',536,524,67,L,'center',700,MN);txt('圆心匹配',536,588,22,L,'center',500)})}
}
function board(t,u,i){
 f(0,0,W,H,'#07090c');glow(1230,420,1100,'#242e3e',.85);let p=imgs[i]
 let sc=i?1.23+.26*u:1.59+.19*u
 let x=960-p.width*sc*.5,y=550-p.height*.5*sc
 let title=i?'在这里，换一个要求。':'每一步，都看得见。'
 if(i===1){sc=1.72+1.48*s(.35,.9,u);x=960-p.width*sc*.5;y=536-p.height*.5*sc-30}
 c.save();c.translate(0,47*(1-out(t))) 
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
 c.drawImage(p,x,y,p.width*sc,p.height*sc);c.restore()
 if(i===0){introText(title,108,155,46,t/.65);withA(s(.44,.6,u),()=>{let x1=x+31*sc,y1=y+295*sc;f(x1,y1,4,53*sc,C);line(x1,y1+53*sc,x1+820*sc*s(.47,.82,u),y1+53*sc,C,2)})}
 if(i===1&&u<.53)withA(1-s(.32,.5,u),()=>introText(title,118,177,52,t/.64))
}
function wire(t,u){
 paper()
 rotor(960,516,340,8,u*1.8,u*PI*.25)
 for(let i=0;i<2;i++){
  let x=i?1780:136,y=376
  txt(i?'现版本':'初稿',x,y-75,33,D,i?'right':'left',500)
  txt(i?'08':'06',x,y+95,238,i?'#d5401c':D,i?'right':'left',900,EN)
  txt(i?'45°':'60°',x,y+300,66,D,i?'right':'left',400,MN)
 }
}
function testScenes(t,u){
 f(0,0,W,H,'#0c0f13')
 let rows=[['厨房','收集食材','COLLECT'],['工厂','打开出口','ESCAPE'],['海边','钓鱼比赛','FISH'],['房间','寻找线索','SOLVE'],['道路','抵达终点','RACE']]
 let k=min(4,floor(t/2.25));let j=t>11.25?1:t/2.25%1
 glow(476,458,730,'#452616',.87);txt('模拟场景',115,218,47,L,'left',700);txt('0'+min(5,floor((t+.25)/2.25))+' / 05',104,460,166,L,'left',700,EN)
 txt('通过项目内置检查',117,636,39,L,'left',500)
 ticker(120,770,535,u,'#b8ab9d')
 for(let i=0;i<5;i++){
   let y=239+131*i,r=i===k,ok=t>(i+1)*2.25-.25
   line(870,y-63,1805,y-63,'#545252',1)
   if(r)f(868,y-57,940,114,'#fa5426')
   txt(rows[i][0],911,y,38,r?D:L,'left',700);txt(rows[i][1],1095,y,34,r?D:L)
   txt(ok?'通过':rows[i][2],1751,y,ok?29:26,r?D:G,'right',500,ok?WN:MN)
 }
}
function types(x,y,string,u,size,ink=L,delay=.05){
 let n=Math.min(string.length,Math.ceil(Math.max(0,u)/delay)),a=string.slice(0,n);txt(a,x,y,size,ink,'left',700)
 if((n<string.length||sin(u*6)>0)&&u<4.9)f(x+c.measureText(a).width+10,y-size*.43,5,size,C)
}
function divide(t,u){
 let bg=t>5.8;f(0,0,W,H,bg?'#ee4d28':'#070b0e')
 let a=bg?D:L;let k=out(t*.85);let w=390*k
 for(let i=0;i<12;i++){let angle=-u*1.6+i*PI/6
 let x=960+cos(angle)*w,y=505+sin(angle)*w
 line(x,y,960+cos(angle)*(w+38),505+sin(angle)*(w+38),a,4)}
 let n=bg?'08':'06';mid(n,490,502,a,900,EN);mid(bg?'再试一次':'从头再来？',809,53,a)
}
function pulseDots(t,u){
 f(0,0,W,H,'#141518');glow(1260,500,1000,'#462a1a',.42)
 let q=u*1.6
 c.save();c.translate(1290,510);c.rotate(-.33+.17*u)
 for(let i=0;i<50;i++){let h=i*11-270,y=sin(i*.18+t*.8)*56
   for(let j=0;j<67;j++){let w=(j-32)*12,age=j*.18+t*.9+i*.06,yy=sin(age)*60*cos(2*i/30+q)+y+.8*h
    c.fillStyle=j===floor(67*b(0,.79,u))||sin(age+i*.13)>.82?C:'#bcc5be';c.globalAlpha=.13+sin(age*.7-i*.11)**2*.76
    let z=1.5+3*sin(i*2+j*2+q)**2;c.fillRect(w,yy,z,z)}
 }
 c.restore()
 introText('小素 1B',128,348,104,out(t/2))
 txt('中文人格微调实验',138,496,42,L)
 txt('OpenBMB  /  MiniCPM5-1B',140,607,30,G,'left',500,MN)
 txt('1,080,632,832  个参数',140,674,32,Y,'left',500)
}
function quote(t,u){
 field(t*.64,2,.42)
 f(0,0,W,H,'#06070887')
 if(t<6.1){
   txt('提  问',180,298,31,Y,'left',700)
   types(176,462,'把六个孔改成八个孔。',t-.1,78,L,.10);types(176,594,'还需要向我确认什么？',t-1.5,78,L,.11)
 }else{
   txt('小素 1B   /   原始输出',180,287,31,Y,'left',700)
   types(170,460,'确认尺寸和间距，',t-6.13,99,L,.13)
   types(170,618,'别只看孔数。',t-7.5,99,L,.13)
 }
}
function whiteTitle(t,u,a,b,part){
 paper()
 let x=1310;for(let i=0;i<13;i++){let al=PI/4+i*.17+u*1.6;circle(x,505,189+20*i,i%3===1?'#ed4c23':'#232629',i%3?2:6,al,al+PI*(1.73-.15*sin(i*6+u)))}
 f(95,313,77,6,C);introText(a,92,443,95,t/.86,D);introText(b,95,599,83,(t-.24)/.98,D)
 txt(part,101,747,27,'#4d4c4a','left',500,MN)
}
function decisions(t,u){
 f(0,0,W,H,'#080909');photo(4,u,1.14,.25+.18*u,0,966,0,954,H);f(966,0,954,H,'#0c0b0a33')
 txt('加工之前',111,219,64,L,'left',700)
 let list=['装在哪里？','需要承受多大的力？','允许多大的偏差？']
 for(let i=0;i<3;i++){let k=out((t-.6-i*1.82)/1.1);line(107,345+150*i,843,345+150*i,'#93908c',1)
  withA(k,()=>{txt('0'+(i+1),105,411+150*i,27,Y,'left',500,MN);txt(list[i],207+75*(1-k),411+150*i,46,L,'left',700)})}
}
function tinyRule(y){line(95,y,300,y,C,4)}
function filmText(str,t,u,invert=false){
 const x=108;withA(s(0,.5,t)*(1-s(.84,1,u)),()=>{f(0,0,1400,H,ramp(0,0,1400,0,['#010203bb','#01020300']));tinyRule(340);introText(str,x,480,85,t/.9,invert?D:L)})
}

// Edit decision list. Each time is a cut expressed in seconds on the master.
const edits=[
 [0,'cold'],[4.5,'graphite'],[7,'corridor'],[14,'bolt'],[20,'opening'],[24,'synapse'],[26.5,'iris'],[28,'small'],[30,'flangeFlash'],[32,'six'],
 [40,'drawing'],[46,'numbers'],[53,'change'],[57,'omega'],[62,'screen'],[70,'rerun'],[76,'steps'],[93,'out'],[99,'compare'],[105,'question'],[111,'persona'],[116,'voice'],[129,'params'],[141,'weights'],[149,'search'],[158,'dollhouse'],[163,'rules'],[170,'play'],[215,'tests'],
 [230,'macro'],[236,'check'],[242,'proto'],[248,'live'],[272,'verified'],[282,'metal'],[292,'limits'],[300,'factory'],[309,'future'],[314,'needs'],[323,'fit'],[335,'recover'],[339,'cell'],[345,'probe'],[352,'hand'],[357,'margin'],[362,'who'],[370,'how'],[377,'where'],[385,'team'],[392,'opengate'],[401,'walk'],[411,'end'],[420,'black']]
function sceneFile(t){
 let i=edits.findLastIndex(x=>x[0]<=t),[start,k]=edits[i],len=(edits[i+1]?.[0]||421)-start,d=t-start,u=(d*24)/(len*24-1)
 let q={six:1,macro:0,metal:2,fit:3,flangeFlash:0}[k]
 let file=q==null?(k==='live'?'capture/'+String(floor(d*12+.0001)).padStart(4,'0')+'.jpg':null):'metal/'+q+'-'+String(Math.round(d*24)+(k==='flangeFlash'?93:0)).padStart(4,'0')+'.jpg'
 return {k,start,d,u,len,file}
}
function render(t,e,extra){
 const {d,u,k,len}=e
 c.save();f(0,0,W,H,D)
 let light=false,tip=''
 switch(k){
 case 'cold':{
   still(0,u,t,.08,-1);withA(.45*(1-u),()=>{beam(960,493,29,912,'#ff7038');glow(960,650,278,'#ff9525',.47)})
   withA(1-s(.05,.5,d),()=>f(0,0,W,H,D))
   break}
 case 'graphite':still(11,u,t,0);break
 case 'corridor':gate(c,u,0);break
 case 'bolt':gate(c,u,1);break
 case 'opening':gate(c,u,3);titlePlate(d,u);break
 case 'synapse':field(t,2,.65);mid('智能体',492,153);break
 case 'iris':still(1,u,t,.18);introText('小模型',108,566,115,d/.45);break
 case 'small':still(9,u,t,.16,-1);introText('空间交互',108,566,115,d/.45);break
 case 'flangeFlash':c.drawImage(extra,0,0,W,H);introText('工业设计',108,628,115,d/.45);break
 case 'six':case 'macro':case 'metal':case 'fit':{
  c.drawImage(extra,0,0,W,H);shade(.45)
  if(k==='six'){
    withA(s(.3,1.4,d)*(1-s(.74,1,u)),()=>{txt('06',106,245,134,L,'left',700,EN);txt('均 布 孔',118,362,30,L)})
  }
  if(k==='fit'){tip='未来构想   /   装配动画';withA(s(.3,1.1,d)*(1-s(.78,1,u)),()=>{txt('装配预演',109,200,49,L,'left',700);txt('ASSEMBLY  /  08',111,273,24,Y,'left',500,MN)})}
  if(k==='metal'||k==='macro'||k==='six')tip='三维渲染'
  break}
 case 'drawing':still(4,u,t,.07,-1);break
 case 'numbers':{
  wire(d,u);light=true;break}
 case 'change':{
  f(0,0,W,H,C);c.save();c.translate(960,495);c.rotate(-.11+.05*u)
  for(let i=-2;i<=2;i++)txt('重来？',0,i*235-140*(1-out(d)),229,i===0?D:'#15151729','center',900);c.restore();break}
 case 'omega':{
   field(t,1);introText('Ω',361,441,484,d/.93,L,'center',800,EN)
   introText('Omega Agent',725,442,107,(d-.2)/.98,L,'left',800,EN)
   txt('本地智能体  /  开源项目',735,623,45,Y,'left',600)
   break}
 case 'screen':case 'rerun':board(d,u,k==='screen'?0:1);tip='项目仓库截图';break
 case 'steps':fork(d,u);light=d>10.5;tip='调度实测   /   自编几何节点';break
 case 'out':table(d,u,false);light=true;tip='计算结果   /   毫米';break
 case 'compare':{
   f(0,0,W,H,'#0c1015');line(960,197,960,834,'#525255',1)
   for(let i=0;i<2;i++){
    rotor(500+i*920,478,267,i?8:6,b(.2+i*.22,2,d),.18*u,L,i?C:L)
    txt(i?'修改版    /    8 孔':'原版本    /    6 孔',500+i*920,837,32,i?Y:L,'center',600)
   }break}
 case 'question':still(1,u,t,.07);filmText('多问一句。',d,u);break
 case 'persona':field(t,1);introText('小素',132,420,176,d/.78);introText('XIAOSU    1B',146,620,53,(d-.2)/.74,Y,'left',500,MN);break
 case 'voice':quote(d,u);tip='CPU 实测   /   人格版';break
 case 'params':{
   pulseDots(d,u)
   if(d>6){withA(s(6,7,d),()=>{txt('中文合成对话   /   全参数微调',140,776,28,L)})}break}
 case 'weights':{
   still(5,u,t,.24);f(0,0,W,H,ramp(0,0,1520,0,['#030304cb','#00000000']))
   introText('开放权重',121,413,103,d/.91);introText('github.com/enisisuko/xiaosu-1b',126,569,38,(d-.34)/.83,L,'left',500,MN)
   txt('BF16     /     1.0     /     中文人格版',129,679,30,Y);break}
 case 'search':{
  field(t,2,.22);f(0,0,W,H,'#0b0c1088')
  txt('小素 1B   /   另一道题',122,242,32,Y)
  types(119,390,'用一句短诗，写一扇还没打开的门。',d-.4,56,L,.083)
  withA(s(3.36,4,d),()=>types(118,641,'门没开，钥匙在。它在。',d-3.45,81,L,.17))
  tip='CPU 实测   /   模型原文';break}
 case 'dollhouse':still(9,u,t,.08);break
 case 'rules':whiteTitle(d,u,'一张图','一条游戏规则','enisisuko / onewordgame');light=true;tip='公开原型';break
 case 'play':room(c,d);tip='按测试路径制作的场景动画';break
 case 'tests':testScenes(d,u);tip='模拟数据   /   脚本实测';break
 case 'check':still(2,u,t,.07);filmText('放得下吗？',d,u);tip='概念画面';break
 case 'proto':whiteTitle(d,u,'孔位设计台','把尺寸画出来','01    /    DXF    +    CSV');light=true;tip='本片制作的交互原型';break
 case 'live':{
   f(0,0,W,H,'#f9f9f4');{let focus=s(7.9,9.8,d)*(1-s(14.6,16.2,d)),z=1+.19*focus;c.drawImage(extra,-331*(z-1),-654*(z-1),W*z,H*z)}light=true
   f(1506,19,311,51,'#17191b');txt('原型实录   /   浏览器',1662,43,24,L,'center',500)
   break}
 case 'verified':table(d,u,true);light=true;tip='导出文件回读   /   毫米';break
 case 'limits':{
   paper();light=true
   f(1005,0,915,H,D);photo(7,u,1.24,-.14+u*.2,.2,1005,0,915,H)
   introText('仍需验证',100,306,79,d/.84,D)
   ;['材料选择','受力与形变','装配公差'].forEach((str,i)=>{let h=out((d-.75-i*1.28)/.84);withA(h,()=>{line(108,435+i*129,876,435+i*129,'#55595c',1);txt('0'+(i+1),108,493+i*129,27,'#c73b14','left',600,MN);txt(str,219+48*(1-h),493+i*129,43,D,'left',700)})});tip='验证项目示意';break}
 case 'factory':still(6,u,t,.09,-1);tip='未来构想   /   概念画面';break
 case 'future':{
   f(0,0,W,H,C);c.save();c.translate(960,490);let z=1+.3*pow(1-u,2);c.scale(z,z)
   introText('制造的下一步',0,0,182,d/.65,D,'center',900);c.restore();mid('引 素    /    未 来 构 想',747,37,D);break}
 case 'needs':decisions(d,u);tip='未来构想';break
 case 'recover':{
  f(0,0,W,H,D);introText('回到分歧发生的地方。',111,343,86,d/.65)
  for(let i=0;i<7;i++){let xx=140+269*i;line(xx,642,xx+(i<6?269:0),642,G,2);circle(xx,642,12,L);if(i===2){line(xx,642,xx+262,486,C,3);line(xx+262,486,xx+534,486,C,3);circle(xx+534,486,11,C)}}let tx=out(u*1.6);circle(1754-tx*1076,642,29,C);tip='未来构想';break}
 case 'cell':still(6,u,t,.05);tip='未来构想   /   概念画面';filmText('人来批准。',d,u);break
 case 'probe':still(7,u,t,.07);tip='未来构想   /   概念画面';break
 case 'hand':still(2,u,t,.05,-1);tip='未来构想   /   概念画面';break
 case 'margin':{
  gate(c,u,3);introText('还有一步。',960,494,120,d/.81,L,'center',700);break}
 case 'who':still(8,u,t,.07);break
 case 'how':{
   paper();light=true;let n=4;for(let j=0;j<n;j++){let y=220+j*176;line(127,y+80,1783,y+80,'#b7b3aa',1);txt('0'+(j+1),129,y,35,D,'left',700,MN);txt(['理解要求','确认尺寸','检查孔位','生成图纸'][j],352,y,54,D,'left',700)
   if(j===2){let x=out((d-.5)/1.15);mask(970,y-65,798*x,129,()=>{f(970,y-65,798,129,'#eb4b20');txt('孔位超出外缘  2 mm',1000,y,49,D,'left',700)})}else if(j<2){txt('通过',990,y,42,'#48665a','left',500)}else txt('等待修改',990,y,42,'#686761')}
   break}
 case 'where':if(d<3.1)still(9,u,t,.06,-1);else room(c,21.65+(d-3.1)*.99);break
 case 'team':{
  const order=[8,4,3];for(let j=0;j<3;j++){let x=640*j,q=s(0,.91,d-j*.33);mask(x,0,640,H*q,()=>{photo(order[j],u,1.08+.04*u,[-.035,-.20,.36][j],0,x,0,640,H);f(x,0,3,H,D)})}
  shade();break}
 case 'opengate':gate(c,u,2);break
 case 'walk':still(10,u,t,.015);withA(1-s(0,1.26,d),()=>f(0,0,W,H,'#fffbf1'));break
 case 'end':{
   gate(c,u,3);f(0,0,W,H,'#07080a63');if(d<4){
    introText('加入引素',960,486,127,d/.85,L,'center');withA(s(.65,1.55,d),()=>mid('一起，推开这扇门。',672,44,Y))
   }else{mark(795,456,68,1);txt('引 素',905,452,113,L,'left',900);mid('github.com/enisisuko',646,34,L,500,MN);mid('从一个项目开始认识我们',730,28,G,500)}
   withA(s(8.2,8.96,d),()=>f(0,0,W,H,'#000000'));break}
 }
 if(t>=57&&t<105)nameplate('01','OMEGA AGENT',t-57,light)
 else if(t>=111&&t<158)nameplate('02','小素 1B',t-111,light)
 else if(t>=163&&t<230)nameplate('03','ONEWORDGAME',t-163,light)
 else if(t>=230&&t<300&&k!=='live')nameplate('04','孔位设计台',t-230,light)
 else if(t>=314&&t<357)nameplate('05','自动化制造',t-314,light)
 if(tip)label(tip,light&&k!=='limits')
 if(['cold','graphite','drawing','dollhouse','who','where','team','walk'].includes(k))label('概念影像')
 if(t>=46&&t<46.16||t>=93&&t<93.16||t>=230&&t<230.16||t>=309&&t<309.16||t>=362&&t<362.16){
   withA(.31*(1-d/.16),()=>f(0,0,W,H,L))
 }
 if((t>19.46&&t<20)||(t>104.6&&t<105)||(t>157.52&&t<158)||(t>229.55&&t<230)||(t>410.32&&t<411))withA(s(len-.55,len,d),()=>f(0,0,W,H,'#060709'))
 const r=sub.find(z=>t>=z[0]&&t<z[1])
 if(r&&k!=='voice'){
  let a=s(0,.18,t-r[0])*(1-s(r[1]-.24,r[1],t))
  withA(a,()=>{
   let y=986
   if(!light)f(0,879,W,201,ramp(0,879,0,1080,['#02030300','#02030491','#020303cc']))
   else f(0,936,W,144,ramp(0,936,0,1080,['#f2efe600','#f2efe6f7','#f2efe6']))
   c.shadowColor=light?'transparent':'#000b';c.shadowBlur=7;c.shadowOffsetY=2
   mid(r[2],y+7*(1-a),43,light?D:L,500)
  })
 }
 c.restore()
}


const getJson=name=>JSON.parse(readFileSync(name,'utf8'))
const cv=createCanvas(W,H);c=cv.getContext('2d')
sub=getJson('cues.json');example=getJson('trace.json')
photos=await Promise.all(['plate','cell','people'].map(x=>loadImage(x+'.png')))
imgs=await Promise.all(['agent-running','rerun-modal'].map(x=>loadImage('../screenshots/omega-'+x+'.png')))
let old='',current=null
async function draw(idx){
 let t=idx/24,e=sceneFile(t);if(e.file!==old){current=e.file?await loadImage(e.file):null;old=e.file}
 render(t,e,current)
}
let mode=process.argv[2]
if(mode==='review'){
 mkdirSync('review',{recursive:true})
 let times=[1,5.5,11,16.8,21.5,25.4,27.5,29,35,44,48,54.5,59,65,73.8,82,91,97,101,113,120,126,138,145,154.1,166,174,181,189,194,201.5,207,211.5,220,228,234,244,253.8,258.5,267,279,288,298,306,312,320.5,328,337.1,343,349,356,365,373,382,388,397,406,412.7,416.8,419]
 const sheets=createCanvas(1280,720),p=sheets.getContext('2d')
 for(let j=0;j<times.length;j++){
    await draw(Math.round(times[j]*24))
    p.drawImage(cv,(j%3)*426,Math.floor(j%9/3)*240,426,240)
    if(j%9===8||j===times.length-1){let z=sheets.toBuffer('image/jpeg',80);writeFileSync('review/sheet'+Math.floor(j/9)+'.jpg',z);console.log('STILLS='+z.toString('base64'));p.clearRect(0,0,1280,720)}
 }
 console.log('Review samples',times.length)
}else if(mode==='strip'){
 const a=Number(process.argv[3]),b=Number(process.argv[4])
 const ff=spawn('ffmpeg',['-nostdin','-v','error','-y','-f','rawvideo','-framerate','24','-pix_fmt','rgba','-s','1920x1080','-i','pipe:0','-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p','-c:v','libx264','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-crf','16','-preset','fast','-g','48','-threads','4','-an','segment'+a+'.mp4'],{stdio:['pipe','inherit','inherit']})
 let result=once(ff,'close')
 for(let i=a*24;i<b*24;i++){
    await draw(i)
    const pixels=cv.getContext('2d').getImageData(0,0,W,H).data
    if(!ff.stdin.write(Buffer.from(pixels.buffer,pixels.byteOffset,pixels.byteLength)))await once(ff.stdin,'drain')
 }
 ff.stdin.end();const [ret]=await result
 if(ret!==0)throw Error('video encode failed '+ret)
 console.log('Segment',a,b,(b-a)*24,'frames')
}
