'use strict';
// Run with Playwright Chromium installed. Captures the actual offline tool, including its file downloads.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const captured = path.join(__dirname, 'capture');
const exported = path.join(__dirname, 'output');
const W=1920,H=1080,FPS=12;
async function verify(){
  const dxf=await fs.readFile(path.join(exported,'flange.dxf'),'utf8');
  const csv=await fs.readFile(path.join(exported,'centers.csv'),'utf8');
  assert.match(dxf,/AC1009/);
  assert.match(dxf,/0\r\nEOF\r\n$/);
  const circles=dxf.split('0\r\nCIRCLE\r\n').slice(1).map(section=>{
    const a=section.split('\r\n');
    const obj={};
    for(let i=0;i<10;i+=2)obj[a[i]]=a[i+1];
    return obj;
  });
  assert.equal(circles.length,10);
  assert.deepEqual(circles.slice(0,2).map(r=>[r[8],+r[40]]),[['PROFILE',60],['PROFILE',25]]);
  const rows=csv.trim().split(/\r?\n/);
  assert.equal(rows.shift(),'hole,angle_deg,x_mm,y_mm,diameter_mm,thickness_mm');
  assert.equal(rows.length,8);
  rows.forEach((row,i)=>{
    const [id,a,x,y,d,t]=row.split(',').map(Number);
    assert.deepEqual([id,a,d,t],[i+1,i*45,8,14]);
    const circle=circles[i+2];
    assert.equal(circle[8],'HOLES');
    assert.equal(+circle[40],4);
    const r=i*Math.PI/4;
    const px=45*Math.cos(r),py=45*Math.sin(r);
    assert(Math.abs(x-px)<1e-6 && Math.abs(y-py)<1e-6);
    assert(Math.abs(+circle[10]-px)<1e-8 && Math.abs(+circle[20]-py)<1e-8);
  });
}
async function record(){
  await fs.mkdir(captured,{recursive:true});await fs.mkdir(exported,{recursive:true});
  const browser=await chromium.launch({headless:true});
  try {
    const page=await browser.newPage({viewport:{width:W,height:H},deviceScaleFactor:1,acceptDownloads:true,locale:'zh-CN'});
    const problems=[];
    page.on('pageerror',e=>problems.push(e.message));
    await page.goto(pathToFileURL(path.join(__dirname,'PartStudio.html')).href);
    await page.evaluate(()=>document.fonts.ready.then(()=>true));
    assert.deepEqual(problems,[]);
    await page.addStyleTag({content:'*{caret-color:transparent!important;cursor:none!important}html,body{overflow:hidden!important}'});
    // Headless Chromium omits the OS cursor from captures. This overlay follows real mouse input.
    await page.evaluate(()=>{
      const p=document.createElement('div');
      p.id='recordPointer';
      p.style.cssText='position:fixed;pointer-events:none;z-index:999;top:0;left:0;width:37px;height:45px;visibility:hidden;';
      p.innerHTML='<span style="position:absolute;display:block;box-sizing:border-box;width:46px;height:46px;border:3px solid #fd4715;left:-23px;top:-23px;border-radius:50%;opacity:0"></span><svg width="35" height="42" style="filter:drop-shadow(1px 3px 2px #1b283946);position:absolute;left:-4px;top:-4px" viewBox="0 0 35 42"><path d="M4 4L29 23L17 24L23 36L17 39L11 26L4 34Z" stroke="white" stroke-width="2.4" stroke-linejoin="round" fill="#14181b"/></svg>';
      document.body.append(p);
    });
    const point=async id=>{
      const p=await page.locator('#'+id).boundingBox();
      assert(p && p.y>99 && p.y+p.height<=930 && p.x>=0 && p.x+p.width<=W,'Review layout of '+id);
      return [p.x+p.width/2,p.y+p.height/2];
    };
    const n=await point('N'),pcd=await point('P'),dxf=await point('dxf'),csv=await point('csv');
    const status=()=>page.locator('#state').innerText();
    const read=id=>page.locator('#'+id).innerText();
    const state=async (expected,outer,block)=>{
      assert.equal(await status(),expected);
      assert.equal(await read('outer'),String(outer));
      for(const id of ['dxf','csv'])assert.equal(await page.locator('#'+id).isDisabled(),block);
      console.log(await read('spec'),await read('step'),expected,'outer',outer,'gap',await read('gap'));
    };
    const valid='孔位几何检查通过';
    await state(valid,11,false);
    assert.equal(await read('spec'),'6 × Ø8');
    // Frame numbers are intentional. The scene is 24 seconds, independent of wall-clock render time.
    const initial=[1340,703],hole=[1306,536],rim=[1324,540];
    const routes=[
      [26,53,initial,n,60],[65,83,n,hole,-95],[84,100,hole,pcd,67],
      [113,132,pcd,rim,-74],[140,160,rim,pcd,86],[174,207,pcd,dxf,-55],
      [231,246,dxf,csv,-30],[265,283,csv,[565,952],-32]
    ];
    let xy=initial,pixels,press=false,clicked=-100,download=null;
    const downs=new Set([54,101,161,216,250]);
    const ups=new Set([55,102,162,218,252]);
    const entries=new Map([[60,['N','8']],[108,['P','116']],[168,['P','90']]]);
    const downloading={216:'flange.dxf',250:'centers.csv'};
    for(let f=0;f<24*FPS;f++){
      const route=routes.find(([a,b])=>f>=a&&f<=b);
      if(route){
        const [start,end,src,dst,bend]=route;
        const u=(f-start)/(end-start),p=u*u*(3-2*u);
        xy=[src[0]+(dst[0]-src[0])*p,src[1]+(dst[1]-src[1])*p+bend*Math.sin(Math.PI*p)];
        await page.mouse.move(...xy);
      }
      if(downs.has(f)){
        if(downloading[f])download=page.waitForEvent('download',{timeout:30000});
        await page.mouse.down();
        press=true;clicked=f;
      }
      if(ups.has(f)){
        await page.mouse.up();press=false;
        if(f<200){
          await page.keyboard.press('Control+a');
        }else{
          const file=await download;
          assert.equal(file.suggestedFilename(),downloading[clicked]);
          await file.saveAs(path.join(exported,downloading[clicked]));
          assert.equal(await file.failure(),null);
          download=null;
        }
      }
      if(entries.has(f)){
        const [id,value]=entries.get(f);
        assert.equal(await page.evaluate(()=>document.activeElement.id),id);
        await page.keyboard.insertText(value);
        assert.equal(await page.locator('#'+id).inputValue(),value);
        if(f===108)await state('孔位超出外缘 2 mm',-2,true);
        else{
          await state(valid,11,false);
          assert.equal(await read('gap'),'26.44');
          assert.equal(await read('spec'),'8 × Ø8');
        }
      }
      const age=f-clicked;
      if(!pixels||route||downs.has(f)||ups.has(f)||entries.has(f)||age<8){
        await page.evaluate(({xy,f,age,press})=>{
          const p=document.getElementById('recordPointer');
          p.style.transform='translate('+xy[0]+'px,'+xy[1]+'px)';
          p.style.visibility=f>=26?'visible':'hidden';
          p.lastElementChild.style.transform=press?'scale(.86)':'none';
          p.firstElementChild.style.opacity=String(Math.max(0,1-age/6));
          p.firstElementChild.style.transform='scale('+(.50+Math.min(7,age)*.19)+')';
        },{xy,f,age,press});
        pixels=await page.screenshot({type:'jpeg',quality:92,animations:'disabled'});
      }
      await fs.writeFile(path.join(captured,String(f).padStart(4,'0')+'.jpg'),pixels);
    }
    assert.deepEqual(problems,[]);
    await verify();
    console.log('PART STUDIO | 288 JPEG frames | 1920x1080 12 fps | R12 circles 10 | 8 matching CSV rows');
  } finally {await browser.close()}
}
record().catch(err=>{console.error(err);process.exitCode=1});
