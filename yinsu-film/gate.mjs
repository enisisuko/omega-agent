// YINSU · pressure gate. Frame coordinates are 1920 × 1080.
// No simulation state: the camera, mechanisms and airborne particles are functions of time.
const PI=Math.PI, TAU=PI*2, sin=Math.sin, cos=Math.cos, sqrt=Math.sqrt;
const sat=x=>Math.max(0,Math.min(1,x));
function ramp(a,b,t){let x=sat((t-a)/(b-a));return x*x*(3-2*x)}
function hash(i){let r=sin(17.123+i*95.471)*12345.789;return r-Math.floor(r)}
function grad(g,cs){cs.forEach((v,i)=>Array.isArray(v)?g.addColorStop(v[0],v[1]):g.addColorStop(i/(cs.length-1),v));return g}
function line(c,x,y,w,h,...cs){return grad(c.createLinearGradient(x,y,w,h),cs)}
function radial(c,x,y,r,...cs){return grad(c.createRadialGradient(x,y,0,x,y,r),cs)}
function rect(c,x,y,w,h,k){c.fillStyle=k;c.fillRect(x,y,w,h)}
function disk(c,r,k,x=0,y=0){c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=k;c.fill()}
function arc(c,r,w,k,a=0,b=TAU){c.beginPath();c.arc(0,0,r,a,b);c.lineWidth=w;c.strokeStyle=k;c.stroke()}
function path(c,ps,k){
 c.beginPath();c.moveTo(ps[0],ps[1]);
 for(let i=2;i<ps.length;i+=2)c.lineTo(ps[i],ps[i+1]);c.closePath();c.fillStyle=k;c.fill()
}
function tr(c,x,y,dx,dy,w,k){c.beginPath();c.moveTo(x,y);c.lineTo(dx,dy);c.lineWidth=w;c.strokeStyle=k;c.stroke()}
function halo(c,x,y,w,h,col,power=1){
 if(w<.1||h<.1||power<.002)return;
 c.save();c.translate(x,y);c.scale(w,h);c.globalAlpha*=sat(power);
 rect(c,-1,-1,2,2,radial(c,0,0,1,col,[.22,col.replace('1)','0.45)')],[1,col.replace('1)','0)')]));c.restore()
}
function repeat(c,n,start,fn){
 c.save();c.rotate(start);
 for(let i=0;i<n;i++){fn(i);c.rotate(TAU/n)}c.restore()
}
function segmented(c,r,w,n,pad,k,offset=0){
 for(let i=0;i<n;i++)arc(c,r,w,typeof k==='function'?k(i):k,offset+i*TAU/n+pad,offset+(i+1)*TAU/n-pad)
}
function bolt(c,x,y,d){
 disk(c,d*1.26,'#020409',x,y);disk(c,d,'#758692',x,y);
 disk(c,d*.94,'#273038',x,y+d*.22);disk(c,d*.61,'#0c1015',x,y);
 tr(c,x-d*.52,y+d*.35,x+d*.52,y-d*.35,d*.24,'#364652')
}
// Textures have a fixed, camera-independent resolution. In a Canvas implementation
// with no offscreen constructor, fall back to drawing the same detail directly.
const sheets=new WeakMap();
function sheet(c,key,span,res,paint){
 const canvas=c.canvas;
 let cache=canvas&&sheets.get(canvas);
 if(!cache&&canvas){cache=new Map();sheets.set(canvas,cache)}
 if(!cache){paint(c);return}
 if(!cache.has(key)){
  let dst=null;
  try{
   if(canvas.ownerDocument){dst=canvas.ownerDocument.createElement('canvas');dst.width=dst.height=res}
   else if(typeof OffscreenCanvas!=='undefined')dst=new OffscreenCanvas(res,res);
   else dst=new canvas.constructor(res,res);
   if(dst.width!==res||dst.height!==res)dst=null;
  }catch{dst=null}
  if(dst){let g=dst.getContext('2d');g.translate(res/2,res/2);g.scale(res/span,res/span);paint(g)}
  cache.set(key,dst)
 }
 const img=cache.get(key);if(img)c.drawImage(img,-span/2,-span/2,span,span);else paint(c)
}
function alloy(c,r,light=0){
 return line(c,-r,-r*.6,r,r*.6,...(light?
 ['#080b0f','#474d54','#a8bac4','#29333e','#0e141b','#313b42','#956444','#130f0e']:
 ['#0b0f14','#232e37','#47545f','#1c252f','#080d13','#181c22','#3b2c28','#0a0b0f']))
}
function groove(c,r,w=2){arc(c,r+.75,w+1,'rgba(194,222,242,.25)');arc(c,r,w,'#030507')}
function lathe(c,rmin,rmax,count){
 for(let i=0;i<count;i++){
  let a=hash(i*4.5)*TAU,r=rmin+(rmax-rmin)*hash(i*9.8);
  arc(c,r,.22+hash(i*11.5)*.55,i%4?'rgba(0,0,0,.2)':'rgba(231,242,252,.19)',a,a+.1+hash(i*3)*.7)
 }
}
function knurl(c,r,n,h,w,color,step=4){
 repeat(c,n,0,i=>{rect(c,r,-w/2,i%step===0?h:h*.55,w,color)})
}
function rotor(c){
 const a=alloy(c,460),b=alloy(c,470,1);
 // Forged annular face and twelve recessed ribs.
 disk(c,442,'#05070b');disk(c,429,b);disk(c,424,a);
 arc(c,412,19,'#0a1015');arc(c,412,12,b);groove(c,400,3);
 disk(c,395,line(c,-230,-390,300,350,'#263440','#50606d','#212d37','#10171d','#352924'));
 segmented(c,326,130,12,.003,i=>i%2?'rgba(8,10,14,.32)':'rgba(6,9,13,.11)');
 repeat(c,12,0,i=>{
  path(c,[141,-11,207,-27,348,-52,384,-42,395,-14,395,13,382,36,219,34,141,14],'#080d12');
  path(c,[143,-9,206,-25,347,-49,379,-39,389,-14,389,12,378,30,217,30,142,11],line(c,240,-44,240,32,'#8d98a0','#38434b','#192831','#1d2126','#0a1015'));
  tr(c,214,-26,351,-50,1.6,'#93a3af');
  rect(c,207,-6,145,9,'#070c10');rect(c,218,-5,115,2,'#87929c');
  for(let j=0;j<6;j++)rect(c,255+j*12,12,7,5,'#090f14');
  bolt(c,367,-19,8);bolt(c,367,13,8);
  tr(c,130,35,370,99,3,'#0b1014');
  tr(c,130,37,370,101,.9,'#757e83');
  if(i%3===1){rect(c,290,43,46,5,'#c44c20');rect(c,338,43,7,5,'#f6b875')}
 });
 lathe(c,155,429,700);
 groove(c,242);groove(c,251,1);groove(c,364,1);groove(c,388,3);
 disk(c,200,'#070a0e');arc(c,189,12,b);knurl(c,175,144,9,2,'#74808c');
 disk(c,166,a);groove(c,163);arc(c,152,5,b);
 repeat(c,16,PI/16,()=>bolt(c,136,0,8));
 disk(c,118,'#11171b');arc(c,115,4,b);arc(c,107,8,'#03080b');
 disk(c,97,b);disk(c,93,a);
 segmented(c,77,17,8,.04,'#060b10');disk(c,56,'#04070b');
 disk(c,49,b);disk(c,46,'#121821');disk(c,29,'#070a0f');
 arc(c,22,2,'#bf643d');disk(c,11,'#421d0a');
 // The axial seal lies on the split plane. Both halves are drawn from this one plate.
 tr(c,0,-430,0,430,6,'#07090b');tr(c,3,-430,3,430,1.15,'#a19186');
 for(let j of [-1,1])for(let k=0;k<4;k++){let y=j*(198+49*k);rect(c,-17,y-8,34,18,'#0b0c0e');rect(c,-16,y-6,12,13,'#565e65');rect(c,4,y-6,12,13,'#3d4449')}
}
function jamb(c){
 // The cavity inside the airlock is left transparent.
 let a=alloy(c,620),b=alloy(c,614,1);
 arc(c,546,252,'#070b0e');arc(c,586,153,a);arc(c,623,71,'#11171d');
 repeat(c,36,PI/36,i=>{
  rect(c,583,-38,91,76,'#040608');
  rect(c,586,-34,80,68,line(c,590,-35,590,35,'#62707a','#1c2730','#0d151c','#1d2023'));
  for(let j=0;j<6;j++){rect(c,602+7*j,-25,4,46,'#04090c');rect(c,602+7*j,-25,1,46,'#38454c')}
  if(i%3===0){bolt(c,655,0,8);rect(c,600,-32,32,4,'#bd582c')}
 });
 arc(c,577,14,b);groove(c,570);arc(c,552,32,'#07090c');
 segmented(c,551,24,48,.013,a);segmented(c,548,3,48,.015,b);
 knurl(c,537,288,12,2,'#a2adb1',6);
 arc(c,518,28,a);arc(c,529,4,b);groove(c,508,3);
 repeat(c,48,PI/48,()=>bolt(c,518,0,6.5));
 arc(c,462,82,'#030609');arc(c,435,31,a);arc(c,424,7,b);
 groove(c,431,2);groove(c,442,2);
 segmented(c,455,8,36,.009,b);lathe(c,423,579,530)
}
function vehicle(c){
 const a=alloy(c,490),b=alloy(c,486,1);
 arc(c,479,40,'#151a20');arc(c,498,4,b);
 segmented(c,478,35,24,.004,a);segmented(c,485,14,24,.013,'#06090a'); 
 repeat(c,24,0,i=>{
  tr(c,460,0,499,0,2,'#0d1012');tr(c,460,2,499,2,1,'#656a6d');
  rect(c,465,9,6,22,'#080c10');rect(c,465,34,6,10,'#bd5624');
  if(i%3===2)rect(c,477,9,10,89,'#543327');
  for(let j=0;j<12;j++)rect(c,478,10+j*8,8,3,'#1c2633')
 })
}
function dog(c){
 const metal=line(c,401,-36,401,36,'#1a232b','#a0adb7','#3e474b','#141b22','#283038','#0a0c10');
 path(c,[343,-20,366,-39,478,-39,509,-21,509,22,475,40,368,40,343,22],'#030607');
 path(c,[347,-19,367,-35,475,-35,500,-19,500,18,473,35,367,35,347,19],metal);
 rect(c,351,-15,49,30,'#0a0e12');rect(c,354,-12,37,24,'#374247');
 tr(c,404,-23,453,-23,3,'#afb4b7');rect(c,404,-13,72,26,'#0a1114');
 rect(c,406,-10,61,20,'#8a371a');for(let k=0;k<5;k++)rect(c,415+k*11,-10,4,20,'#1a1614');
 bolt(c,477,-16,4);bolt(c,477,16,4);
 tr(c,368,-34,461,-34,1.3,'#c9dce2')
}
function chamber(c,focus,camX,camY,travel,night){
 // Eight faces in perspective. Roll is applied by the caller.
 const F=960,D=focus,step=1.16;
 const pts=[[-.72,-1.34],[.72,-1.34],[1.54,-.58],[1.54,.55],[.82,1.17],[-.82,1.17],[-1.54,.55],[-1.54,-.58]];
 const proj=z=>[F/z,-camX*F/z,-camY*F/z];
 const near=.45;
 if(D<=near)return;
 const tracks=[];
 for(let k=0;k*step<D-near;k++){
  const z=D-k*step,a=proj(z),b=proj(Math.max(near,z-step));
  const tone=Math.min(1,2.9/z),scale=a[0];
  for(let i=0;i<8;i++){
   const p=pts[i],q=pts[(i+1)%8],sx=q[0]-p[0],sy=q[1]-p[1];
   const calc=(m,t)=>[(p[0]+sx*t)*m[0]+m[1],(p[1]+sy*t)*m[0]+m[2]];
   const A=calc(a,0),B=calc(a,1),C=calc(b,1),E=calc(b,0);
   if((A[0]>1230&&B[0]>1230&&C[0]>1230&&E[0]>1230)||(A[0]<-1230&&B[0]<-1230&&C[0]<-1230&&E[0]<-1230)||
      (A[1]>770&&B[1]>770&&C[1]>770&&E[1]>770)||(A[1]<-770&&B[1]<-770&&C[1]<-770&&E[1]<-770))continue;
   const floor=i===4,side=i===2||i===6,lit=i===6||i===7;
   const base=floor?'#1b2025':side?'#0c151d':i===0?'#17212b':'#10161b';
   const light=lit?'#273745':floor?'#242a2e':i===1||i===3?'#312420':'#1d2934';
   path(c,[...A,...B,...C,...E],line(c,...A,...B,'#020508',base,light,base,'#060a0e'));
   const ribbon=(a0,a1,k)=>path(c,[...calc(a,a0),...calc(a,a1),...calc(b,a1),...calc(b,a0)],k);
   const rung=(z0,z1,t0,t1,ink)=>{
    const from=proj(Math.max(near,z-step*z0)),to=proj(Math.max(near,z-step*z1));
    path(c,[...calc(from,t0),...calc(from,t1),...calc(to,t1),...calc(to,t0)],ink)
   };
   ribbon(.01,.025,'#35434e');ribbon(.025,.079,'#05080b');ribbon(.22,.228,'#070c10');ribbon(.81,.817,'#06090e');
   ribbon(.92,.952,'#010305');ribbon(.952,.963,'#232f3b');
   if(!floor){
    rung(.11,.84,.27,.76,'#080d12');rung(.135,.825,.29,.747,side?'#101822':'#12191e');
    rung(.13,.141,.285,.748,'#384047');rung(.675,.697,.29,.748,'#050609');
    if(scale>105){
     for(let h=0;h<5;h++)rung(.26+h*.064,.291+h*.064,.32,.52,'#050708');
     rung(.17,.61,.64,.68,side?'#070c13':'#172329')
    }
   }else{
    ribbon(.13,.17,'#010408');ribbon(.83,.87,'#010408');
    ribbon(.173,.176,'#745a47');ribbon(.82,.823,'#745a47');
    ribbon(.484,.517,'#070b10');
    for(let j=1;j<8;j++){
     rung(j/8,j/8+.01,.175,.825,'#080a0e');
     if(j%2===1){rung(j/8,j/8+.039,.178,.207,'#52402d');rung(j/8,j/8+.039,.79,.819,'#52402d')}
    }
   }
   const illuminated=(offset,warm,intensity)=>{
    const pulse=.6+.4*cos(1.7*k-travel*9);
    const val=night ? .22*intensity:intensity*(.62+.38*pulse);
    rung(.1,.92,offset-.035,offset+.035,'#03070a');
    c.save();c.globalAlpha*=val;
    rung(.18,.83,offset-.037,offset+.037,warm?'#8c2716':'#364958');
    rung(.18,.83,offset-.014,offset+.014,warm?'#ff632c':'#a0d4ed');
    rung(.18,.83,offset-.006,offset+.006,warm?'#ffe2b9':'#ebfdff');
    c.restore();
    const zmid=Math.max(near,z-.48*step);
    if(zmid>near){
     let [x,y]=calc(proj(zmid),offset);
     if(Math.abs(x)<1120&&Math.abs(y)<706)tracks.push([x,y,F/zmid*.24,warm,val])
    }
   };
   if(side){illuminated(.14,i===2,.96);illuminated(.86,true,.86)}
   else if(i===0||floor){illuminated(.107,floor,.68);illuminated(.89,floor,.78)}
   else if((k+i)%3===0)illuminated(.72,i===1||i===3,.88);
   // Stiffeners and narrow beveled highlights catch the light at every joint.
   rung(0,.066,0,1,'#010408');rung(.048,.065,0,1,i<4?'#4a3830':'#3a4750');
   rung(.066,.079,.03,.96,'#0a0f16');
   if(!floor){
    rung(.03,.09,.32,.48,'#242d33');rung(.036,.085,.324,.475,'#0a0d10');
    rung(.04,.08,.34,.37,k%2?'#9f3916':'#3d4c56')
   }
   if(tone<1)path(c,[...A,...B,...C,...E],'rgba(9,18,27,'+(.42*(1-tone))+')')
  }
 }
 c.save();c.globalCompositeOperation='lighter';
 for(const [x,y,r,warm,v] of tracks){
  halo(c,x,y,r*1.35,r,warm?'rgba(251,67,12,1)':'rgba(126,190,236,1)',.24*v);
  halo(c,x,y,r*1.15,r*.065,warm?'rgba(255,90,27,1)':'rgba(177,209,235,1)',.18*v)
 }
 c.restore()
}
function portal(c,dz,progress){
 // The space beyond the second leaf is deliberately overexposed.
 rect(c,-450,-450,900,900,line(c,-40,-430,110,430,'#568293','#cfe3e4','#fff7d9','#f4c38d','#bb724d'));
 c.save();c.scale(1+dz,1+dz);c.translate(-60*progress,-12*progress);
 for(let j=0;j<3;j++){
  for(let i=0;i<26;i++){
   let x=i*37-450-13*j,h=8+Math.pow(hash(i+23*j),2)*(55+20*j),w=11+31*hash(i+j*42);
   let ink=['#d1c0a7','#998c7b','#605b59'][j];
   rect(c,x,94+j*52-h,w,340,ink);
   if(i%3===1){rect(c,x+w*.26,70+j*52-h,1.25,35,ink);rect(c,x+w*.53,78+j*52-h,.8,28,ink)}
   if(i%5===0)rect(c,x-24,109+j*52-h,66,5,ink)
  }
 }
 c.restore();
 halo(c,53,-39,486,377,'rgba(255,251,226,1)',.98);
 halo(c,52,-46,218,119,'rgba(255,255,255,1)',1)
}
function mechanism(c,u,power,release,opening,fly,night){
 if(fly>.995)return;
 const spread=ramp(.04,.88,opening);
 c.save();
 c.beginPath();c.arc(0,0,425,0,TAU);c.clip();
 if(opening>0)portal(c,fly*2.4,u);else disk(c,430,'#05070a');
 if(spread<.999){
  const slit=449*spread;
  c.save();c.rotate(-.124*(1-release)+.022*sin(PI*release));
  for(let s of [-1,1]){
   c.save();
   c.translate(s*slit,0);c.beginPath();c.rect(s<0?-455:-.2,-452,455.2,904);c.clip();
   sheet(c,'face',896,2048,rotor);
   if(power>0){
    c.save();c.globalAlpha*=power;
    segmented(c,409,3.8,12,.026,'#ff6729');segmented(c,107,3.4,8,.07,'#ff8f40');
    c.rotate(.19*release);
    segmented(c,404,1.7,12,.026,'#ffb36b');c.restore()
   }
   if(opening>0){
    const q=s*17;
    rect(c,Math.min(0,q),-430,17,860,line(c,0,0,q,0,'#fffde6','#ff9f51','#683517','#0b0c11'));
    for(let i=0;i<38;i++)rect(c,s*7,-412+i*22,s*10,4,'#352923');
    rect(c,s*2,-424,s*1.7,848,'#fffcec')
   }
   c.restore()
  }
  if(power>0){
   c.save();c.globalCompositeOperation='lighter';
   let len=405*sqrt(Math.max(0,1-(slit/425)**2));
   if(opening>0)for(let s of [-1,1])halo(c,s*slit*.98,0,50+slit*.45,Math.max(2,len*1.25),'rgba(255,147,62,1)',.65*(1-spread));
   c.restore()
  }
  c.restore()
 }
 c.restore();
 if(fly<.85){
  sheet(c,'rim',1376,2496,jamb);
  c.save();c.rotate(.17+release*PI/3.2);
  sheet(c,'gear',1020,1712,vehicle);c.restore();
  // Twelve actuators unlock one after another in mirrored banks.
  repeat(c,12,PI/12,i=>{
   let h=ramp(.019*Math.min(i,12-i),.78+.019*Math.min(i,12-i),release);
   let d=h*(2-h)*99+4*sin(PI*h*2)*sin(PI*h);
   c.save();c.translate(d,0);dog(c);
   let pulse=ramp(.073*i,.073*i+.17,power);
   if(pulse>.001){
    c.save();c.globalAlpha*=pulse;rect(c,408,-7,57,12,'#f65113');
    for(let j=0;j<5;j++)rect(c,410+11*j,-6,6,9,'#fff1b0');
    c.globalCompositeOperation='lighter';halo(c,435,0,71,41,'rgba(245,65,15,1)',.48);c.restore()
   }
   c.restore();
   if(!night){
    let hot=.24+.7*pulse;
    arc(c,550,5,'#7a2f17',-.19,.19);
    c.save();c.globalAlpha*=hot;arc(c,550,3.6,'#ff6926',-.17,.17);
    arc(c,550,1.4,'#ffe1af',-.16,.16);
    if(i%3===1)arc(c,579,6,'#ceefff',-.13,.13);
    c.restore()
   }
  });
  const air=.22+power*.48;
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=night ? .12:air;
  for(let j=0;j<3;j++)arc(c,421,14+j*10,'rgba(233,78,22,.081)');
  arc(c,420,1.7,'#ff9b50');arc(c,574,2.6,'#7e9bb3',3.55,4.91);
  c.rotate(-2+u*5.7+release*2.4);
  for(let j=0;j<3;j++)arc(c,523-j*49,2.8,'#a2d3ee',-.19,.33);
  for(let i=0;i<9;i++)arc(c,505,13+i*3,'rgba(75,152,203,.044)',-.24+.028*i,.3-.026*i);
  c.restore()
 }
}
function beam(c,x,y,level,u,width,rise){
 if(level<.002)return;
 const bright=level;
 c.save();c.translate(x,y);c.globalCompositeOperation='lighter';
 let m=1800+width;
 for(let j=0;j<28;j++){
  let a=(j%2?PI:0)+.85*(hash(j*2)-.5)+.17*sin(.8*j+1.95*u);
  c.save();c.rotate(a);
  let s=(.015+.15*hash(3*j+22))*m;
  let ox=(hash(j+24)-.5)*rise;
  const col=line(c,0,0,m,0,'rgba(244,212,178,.093)','rgba(255,194,143,.035)','rgba(255,212,182,0)');
  c.globalAlpha*=bright*(.26+.74*hash(j+18));
  path(c,[0,ox,m,-s+ox,m,s*.26+ox,0,ox+1],col);
  c.restore()
 }
 halo(c,0,0,1450,669,'rgba(255,182,109,1)',bright*.36);
 halo(c,0,0,410+width,420+rise,'rgba(255,239,199,1)',bright*.54);
 halo(c,0,0,2090,18,'rgba(244,157,66,1)',bright*.5);
 halo(c,0,0,780,3.6,'rgba(252,243,201,1)',bright*.82);
 c.restore()
}
function motes(c,t,forward,x,y,energy){
 c.save();c.globalCompositeOperation='lighter';c.translate(x,y);
 for(let i=0;i<353;i++){
  let z=.42+((hash(17*i+1)*6+59.7-forward*(.86+.14*hash(i+28)))%6);
  let a=hash(i*3)*TAU+.13*t;
  let r=(.14+hash(i*8)*3.42)*568/z;
  let xx=cos(a)*r+sin(i+t*4)*44/z,yy=sin(a)*r*.81+t*36/z;
  if(xx+x<0||xx+x>1920||yy+y<0||yy+y>1080)continue;
  let n=(.66+hash(i+17)*1.75)/z;
  let opacity=(.06+.54*hash(i+21))*(.62+.38*sin(t*7+i))*sat((6.42-z)*1.7)*sat((z-.42)*3);
  c.globalAlpha=sat(opacity*energy);
  if(n>2.5)halo(c,xx,yy,n*2.9,n*2.9,'rgba(249,207,151,1)',.56);
  else if(r>190&&forward>1)tr(c,xx,yy,xx+xx*.006/z,yy+yy*.006/z,Math.max(.6,n*.76),i%4===0?'#ff8d40':'#c6d8e3');
  else disk(c,Math.max(.45,n),i%3?'#f7dcbd':'#ff8547',xx,yy)
 }
 c.restore()
}
function camera(t,shot){
 if(shot===0){
  const p=1-(1-t)**1.78;
  return [2.39+9.58*(1-p),-.31*(1-p)+.18*sin(t*TAU)*sin(t*PI),.24-.2*p+.06*sin(PI*t),-.105*(1-p)+.022*sin(t*TAU),.24*ramp(.48,1,t),0,0,0,p*9.58]
 }
 if(shot===1){
  const p=ramp(.015,.977,t);
  return [.654+.675*p,-.386+.43*p,-.414+.42*p+.062*sin(PI*t),.135-.182*p,.16+.84*ramp(.04,.66,t),ramp(.26,.96,t),0,0,t*.75]
 }
 if(shot===2){
  const q=ramp(.29,.99,t);
  return [1.91-.23*t-1.48*q,.033*(1-t),.064*(1-t),-.054*(1-t)+.054*q,1,1,ramp(.107,.736,t),q,1.71*q+t*.32]
 }
 return [4.35+2.35*t,.058*(1-t),.034-.043*t,.048*(1-t),0,0,0,0,t*.48]
}
export function gate(c,u,shot=0){
 u=sat(u);
 const [depth,ox,oy,roll,power,release,opening,fly,forward]=camera(u,shot);
 const scale=960/depth, cx=-ox*scale,cy=-oy*scale;
 const night=shot===3,day=shot===2;
 const X=960+cx*cos(roll)-cy*sin(roll),Y=524+cx*sin(roll)+cy*cos(roll);
 c.save();c.globalCompositeOperation='source-over';c.globalAlpha=1;
 rect(c,0,0,1920,1080,radial(c,X,Y,Math.max(670,scale*2.4),'#354550','#1a222c','#030609'));
 c.save();c.translate(960,524);c.rotate(roll);
 c.save();c.translate(cx,cy);c.scale(scale/555,scale/555);
 mechanism(c,u,power,release,opening,fly,night);
 c.restore();
 chamber(c,depth,ox,oy,u,night);
 c.restore();
 c.save();c.globalCompositeOperation='lighter';
 const haze=night ? .14:shot===1 ? .36:.48;
 halo(c,X-scale*.66,Y-scale*.69,722,556,'rgba(103,167,212,1)',haze*.38);
 halo(c,X+scale*.73,Y+scale*.28,602,412,'rgba(246,90,36,1)',haze*.34);
 if(!night){
  let shine=ramp(.05,.44,u)*(1-ramp(.65,1,u));
  let coldX=X-scale*.804,coldY=Y-scale*.547;
  halo(c,coldX,coldY,320,165,'rgba(133,194,232,1)',.24+.21*shine);
  halo(c,coldX,coldY,880,6.6,'rgba(109,197,247,1)',.19+.22*shine);
  let hotX=X+scale*.81,hotY=Y+scale*.22;
  halo(c,hotX,hotY,152,156,'rgba(251,79,20,1)',.15+.25*power);
  halo(c,hotX,hotY,641,5,'rgba(247,93,27,1)',.12+.18*power);
  if(shot===1){
   let a=3.77+release*PI*.94;
   halo(c,X+cos(a)*scale*.87,Y+sin(a)*scale*.87,384,210,'rgba(188,213,232,1)',.27)
  }
 }
 c.restore();
 if(day){
  const reveal=ramp(.006,.165,opening)*(1-.36*fly);
  beam(c,X+scale*.11*opening,Y-scale*.073,reveal,u,Math.min(600,scale*.53*opening),Math.min(350,scale*.18));
 }
 motes(c,u,forward,shot===1?1030:X,shot===1?614:Y,night ? .5:1+.68*opening);
 const edge=grad(c.createRadialGradient(960,520,266,960,520,1177),['rgba(0,3,8,0)',[.48,'rgba(0,3,8,.10)'],[1,'rgba(0,3,8,.72)']]);
 rect(c,0,0,1920,1080,edge);
 if(night){
  rect(c,0,0,1920,1080,'rgba(1,4,8,.35)');
  rect(c,0,0,1920,1080,radial(c,960,516,727,'rgba(1,3,6,.9)','rgba(1,3,7,.71)','rgba(2,3,6,0)'))
 }
 if(day){
  const white=ramp(.685,.956,u),shock=.13*ramp(.134,.18,u)*(1-ramp(.18,.27,u));
  rect(c,0,0,1920,1080,'rgba(255,251,241,'+sat(white+shock)+')')
 }
 c.restore()
}
