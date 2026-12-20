const {chromium}=require('playwright'), assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({headless:true})
 try{
 for(const width of [1140,390]){
  const page=await browser.newPage({viewport:{width,height:890},reducedMotion:"reduce"})
  const errors=[];page.on('pageerror',e=>errors.push(e.message))
  await page.goto(pathToFileURL(path.resolve('StudioPuzzle.html')).href)
  const shot=async()=>{const b=await page.locator('#ysdoor').screenshot({type:'jpeg',quality:75});console.log('PUZZLE='+b.toString('base64'))}
  const click=sel=>page.locator(sel).click()
  await shot()
  for(let i of [1,0,2]){
   await click('.notes button[data-pos="'+i+'"]')
   await page.getByText(/上的数字已记下/).waitFor({timeout:4000})
  }
  assert.equal(await page.locator('.notes strong').allTextContents().then(s=>s.join('')),'618')
  await click('#ysgo')
  for(const n of '123')await page.locator('.pad button').getByText(n,{exact:true}).click()
  await click('#ysgo')
  await page.getByText(/门还锁着/).waitFor({timeout:4000})
  for(const n of '618')await page.locator('.pad button').getByText(n,{exact:true}).click()
  if(width===390)await shot()
  await click('#ysgo')
  await page.getByText(/下一个房间/).waitFor({timeout:4000})
  await click('#ysgo')
  assert.equal(await page.locator('.notes strong').allTextContents().then(s=>s.join('')),'···')
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  assert.deepEqual(errors,[])
  console.log('PASSED clues, wrong code, unlock, reset, width',width)
  await page.close()
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})