// The archivist's studio. Pure, seekable 2D projection of a 3D miniature.
// Input is a CanvasRenderingContext2D in 1920 x 1080 space, t in [0,45] seconds.
export function room(c,t) {
 const {sin,cos,PI,abs,min,max,sqrt,floor}=Math, T=PI*2;
 const sat=x=>min(1,max(0,x)), ler=(a,b,r)=>a+(b-a)*r;
 const smooth=x=>(x=sat(x), x*x*(3-2*x)), E=(a,b)=>smooth((t-a)/(b-a));
 const hash=n=>{const x=sin(n*127.1+311.7)*43758.5453123;return x-floor(x)};
 const shot=[9,15,21,27,34,40,1e6].findIndex(n=>t<n);
 const local=t-[0,9,15,21,27,34,40][shot];
 const q=sat(local/[9,6,6,6,7,6,5][shot]), p=1-(1-q)**2.6;
 const slide=E(22.15,24.32),unlock=E(32.76,33.14),open=E(35.4,38.65);
 const cams=[
 // x,y,z,yaw,pitch,pixels per unit
 [[5.2,2.4,1.95,48,38,147],[5.1,3.25,2.19,29,26,96]],
 [[3.36,2.18,1.64,29,43,265],[2.99,2.25,1.415,6,68,506]],
 [[3.41,.21,3.14,34,15,223],[3.21,.22,3.44,4,5,326]],
 [[4.84,3.04,.89,26,18,345],[5,3.92,1.08,9,46,638]],
 [[6.77,.37,2.33,25,13,403],[6.58,.35,2.26,3,3,610]],
 [[8.05,.48,1.98,19,12,171],[8.54,.17,1.92,2,2,256]],
 [[6.4,1.77,1.89,17,15,157],[5.06,3.23,2.19,36,25,94]]
 ];
 let [a,b]=cams[shot], [X,Y,Z,A,B,K]=a.map((v,i)=>ler(v,b[i],.78*p+.22*q));
 if(shot===3){Y=3.08+.18*p+.74*slide;B=18+8*q+20*E(22.4,25.6);K=345+160*p+118*slide}
 A*=PI/180;B*=PI/180;
 const ca=cos(A),sa=sin(A),cb=cos(B),sb=sin(B);
 const P=(x,y,z)=>[960+K*(ca*(x-X)-sa*(y-Y)),513+K*(sb*(sa*(x-X)+ca*(y-Y))-cb*(z-Z))];
 const path=(ps,close=1)=>{c.beginPath();c.moveTo(...ps[0]);for(let j=1;j<ps.length;j++)c.lineTo(...ps[j]);if(close)c.closePath()};
 const line=(ps,col,w)=>{path(ps,0);c.strokeStyle=col;c.lineWidth=w;c.stroke()};
 const poly=(ps,col)=>{path(ps);c.fillStyle=col;c.fill()};
 const rec=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 const circ=(x,y,r,col)=>{c.beginPath();c.arc(x,y,r,0,T);c.fillStyle=col;c.fill()};
 const ring=(x,y,r,col,w)=>{c.beginPath();c.arc(x,y,r,0,T);c.strokeStyle=col;c.lineWidth=w;c.stroke()};
 const linear=(x,y,xx,yy,...s)=>{const g=c.createLinearGradient(x,y,xx,yy);s.forEach((v,i)=>g.addColorStop(i/(s.length-1),v));return g};
 const halo=(x,y,r,v,w)=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,v);g.addColorStop(1,w);rec(x-r,y-r,r*2,r*2,g)};
 function fade(value,fn){if(value<.002)return;c.save();c.globalAlpha*=sat(value);fn();c.restore()}
 function word(s,x,y,h,color,align='center',font='sans-serif'){
  c.save();c.translate(x,y);c.scale(h/100,h/100);
  c.fillStyle=color;c.font='bold 100px '+font;c.textAlign=align;c.textBaseline='middle';c.fillText(s,0,0);c.restore()
 }
 // Position a 2D drawing on a horizontal surface, back wall or side wall.
 function plane(k,x,y,z,fn,delay){
  const alpha=E(3+(delay??(x*.18+y*.06)),4.15+(delay??(x*.18+y*.06)));
  if(alpha<=.001)return;
  const [u,v]=P(x,y,z);
  c.save();c.globalAlpha*=alpha;
  c.transform(K*(k===2?-sa:ca),K*sb*(k===2?ca:sa),k===0?-K*sa:0,k===0?K*ca*sb:K*cb,u,v);fn();c.restore();
 }
 const flat=(...arg)=>plane(0,...arg),front=(...arg)=>plane(1,...arg),side=(...arg)=>plane(2,...arg);
 const c0='#161e23',c1='#253039',c2='#46535b',c3='#788589',c4='#cad0c7',iv='#f4dfb3',o='#f85825';
 function face(list,col,outline='#ffe8c01e'){
  const points=list.map(p=>P(...p));
  if(points.every(a=>a[0]<-4)||points.every(a=>a[0]>1924)||points.every(a=>a[1]<-4)||points.every(a=>a[1]>1084))return;
  const start=3+list[0][0]*.18+list[0][2]*.09;
  if(t<start+1.2){
   const wave=.25+start*.21+list[0][1]*.12+list[0][2]*.13;
   fade(.75*E(wave,wave+.78)*(1-E(start,start+1.1)),()=>{
    path(points);c.strokeStyle=hash(start*2)>.82?'#ff8037':'#93c5cc';c.lineWidth=1.15;c.stroke()
   });
   fade(E(start,start+1.1),()=>poly(points,col));
  }else poly(points,col);
  if(outline&&t>start+.85){c.strokeStyle=outline;c.lineWidth=.74;c.stroke()}
 }
 function box(x,y,z,w,d,h,top=c3,near=c1,right=c0,stroke){
  const x1=x+w,y1=y+d,z1=z+h;
  face([[x,y1,z],[x1,y1,z],[x1,y1,z1],[x,y1,z1]],near,stroke);
  face([[x1,y,z],[x1,y1,z],[x1,y1,z1],[x1,y,z1]],right,stroke);
  face([[x,y,z1],[x1,y,z1],[x1,y1,z1],[x,y1,z1]],top,stroke);
 }
 function shadow(x,y,z,rx,ry,v=.66){
   flat(x,y,z,()=>{c.scale(rx,ry);halo(0,0,1,'rgba(3,6,8,'+v+')','#04060700')});
 }
 function beam(a,b,width,col){line([P(...a),P(...b)],col,K*width)}
 function plate(w,h,col,edge){
  rec(0,0,w,h,col);
  if(edge){c.strokeStyle=edge;c.lineWidth=.008;c.strokeRect(0,0,w,h)}
 }
 c.save();c.lineJoin='round';c.lineCap='round';
 rec(0,0,1920,1080,linear(0,0,1600,1080,'#202b30','#0d141a','#070b0e'));
 halo(692,422,870,'#acb8b324','#343d4000');
 // Architectural survey grid and an actual converging point cloud.
 if(shot===0||shot===6){
  fade(.68*(1-E(1,7.3))+.08,()=>{
   for(let j=-15;j<25;j++){
    beam([-19,j,-.55],[29,j,-.55],.006,'#98c4d55c');
    beam([j,-17,-.55],[j,23,-.55],.006,'#98c4d55c');
   }
  });
  fade(.83,()=>{c.translate(970,745);c.scale(1,.30);halo(0,0,934,'#010407','#01030500')});
 }
 if(t<6.3) {
  for(let i=0;i<6900;i++) {
   let v=hash(i*22+8),w=hash(i*31+2),j=i%7;
   let x=v*10.3,y=w*7.34,z=0;
   if(j===1||j===2){y=.12;z=w*5.18}
   if(j===3){x=0;z=v*5.18}
   if(j===4){x=1.26+4.6*v;y=1.24+2*w;z=1.45}
   if(j===5){x=7.48+2.05*v;y=.24;z=3.8*w}
   if(j===6){x=2.09+2.32*v;y=.32;z=2.37+2.16*w}
   const h=hash(i*3+35),f=1-E(.04+h*.8,1.8+h*2.1),sz=.9+h*1.9;
   const [u,l]=P(x,y,z);
   c.globalAlpha=(1-E(3.7+h,5.2+h))*(.44+.5*h);
   rec(u+f*(hash(i*13+1)-.5)*1650,l+f*(hash(i*11+2)-.5)*1090,sz,sz,i%8?'#b9d4d6':'#ff762d');
  }c.globalAlpha=1;
 }
 // Foundation and honed concrete tile.
 box(-.2,-.2,-.38,10.78,7.71,.38,'#555c5d','#20272b','#0e171d');
 flat(0,0,.01,()=>{
  rec(-.16,-.16,10.71,7.62,linear(0,1,9.8,7.3,'#b7996b','#72736a','#3c4950','#354047'));
  for(let j=0;j<=10;j++)rec(j,0,.013,7.47,'#1c272c66');
  for(let j=0;j<=7;j++)rec(0,j,10.54,.013,'#14212a6b');
  for(let j=0;j<450;j++)rec(hash(3*j)*10.45,hash(3*j+1)*7.44,.011+hash(j+30)*.042,.009,j%2?'#141c2124':'#ffffed22');
  rec(0,0,10.51,1.61,linear(0,0,0,1.61,'#071217c7','#07121700'));
  rec(0,0,1,7.51,linear(0,0,1,0,'#071217a8','#07121700'));
  for(let i=0;i<4;i++){
   const d=.77+1.54*i;
   poly([[.18,d],[.18,d+1.38],[7.45,d+.25],[7.45,d-1.13]],linear(0,d,7.45,d,'#ffe2a4a6','#ffd6915b','#ffde9400'));
  }
  for(let i=0;i<2;i++){
   rec(7.57+i*1.87,.33,.044,6.3,'#dfc8a362');
   for(let j=0;j<29;j++)rec(7.61+i*1.72,j*.2+.71,.09,.04,'#cfb89241')
  }
  for(let j=0;j<3;j++)line([[8.15,4.52+j*.25],[8.52,4.34+j*.25],[8.89,4.52+j*.25]],'#f5d7a494',.068);
 });
 box(-.21,-.22,0,10.75,.39,5.18,'#a8977b','#414b50','#1b2429');
 front(0,.18,5.18,()=>{
  rec(0,0,10.52,5.18,linear(0,0,9.9,4.2,'#c6ac84','#68675f','#313d44','#263237'));
  for(let j=0;j<=10;j++){rec(j,0,.013,5.18,'#0e161d7d');rec(j+.018,0,.013,5.18,'#ffe9bc21')}
  for(let j=0;j<5;j++)rec(0,1.03*j,10.52,.01,'#0e161d62');
  for(let j=0;j<11;j++)for(let k=0;k<5;k++){circ(j+.085,k*1.03+.073,.017,'#06171d7f');circ(j+.91,k*1.03+.967,.017,'#00061672')}
  rec(0,4.4,10.5,.78,linear(0,4.4,0,5.18,'#11192000','#070c0de6'));
  for(let j=0;j<3;j++)poly([[.05,.22+j*1.28],[.05,.99+j*1.28],[4.4,3.61+j*.54],[4.72,3.33+j*.54]],linear(0,0,4.4,1,'#ffdb997f','#ffcd7a00'));
  halo(2.9,1.46,2.48,'#f9c67344','#ffc77500');
 });
 box(0,.15,.01,10.53,.11,.19,c2,c0,c0);
 box(-.02,.15,4.93,10.58,.13,.13,'#bea57a','#41403e','#171f24');
 // Overhead service conduits, vertical trunk and exit wiring.
 for(let j=0;j<3;j++){
  let z=4.51+j*.112;
  box(4.83,.19,z,5.58,.14,.063,'#88918e','#2c373b','#1d272d');
  box(9.95+j*.116,.19,.2,.066,.118,z-.21,'#91968f','#505a59','#141f25')
 }
 for(let j=0;j<4;j++)box(5.18+j*1.46,.22,4.47,.081,.151,.39,c3,c1,c0);
 box(6.51,.18,2.93,.13,.096,1.59,c3,c1,c0);
 box(6.51,.18,.14,.13,.096,1.47,c3,c1,c0);
 for(let j=0;j<2;j++)box(6.27+.55*j,.21,3.5,.064,.12,1.05,c2,c2,c0);
 // Side window glazing with mullions and a sunlit industrial skyline.
 box(-.21,-.22,0,.37,7.73,5.18,'#d4b88a','#50504b','#696963');
 side(.16,.15,5.18,()=>{
   rec(0,0,7.35,5.18,linear(0,0,2,5,'#444847','#857b67','#6e6252'));
   rec(.43,.39,6.23,3.45,linear(0,.42,0,3.73,'#e5c898','#fff2c6','#ffe0a1','#e3a76c'));
   for(let j=0;j<30;j++){
     const w=hash(j+3)*.17+.12,h=hash(j+7)*.92+.12;
     rec(.45+.2*j,3.84-h,w,h,'#bb875635')
   }
   for(let j=0;j<8;j++)rec(.45,1.01+.1*j,6.2,.026,'#62503c30');
   rec(0,4.75,7.33,.43,linear(0,4.75,0,5.18,'#33271b00','#151d20a8'));
 });
 for(let n=0;n<=4;n++)box(.15,.55+n*1.544,1.29,.14,.073,3.62,'#efd9aa','#8f795b','#665645');
 for(let n=0;n<=2;n++)box(.16,.58,1.31+n*1.715,.11,6.22,.084,'#ffedce','#755f47','#695741');
 box(.16,.49,1.22,.27,6.51,.107,'#ffdfa4','#6a5743','#977552');
 box(.14,.17,4.96,.21,7.34,.139,'#debd8a','#665747','#645744');
 for(let n=0;n<17;n++)box(.22,1.07+n*.215,.22,.21,.12,.69,'#c8b58f','#605340','#837663');
 // Steel door, recessed runners and illuminated passage.
 const doorX=8.51;
 box(7.27,.19,0,2.47,.16,4.07,c2,'#14191a',c0);
 front(doorX,.36,3.8,()=>{
  const w=1.03,h=3.8;
  rec(-w,0,2*w,h,'#1a2227');
  c.save();c.beginPath();c.rect(-w,0,2*w,h);c.clip();
  if(open>0){
   rec(-w,0,2*w,h,linear(0,0,0,h,'#758b92','#ffe5b5','#fff6dc','#eec681'));
   for(let j=0;j<8;j++){
    let r=1/(1+j*.39),y=2.07-2.046*r,x=.98*r;
    line([[-x,2.07+r*1.72],[-x,y],[x,y],[x,2.07+r*1.72]],'#756659',.098*r);
    line([[-x+.019,2.07+r*1.72],[-x+.019,y+.045],[x-.019,y+.045],[x-.019,2.07+r*1.72]],'#fff6d6',.035*r);
    rec(-.68*r,y+.055,1.36*r,.060*r,'#ffecc2');
   }
   halo(0,2.02,1.72,'#fffdeb','#fff8ce00');
  }
  for(const s of [-1,1]){
    c.save();c.scale(s,1);c.translate(open*1.065,0);
    rec(0,0,w,h,linear(0,.1,w,h,'#545d5f','#2b3438','#414b4e','#202a30'));
    for(let j=0;j<3;j++){
      const y=.24+j*1.21;
      const ps=[[.11,y+.15],[.24,y],[.89,y],[.89,y+.91],[.81,y+1.02],[.11,y+1.02]];
      poly(ps,linear(.18,y,.91,y+.95,'#182328','#354044'));
      line(ps.concat([ps[0]]),'#8f958e52',.017);
      rec(.21,y+.18,.042,.59,'#707d7d51');
      for(let k=0;k<4;k++)rec(.56,y+.19+k*.072,.22,.032,'#162027');
    }
    rec(.002,0,.022,h,'#090f12');
    rec(.03,.02,.018,h-.05,unlock>.5?'#ffe8b4':'#df4e27');
    rec(.063,.94,.228,.65,'#1c2628');
    rec(.093,.99,.175,.553,'#435055');
    for(let j=0;j<5;j++)rec(.11,1.056+.09*j,.138,.046,'#232d31');
    c.restore();
  }
  c.restore();
 });
 box(7.25,.33,0,.23,.23,4.07,'#a6997f','#4c5557','#172329');
 box(9.54,.33,0,.22,.23,4.07,'#938d78','#556063','#19262d');
 box(7.25,.33,3.8,2.51,.23,.27,'#99998a','#424f54','#1e2b31');
 for(let j=0;j<2;j++){
  const x=7.282+j*2.287;
  box(x,.55,.12,.16,.03,1.09,c2,c0,c0);
  front(x,.59,1.17,()=>{
   for(let i=0;i<6;i++)poly([[0,.17*i],[.16,.17*i+.064],[.16,.17*i+.13],[0,.17*i+.066]],'#dca44c')
  });
 }
 box(7.92,.35,4.1,1.19,.23,.235,c3,c0,c1);
 front(doorX,.59,4.305,()=>{
  rec(-.54,0,1.08,.168,unlock>.47?'#d4fff0':'#e2592c');
  word('E X I T',0,.092,.121,'#132426');
  halo(0,.085,.72,unlock>.47?'#91ffd349':'#ff63142a','#df4f1b00');
 });
 flat(doorX,.43,.023,()=>{
  rec(-1,0,2,.18,'#8b8a78');rec(-1,.057,2,.071,'#283237');
  fade(open,()=>{
    poly([[-open,.08],[open,.08],[1.58,6.7],[-2.64,6.7]],linear(0,0,0,6.7,'#fff8cfed','#ffc36988','#ed863d00'));
    for(let j=0;j<13;j++){
      const x=hash(7*j)-.52;
      poly([[x,0],[x+.093,0],[x*2.43-.4,5.34]],linear(0,0,0,5.34,'#fff5c666','#ffdb9300'));
    }
  });
 });
 // Industrial entry terminal and tactile keypad.
 box(5.795,.17,1.51,1.594,.22,1.47,c2,'#141d21','#10171a');
 box(5.829,.38,1.55,1.498,.11,1.39,'#8c9288','#364349','#161f25');
 front(6.58,.50,2.94,()=>{
   c.translate(-.75,0);
   plate(1.495,1.39,linear(0,0,1.4,1.37,'#556264','#243137','#3d4a4e'),'#7a817b');
   for(const i of [.055,1.44])for(const j of [.06,1.33]){
    circ(i,j,.026,'#142028');circ(i,j,.016,c3);rec(i-.014,j-.003,.027,.006,'#152128');
   }
   rec(.115,.075,1.26,.599,'#101b20');rec(.139,.104,1.218,.54,'#060e11');
   word(unlock>.5?'ACCESS   GRANTED':'ACCESS    /    03',.212,.184,.059,unlock>.5?'#c3ffed':'#b3beb4','left','monospace');
   for(let j=0;j<3;j++){
    const x=.404+j*.344,hit=E(28.62+j*1.33,28.78+j*1.33);
    const color=unlock>.5?'#bbf9db':'#ff7938';
    if(hit>0)fade(hit,()=>{
     halo(x,.413,.249,unlock>.5?'#7fdeb12a':'#ff501331','#d3552100');
     word('618'[j],x,.41,.338,color,'center','monospace')
    });
    rec(x-.098,.579,.196,.011,(hit||(sin(t*8)>.15&&j===0))?color:'#34464b')
   }
   for(let i=0;i<12;i++){
    const x=.135+(i%4)*.233,y=.741+floor(i/4)*.186;
    const n='123456789·0×'[i],k='618'.indexOf(n);
    const push=k<0?0:E(28.47+k*1.33,28.63+k*1.33)*(1-E(28.83+k*1.33,29.05+k*1.33));
    rec(x-.003,y-.004,.212,.168,'#11191c');
    rec(x,y+push*.015,.205,.143,push>.3?'#f65f25':linear(x,y,x,y+.14,'#657276','#414f55'));
    rec(x,y+push*.015,.205,.006,'#ecf5de42');word(n,x+.105,y+.081+push*.013,.085,'#f4ecdb','center','monospace');
   }
   rec(1.092,.73,.255,.543,'#111d21');
   rec(1.113,.747,.214,.495,unlock>.5?'#b1ecd2':'#cb4824');
   const dy=-unlock*.039;
   c.beginPath();c.arc(1.22,.984+dy,.045,PI,0);c.strokeStyle='#1e252a';c.lineWidth=.018;c.stroke();
   rec(1.21,.973+dy,.02,.05,'#1e252a');rec(1.165,.965+dy,.019,.064,'#1e252a');rec(1.15,1.01,.143,.106,'#1d2b2d');
   circ(1.221,1.05,.015,unlock>.5?'#c0f2e4':'#e67043');
   rec(.138,1.313,.94,.012,'#151e21');
   for(let j=0;j<10;j++)rec(1.096+j*.025,1.298,.011,.061,'#142027');
 });
 // Gallery print. The crane's angular counterweight resolves as the number one.
 front(1.99,.2,4.659,()=>rec(-.026,.061,2.61,2.32,'#100d0b77'));
 box(1.984,.24,2.264,2.502,.144,2.366,'#675440','#1d282e','#141a1e');
 front(2.045,.39,4.57,()=>{
   plate(2.374,2.25,linear(0,0,2.4,2.3,'#f3dfb6','#cbb490','#e4ceae'),'#ad9671');
   rec(.107,.113,2.162,1.908,'#cfb690');
   for(let j=0;j<19;j++)rec(.115,.124+j*.098,2.14,.004,'#413e342b');
   circ(1.51,.90,.72,'#d84520');
   c.save(); c.beginPath();c.rect(.111,.116,2.154,1.899);c.clip();
   for(let j=0;j<14;j++)line([[-.25,1.09+j*.048],[1.32,1.83+j*.048],[2.71,1.22+j*.048]],'#333c38',.019);
   for(let j=0;j<5;j++)ring(.31,1.63,.32+j*.082,'#f5dec0',.0095);
   rec(.347,.117,.105,1.88,'#333c3699');
   line([[.507,1.84],[1.77,.359],[2.104,1.128]],'#f9e9cf',.011);
   const one=[[.657,.742],[1.076,.375],[1.367,.375],[1.367,1.623],[1.63,1.623],[1.63,1.876],[.768,1.876],[.768,1.623],[1.027,1.623],[1.027,.821],[.822,.978]];
   poly(one,'#182628');
   const reveal=E(16.79,18.38);
   if(shot===2)fade(reveal,()=>{
    rec(0,0,2.45,2.45,'#1e262664');
    halo(1.19,1.13,1.13,'#ffbe5b77','#ffb33500');
    poly(one,'#fff0cb');line(one.concat([one[0]]),'#ffad6d',.014);
   });
   c.restore();
   word('FORM    IN    MOTION',.12,2.124,.056,'#323c39','left','monospace');
   rec(1.998,2.076,.27,.083,'#bd4121');
   for(let j=0;j<109;j++)rec(.1+hash(j)*2.16,.11+hash(j+500)*1.91,.008+hash(j+22)*.03,.003,'#fffbe84d')
 });
 // A walnut drafting bench. A real sliding tray conceals the last brass glyph.
 shadow(3.6,2.6,.015,3.54,1.9,.85);
 shadow(5.06,2.92,.016,1.69,1.23,.83);
 for(const j of [1.45,4.07])for(const k of [1.44,3.02]){
   shadow(j+.052,k+.051,.02,.48,.29,.92);
   box(j-.02,k-.02,0,.14,.14,.066,c2,c0,c0);
   box(j,k,.04,.10,.10,1.234,c2,c1,c0)
 }
 box(1.44,1.45,.22,2.73,.098,.14,c2,c1,c0);
 box(1.39,3.05,1.177,4.39,.078,.11,'#c9975c','#442e22','#281f1c');
 box(4.292,1.377,.013,1.466,1.812,1.29,c3,'#0e171b','#232e33');
 for(let i=0;i<3;i++){
   const z=.074+i*.383;
   const ext=i===2?1.388*slide:0;
   if(i===2&&ext>.001){
    box(4.359,1.56+ext,z+.01,1.33,1.537,.095,'#172126','#171e24','#14191a');
    box(4.358,1.57+ext,z+.089,.058,1.62,.247,c3,c2,c0);
    box(5.64,1.57+ext,z+.089,.058,1.62,.247,c3,c1,c0);
    box(5.68,1.57+ext,z+.107,.04,1.62,.061,'#ccc5ab','#858276','#949285');
    flat(5.014,2.392+ext,z+.119,()=>{
     rec(-.607,-.80,1.21,1.54,'#0b1013');
     for(let k=0;k<25;k++)rec(-.59+k*.048,-.78,.011,1.51,'#c6d5d912');
     rec(-.52,-.51,1.047,1.027,'#1b282a');
     ring(0,0,.472,'#a3aeae57',.009);ring(0,0,.452,'#81999663',.006);
     for(let l=0;l<40;l++){
      const a=l*T/40;
      line([[cos(a)*.466,sin(a)*.466],[cos(a)*.50,sin(a)*.50]],'#bdc7ba73',.007)
     }
     for(let j=0;j<2;j++){
      let v=j?.168:-.17,r=j?.222:.189;
      ring(.018,v+.028,r,'#0e1517',.119);
      ring(0,v,r,linear(-.22,-.38,.23,.36,'#f2ce84','#b27c40','#ffd48a','#a37338'),.099);
     }
     fade(E(23.85,24.6),()=>{
       halo(0,0,.82,'#ff830d68','#ff6e0e00');
       ring(0,-.17,.189,'#ffedac',.088);ring(0,.168,.222,'#ffedac',.088)
     });
     for(let i=0;i<4;i++){const x=-.401+i*.27;circ(x,.621,.071,'#877d68');circ(x,.621,.049,'#2d393a');circ(x,.621,.027,'#0b1112')}
    });
   }
   const y=3.17+ext;
   box(4.326,y,z,1.402,.079,.355,'#94a19b',i===2?'#727d78':'#465457','#263035');
   front(4.386,y+.084,z+.303,()=>{
    rec(.005,.039,.295,.137,'#1d2a2d');rec(.029,.065,.243,.082,'#dbccb0');
    for(let j=0;j<10;j++)rec(.05+j*.02,.083,j%3?.006:.011,.043,'#32332f');
    rec(1.208,.061,.048,.103,i===2?o:'#9e9983');
   });
   box(4.853,y+.084,z+.148,.344,.122,.082,'#a0aaa2','#18282c','#29383a');
   if(i===2)box(4.347,y+.079,z+.318,1.36,.011,.019,'#ffa472','#ff622b','#c0592b');
 }
 box(1.267,1.211,1.294,4.586,2.046,.171,'#9f7450','#715036','#453327');
 flat(1.267,1.211,1.467,()=>{
   rec(0,0,4.586,2.046,linear(0,0,4.58,1,'#dfb674','#a87950','#8a6449'));
   for(let j=0;j<150;j++)rec(hash(j)*3.14,hash(j+143)*2.037,.18+hash(j+337)*1.24,.002+hash(j+282)*.006,j%3?'#4020102f':'#ffeac444');
   rec(0,2.02,4.583,.022,'#e6bc87');
 });
 // Drafting lamp, knurled hinge and anodized olive reflector.
 shadow(1.618,1.773,1.48,.41,.29,.68);
 flat(1.625,1.752,1.489,()=>{circ(0,0,.229,'#1a2426');circ(0,-.013,.19,'#3d4c4b');ring(0,0,.216,'#d7b47c',.015)});
 fade(E(3.5,4.75),()=>{
  const joint=[[1.63,1.76,1.48],[1.31,1.65,2.43],[2.021,1.81,2.85]];
  for(let i=0;i<2;i++)for(let s of [0,.069])beam(joint[i].map((v,k)=>k===2?v+s:v),joint[i+1].map((v,k)=>k===2?v+s:v),.034,'#17242a');
  for(let v of joint){let s=P(...v);circ(...s,.074*K,'#182527');circ(...s,.039*K,'#b49d74')}
  const [x,y]=P(2.075,1.83,2.759);
  c.save();c.translate(x,y);c.scale(K,K);c.rotate(-.52);
  poly([[-.106,-.17],[.106,-.17],[.266,.163],[-.266,.163]],linear(-.25,0,.25,0,'#4b5951','#254342','#122528','#223232'));
  rec(-.27,.15,.54,.038,'#141f21');rec(-.235,.181,.47,.027,'#fff4ba');
  halo(0,.237,.51,'#ffca644a','#ffcd5800');c.restore();
 });
 // Loose sheets, dimension lines and a sketched curve hiding the six.
 flat(3.019,2.24,1.48,()=>{
   c.rotate(-.127);rec(-.861,-.694,1.814,1.472,'#3e281e75');
   rec(-.893,-.707,1.814,1.461,'#d9c39c');
   rec(-.69,-.63,1.649,1.362,'#67492b5c');c.rotate(.182);
   rec(-.887,-.699,1.764,1.403,linear(-.9,-.65,.87,.55,'#374d54','#18353e','#172e35'));
   for(let i=0;i<33;i++)rec(-.8+i*.05,-.62,.00195,1.246,'#a2c9c938');
   for(let i=0;i<26;i++)rec(-.801,-.625+i*.05,1.605,.00195,'#a2c9c938');
   c.strokeStyle='#e6edd994';c.lineWidth=.006;c.strokeRect(-.815,-.636,1.631,1.274);
   for(let j=0;j<6;j++){
    const a=T*j/6;
    ring(.442*cos(a),.442*sin(a),.046,'#fbeddca3',.0052);
    line([[.30*cos(a),.30*sin(a)],[.55*cos(a),.55*sin(a)]],'#fbeddc8a',.004);
   }
   for(let r of [.317,.422,.462,.512])ring(0,0,r,'#dfebd3a9',.005);
   line([[-.751,.002],[.751,.002]],'#fff9e48c',.005);line([[0,-.614],[0,.614]],'#fff9e48c',.005);
   for(let k=0;k<3;k++){rec(-.766,-.586+k*.042,.238-.036*k,.015,'#99b2a6');rec(.511,.46+k*.047,.218+.018*k,.012,'#c0c7af')}
   word('Ø 90',-.685,.427,.053,'#e4dab5','center','monospace');
   line([[-.524,-.468],[-.694,-.468],[-.694,.345],[-.52,.345]],'#ddd8bf',.006);
   function six(color,width){
    c.beginPath();c.moveTo(.172,-.227);c.bezierCurveTo(.116,-.45,-.293,-.41,-.213,.151);
    c.bezierCurveTo(-.161,.47,.265,.399,.208,.097);
    c.bezierCurveTo(.17,-.094,-.154,-.138,-.213,.11);
    c.strokeStyle=color;c.lineWidth=width;c.stroke()
   }
   six('#eaaf76',.041);
   if(shot===1)fade(E(10.68,12.1),()=>{
    halo(0,0,.71,'#ff72223d','#ff752200');six('#ff6e31',.098);six('#ffedb7',.059);
    ring(0,0,.531,'#ffb65c',.008);
    c.rotate(.37*t);
    for(let j=0;j<4;j++){c.rotate(PI*.5);line([[-.075,.554],[.075,.554]],'#ffe7b0',.013)}
   });
 });
 flat(4.285,2.324,1.482,()=>{
   c.rotate(.291);rec(-.068,-.721,.19,1.495,'#30271c7b');rec(-.094,-.745,.185,1.489,'#c7c6ab');
   for(let j=0;j<29;j++)rec(-.093,-.702+.05*j,j%5?.057:.105,.006,'#4e5e58');
   c.rotate(-.62);rec(.21,-.451,.05,1.101,'#ff5f22');rec(.218,-.451,.01,1.101,'#ffd894');
   poly([[.21,.644],[.26,.644],[.234,.765]],'#f6d496');poly([[.224,.719],[.245,.719],[.234,.765]],'#2f2520')
 });
 for(let n=0;n<3;n++){
  let x=4.334+n*.047,y=1.464+n*.019,z=1.48+n*.085;
  box(x,y,z,1.027,.66,.069,'#d5cba5','#ebdab3','#bfad88');
  box(x-.01,y-.012,z+.064,1.055,.693,.025,n===2?'#bf4c2e':'#243b42',n===2?'#a7381a':c1,c0);
 }
 flat(4.58,1.697,1.74,()=>{rec(0,0,.54,.067,iv);rec(0,.126,.346,.027,iv)});
 shadow(5.251,2.67,1.478,.43,.255,.76);
 fade(E(4,5.46),()=>{
   const low=P(5.226,2.675,1.493),up=P(5.226,2.675,1.816),w=.149*K;
   line([[low[0]+w*.79,low[1]-w*.22],[low[0]+w*1.55,low[1]-w*.38],[up[0]+w*1.53,up[1]+w*.23],[up[0]+w*.86,up[1]+w*.12]],iv,K*.033);
   rec(low[0]-w,up[1],w*2,low[1]-up[1],linear(low[0]-w,0,low[0]+w,0,'#f0dcb2','#b79d76','#836e52'));
   flat(5.226,2.675,1.817,()=>{circ(0,0,.15,'#fff1cd');circ(0,0,.127,'#432d1b')});
 });
 // Workshop stool with steel legs and a tangerine plywood seat.
 if(shot===0||shot===6){
  const x=3.22,y=4.637;
  shadow(x,y,.024,1.12,.73,.85);
  fade(E(4.25,5.19),()=>{
   for(const a of [0,PI/2,PI,3*PI/2]){
    const u=x+.44*cos(a),v=y+.44*sin(a);
    beam([u,v,.049],[x+.25*cos(a),y+.25*sin(a),.83],.057,c0);
    beam([u-.016,v,.049],[x+.25*cos(a)-.016,y+.25*sin(a),.83],.012,'#d6c498');
    circ(...P(u,v,.045),.046*K,'#141921');
   }
   flat(x,y,.24,()=>ring(0,0,.38,'#1b2324',.045));
   for(let j=0;j<5;j++)flat(x,y,.815+j*.023,()=>circ(0,0,.477,j===4?'#dd602c':'#7d361e'));
   flat(x,y,.91,()=>{ring(0,0,.424,'#ffaf5c',.016);circ(0,0,.066,'#75321c')});
  });
  // Greenery. Each blade has separate light and shade planes.
  function plant(x,y,h,id){
   shadow(x,y,.02,1.3*h,.78*h,.8);
   const [u,v]=P(x,y,.863*h),[l,m]=P(x,y,.026);
   const w=.39*h*K;
   fade(E(4.43,5.67),()=>{
    poly([[u-w,v],[u+w,v],[l+w*.77,m],[l-w*.77,m]],linear(u-w,v,u+w,v,'#f6d29e','#988364','#645443'));
    flat(x,y,.863*h,()=>{circ(0,0,.39*h,'#d5b98b');circ(0,0,.337*h,'#463428')});
    for(let j=0;j<32;j++){
     let ang=hash(j+122+id)*T,xx=.922*h*cos(ang)*(.48+.75*hash(j+21)),yy=.867*h*sin(ang)*(.68+.52*hash(j+15));
     const tip=(1.407+1.351*hash(j+11+id)-abs(xx)*.26)*h;
     const base=[x,y,.88*h],mid=[x+xx*.37,y+yy*.37,tip-.42*h],end=[x+xx,y+yy,tip-.22*h];
     const jewel=[x+xx*.69,y+yy*.69,tip+.087*h];
     const left=[jewel[0]-.217*h*sin(ang),jewel[1]+.217*h*cos(ang),jewel[2]-.158*h];
     const right=[jewel[0]+.192*h*sin(ang),jewel[1]-.192*h*cos(ang),jewel[2]-.14*h];
     beam(base,mid,.014,'#485436');
     face([mid,left,end,jewel],['#50684b','#8f9d5a','#b0ac60','#67845f'][j%4],null);
     face([mid,right,end,jewel],['#283e31','#426657','#586f48','#293e34'][j%4],null);
     beam(mid,jewel,.008,'#b1ae6585')
    }
   });
  }
  plant(1.04,5.793,1.125,7);plant(1.91,6.25,.586,52);
  // Tubes of drawing paper in a black steel floor basket.
  shadow(5.917,5.77,.02,.73,.56,.79);
  box(5.512,5.41,.056,.73,.751,.85,c0,'#393e40','#252f34');
  for(let j=0;j<5;j++){
    const x=5.578+(j%3)*.214,y=5.524+.313*floor(j/3),z=1.45+.54*hash(14+j);
    const [u,v]=P(x,y,z),[uu,vv]=P(x,y,.917);
    fade(E(4.8,5.71),()=>{
      rec(u-.095*K,v,K*.19,vv-v,linear(u-K*.095,0,u+.095*K,0,'#ead9ae','#baa577','#7c705e'));
      flat(x,y,z,()=>{circ(0,0,.096,iv);circ(0,0,.066,'#846d52')});
    });
  }
  // Sun shafts and foreground dust left in camera space.
  fade(E(4.65,6.83),()=>{
    c.globalCompositeOperation='lighter';
    for(let j=0;j<6;j++){
     const a=P(.31,.83+1.07*j,4.694),b=P(.31,1.64+1.07*j,4.694),d=P(7.63,.57+1.07*j,0),e=P(7.71,-.47+1.07*j,0);
     poly([a,b,d,e],linear(...a,...d,'#ffd39b24','#ed974010','#fba85000'));
    }
    halo(...P(.16,3.874,3.23),K*3.04,'#ffd98a46','#ffa03500');
  });
 }
 if(shot===5||shot===6)fade(open,()=>{
   c.globalCompositeOperation='lighter';
   const [u,v]=P(doorX,.43,1.855);
   halo(u,v,K*2.91,'#ffd67368','#ff781000');
   halo(u,v,K*1.56,'#fff9ce99','#ffbe4800');
   c.translate(u,v);c.scale(1,.021);halo(0,0,K*3.37,'#ffd66869','#ff8d3400')
 });
 // Optical fall-off, dust, scan sweep and a tiny diegetic triplet.
 const vg=c.createRadialGradient(966,521,288,965,522,1117);
 vg.addColorStop(0,'#070e1600');vg.addColorStop(.71,'#060a0f30');vg.addColorStop(1,'#020710ab');
 rec(0,0,1920,1080,vg);
 fade(E(2,5.2),()=>{
  for(let j=0;j<194;j++){
   const v=hash(j+271),x=(hash(j+19)*2000+7.71*t+7*sin(t*.833+j))%2000,y=(v*1100+1100-6.4*t+12*sin(j*.53+t*.378))%1100;
   circ(x,y,hash(j+2301)*1.62+.48,j%3?'#fff6d026':'#fff3ce4a');
  }
 });
 if(shot===0){
  fade(E(2.52,2.95)*(1-E(6.08,6.55)),()=>{
   const x=145+1640*sat((t-2.48)/4.15);
   rec(x-164,80,165,865,linear(x-164,0,x+1,0,'#ffc77800','#ffc57019'));
   rec(x,135,1.36,786,linear(0,135,0,921,'#ffeab500','#ffeeb7a3','#ffdd8100'));
   for(let j=0;j<8;j++)rec(x-4,187+87*j,9,1.5,'#ffdb9b77')
  })
 }
 if(shot>=1&&shot<=3){
   const anchor=shot===1?[3.02,2.24,1.49]:shot===2?[3.23,.39,3.44]:[5.01,2.39+1.388*slide,.965];
   const [x,y]=P(...anchor), timing=[11.4,17.6,24.21][shot-1];
   const focus=E(timing-.61,timing+.39), vanish=1-E(timing+.95,timing+1.74);
   fade(focus*vanish*.78,()=>{
    const r=(shot===2?.99:.61)*K*(1.2-.21*focus);
    for(const sx of [-1,1])for(const sy of [-1,1])line([[x+sx*(r-24),y+sy*r],[x+sx*r,y+sy*r],[x+sx*r,y+sy*(r-24)]],'#fff5d4',2.4);
   });
   const show=E(timing+.12,timing+.53);
   fade(show*(1-E([14.58,20.58,26.58][shot-1],[15,21,27][shot-1])),()=>{
     c.translate(1452+28*(1-show),418);
     rec(-32,-49,265,209,'#0a1217e8');rec(-32,-49,4,209,'#ff7138');
     word(['桌面','墙画','抽屉'][shot-1],0,-6,28,'#f7e9d4','left','"Noto Sans CJK SC"');
     for(let j=0;j<3;j++){
       const xx=23+69*j;
       rec(xx-21,121,43,3,j<shot?'#fa743b':'#506062');
       if(j<shot)word('618'[j],xx,69,73,j===shot-1?'#ff7b3a':'#e8eeee','center','monospace');
       else circ(xx,74,4.6,'#91a1a3');
     }
   })
 }
 c.restore();
}
