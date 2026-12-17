const {chromium}=require("playwright"),assert=require("node:assert/strict"),path=require("node:path"),fs=require("node:fs"),url=require("node:url");
(async()=>{
 const shell=process.env.USE_SPARTICUZ?require('@sparticuz/chromium'):null
 const browser=await chromium.launch(shell?{executablePath:await shell.executablePath(),args:shell.args}:{})
 const out=fs.mkdtempSync(require('os').tmpdir()+'/cc3-')
 console.log(out)
 try{
 const p=await browser.newPage({viewport:{width:1200,height:800}}),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(url.pathToFileURL(path.resolve(__dirname,'../finder.html')).href)
 await p.waitForSelector('#vfocus',{timeout:4000})
 const snap=async name=>{await p.screenshot({path:path.join(out,name+'.jpg'),quality:88})}
 const set=async(k,v)=>p.locator('[aria-label="'+k+'"]').fill(String(v))
 await snap('fm2')
 await p.click('#release');assert.match(await p.innerText('#toast'),/Advance/)
 for(let i=0;i<5;i++){
  await p.selectOption('#body',String(i));await p.click('#optical')
  if(i!==3)await p.selectOption('#lens','1')
  await set('Focus',333);await snap('body'+i);await p.click('#live')
  await p.click('#wind');await p.click('#release')
  assert.equal(await p.innerText('#review'),'Review '+(i+1))
  await p.click('#review')
  const img=p.locator('#display img')
  await img.evaluate(el=>el.decode())
  assert.equal(await img.evaluate(el=>el.naturalWidth),i>=3?1024:1536)
  if(i===3)await snap('rollei')
  await p.click('#close')
 }
 await p.selectOption('#body','0');await p.selectOption('#lens','0')
 await set('Focus',625);await p.click('#assist');await p.click('#release');await p.click('#review')
 const original=await p.getAttribute('#save','href');await p.click('#close')
 await set('Aperture',6);await p.click('#release');await p.click('#review')
 assert((await p.getAttribute('#save','href'))!==original)
 await p.click('#prev');assert.equal(await p.getAttribute('#save','href'),original)
 await p.click('#close');await p.setViewportSize({width:390,height:844});await p.click('#language');await snap('phone')
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 assert.deepEqual(errors,[]);console.log('All five finders, manual lock, auto wind, image aspect, review, mobile layout passed.')
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,360));process.exit(1)})
