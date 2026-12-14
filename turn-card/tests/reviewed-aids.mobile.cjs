const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const data=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const selected=process.env.TURN_CARD_TEST_IDS?.split(',').filter(Boolean);
const tests=selected?data.games.filter(g=>selected.includes(g.id)):data.games;
if(selected)assert.equal(tests.length,new Set(selected).size,'Unknown guide in targeted mobile test');
const assets=path.resolve(__dirname,'../../TurnCardAndroid/assets');
const types={js:'application/javascript',json:'application/json',css:'text/css',html:'text/html',png:'image/png',woff:'font/woff',webp:'image/webp'};
const photos=new Map();
function sameOriginPhoto(obj,field){
 if(!obj[field])return;
 const id='guide-photo-'+photos.size+'.webp';
 photos.set(id,Buffer.from(obj[field].split(',')[1],'base64'));obj[field]='/'+id;
}
for(const g of data.games){sameOriginPhoto(g,'art');for(const v of Object.values(g.visuals||{}))for(const img of v.images)sameOriginPhoto(img,'src');}
const server=http.createServer((req,res)=>{
 const p=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
 if(!/^[a-z0-9.-]+$/i.test(p)){res.writeHead(404).end();return;}
 const ext=p.split('.').at(-1);res.setHeader('Content-Type',types[ext]||'application/octet-stream');
 if(p==='guides.json'){res.end(JSON.stringify(data));return;}
 if(photos.has(p)){res.end(photos.get(p));return;}
 if(!fs.existsSync(path.join(assets,p))){res.writeHead(404).end();return;}
 res.end(fs.readFileSync(path.join(assets,p)));
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:360,height:800}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));const origin='http://127.0.0.1:'+server.address().port+'/';
  await page.goto(origin);
  assert.equal(await page.locator('.collection-row').count(),data.collection.length);
  for(const g of tests){
   const row=data.collection.find(x=>x.guide===g.id);assert(row,g.id+' missing collection link');
   await page.goto(origin+'#'+g.id+'/choose');
   await page.waitForFunction(name=>document.querySelector('main h1')?.textContent===name,g.name);
   for(const n of [g.counts[0],...Object.keys(g.byCount||{}).map(Number).filter(n=>n!==g.counts[0])]) for(const tab of ['teach','setup','turn','finish','rulings']){
    await page.goto(origin+'#'+g.id+'/'+tab+'/'+n);
    await page.locator('.panel.'+tab).waitFor();
    assert((await page.locator('.panel.'+tab).textContent()).length>60,g.id+' '+tab);
    const broken=await page.locator('.panel img').evaluateAll(async xs=>(await Promise.all(xs.map(x=>x.decode().then(()=>false,()=>true)))).filter(Boolean).length);
    assert.equal(broken,0,g.id+' '+tab+' broken artwork');
    if(tab==='rulings'&&g.officialCorrections?.length){
     const details=page.locator('.panel .official-corrections');
     await details.locator('summary').click();
     assert.deepEqual(await details.locator('li strong').allTextContents(),g.officialCorrections.map(r=>r.status==='applied'?'Already in this guide':'Separate official note'));
     assert.deepEqual(await details.locator('li p').allTextContents(),g.officialCorrections.map(r=>r.text));
     assert.equal(await details.locator('li a.source-link').count(),g.officialCorrections.length);
    }
    if(tab==='turn'&&g.workedExample){
     const exp=page.locator('.panel .worked-example');
     assert.equal(await exp.count(),1,g.id+' extra or missing example');
     const toggle=exp.locator('summary');
     assert.equal(await toggle.textContent(),'See an example');
     await toggle.click();
     assert.equal(await exp.locator('h3').textContent(),g.workedExample.title);
     assert.deepEqual(await exp.locator('li').allTextContents(),g.workedExample.steps);
     assert(await exp.locator('a.source-link').getAttribute('href'),g.id+' example lacks rulebook link');
    }
   }
  }
  assert.deepEqual(errors,[]);console.log('Mobile view verified: '+tests.length+' guides and '+data.collection.length+' collection rows.');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
