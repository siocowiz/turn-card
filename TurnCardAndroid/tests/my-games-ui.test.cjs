/* Browser check: add your own game, use it, back it up and restore it, through the Android bridge shape.
   RUN: TURN_CARD_BROWSER_DEPS=/tmp/turn-card-qa/node_modules node --test tests/my-games-ui.test.cjs
*/
'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const deps=process.env.TURN_CARD_BROWSER_DEPS||'';
const {chromium}=require(deps?path.join(deps,'playwright-core'):'playwright-core');
const chromiumBin=require(deps?path.join(deps,'@sparticuz/chromium'):'@sparticuz/chromium');
const assets=path.resolve(__dirname,'../assets');
const data=JSON.parse(Buffer.from(JSON.parse(fs.readFileSync(path.join(assets,'bundled.turncard'),'utf8')).payload,'base64'));
const allowed=new Set(['index.html','styles.css','app.js','icon.svg','turncard-mark.png','shelf-search.js','plays.js','my-games.js','noto-regular.woff','noto-bold.woff','siocowiz-dark.webp','siocowiz-light.webp','bg-equal.webp','bg-midnight.webp','bg-classic.webp','bg-sea-glass.webp','bg-terracotta.webp']);
const origin='https://turncard.test';
// A 2x2 WebP, as the Android picker would hand back after shrinking a photo.
const photo='data:image/webp;base64,UklGRjAAAABXRUJQVlA4ICQAAACQAQCdASoCAAIAAgA0JZgCdAEO/hepgAAA/vQrRxXAeaAAAAA=';
test('add a game with a photo, open its setup, log a play, back up, wipe, restore',{timeout:45000},async()=>{
 const browser=await chromium.launch({args:chromiumBin.args.filter(a=>a!=='--single-process'),executablePath:await chromiumBin.executablePath(),headless:true});
 try{
  const context=await browser.newContext({viewport:{width:320,height:740},isMobile:true,hasTouch:true});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('dialog',d=>d.accept());
  await page.route('**/*',async route=>{
   const target=new URL(route.request().url()),file=target.pathname.slice(1)||'index.html';
   if(target.origin!==origin)return route.abort();
   if(file==='guides.json')return route.fulfill({json:data});
   if(!allowed.has(file)&&!/^covers\/[a-z0-9]+(-[a-z0-9]+)*\.webp$/.test(file))return route.fulfill({status:404,body:''});
   return route.fulfill({path:path.join(assets,file)});
  });
  await page.addInitScript(p=>{window.TurnCardNative={sync(){},appearance(){},openOfficial(){},
   pickCover(){setTimeout(()=>window.TurnCardCoverPicked(p),0);},
   saveBackup(text,name){window.savedBackup={text,name};},
   restoreBackup(){setTimeout(()=>window.TurnCardRestoreBackup(window.savedBackup.text),0);}};},photo);
  await page.goto(origin+'/');
  await page.getByRole('link',{name:'Add a game'}).first().click();
  await page.getByRole('heading',{name:'Add a game'}).waitFor();
  await page.getByRole('button',{name:'Add game'}).click();
  assert.match(await page.locator('.form-error').textContent(),/name/);
  await page.getByLabel('Name').fill('Harbor Hop');
  await page.getByRole('button',{name:'Choose box photo'}).click();
  await page.getByRole('img',{name:'Box photo preview'}).waitFor();
  await page.getByLabel('Fewest players').selectOption('2');
  await page.getByLabel('Most players').selectOption('5');
  await page.getByLabel('Setup').fill('Boats: Everyone takes 3 boats.\nMarket: Deal 6 cards face up.');
  await page.getByRole('button',{name:'Add game'}).click();
  await page.getByRole('heading',{name:'Harbor Hop',level:1}).waitFor();
  const id=decodeURIComponent(new URL(page.url()).hash.slice(1)).split('/')[0];
  assert.match(id,/^my-harbor-hop-[a-z0-9]{4}$/);
  await page.goto(origin+'/#'+id+'/setup/3');
  await page.getByRole('button',{name:'Step 2 done: Market'}).click();
  assert.match(await page.locator('.setup-progress-text').textContent(),/1 of 2/);
  await page.goto(origin+'/#'+id+'/turn/3');
  await page.getByText('Nothing written here yet.').waitFor();
  await page.evaluate(g=>localStorage.setItem('turncard.plays.v1',JSON.stringify([{id:'p1',game:g,date:'2026-11-02',saved:1,players:[{name:'Ana',winner:true},{name:'Bo',winner:false}]}])),id);
  await page.goto(origin+'/');
  await page.getByRole('region',{name:'Added by you'}).getByRole('link',{name:'Harbor Hop'}).waitFor();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),320);
  await page.goto(origin+'/#'+id+'/history/2');
  await page.getByRole('heading',{name:'Play history'}).waitFor();
  await page.locator('.history-backup button').click();
  await page.getByRole('dialog').getByRole('button',{name:/^Save backup/}).click();
  const saved=await page.evaluate(()=>JSON.parse(window.savedBackup.text));
  assert.equal(saved.games.length,1);assert.equal(saved.games[0].art,photo);assert.equal(saved.plays.length,1);
  await page.evaluate(()=>{const b=window.savedBackup;localStorage.clear();sessionStorage.setItem('b',JSON.stringify(b));});
  await page.goto(origin+'/');
  await page.evaluate(()=>{window.savedBackup=JSON.parse(sessionStorage.getItem('b'));});
  assert.equal(await page.getByRole('region',{name:'Added by you'}).count(),0);
  await page.evaluate(()=>window.TurnCardRestoreBackup(window.savedBackup.text));
  await page.getByRole('region',{name:'Added by you'}).getByRole('link',{name:'Harbor Hop'}).waitFor();
  assert.match(await page.locator('#notice').textContent(),/Restored 1 play\. Restored 1 game you added\./);
  await page.goto(origin+'/#'+id+'/edit-game');
  await page.getByRole('button',{name:'Remove this game'}).click();
  await page.getByRole('heading',{name:'My games'}).waitFor();
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('turncard.my-games.v1')).length),0);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});
test('AI draft: key needed, draft fills the form, game is marked as an AI draft',{timeout:45000},async()=>{
 const browser=await chromium.launch({args:chromiumBin.args.filter(a=>a!=='--single-process'),executablePath:await chromiumBin.executablePath(),headless:true});
 try{
  const context=await browser.newContext({viewport:{width:360,height:740},isMobile:true,hasTouch:true});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
  await page.route('**/*',async route=>{
   const target=new URL(route.request().url()),file=target.pathname.slice(1)||'index.html';
   if(target.origin!==origin)return route.abort();
   if(file==='guides.json')return route.fulfill({json:data});
   if(!allowed.has(file)&&!/^covers\/[a-z0-9]+(-[a-z0-9]+)*\.webp$/.test(file))return route.fulfill({status:404,body:''});
   return route.fulfill({path:path.join(assets,file)});
  });
  await page.addInitScript(()=>{let key=null;window.sent=[];window.TurnCardNative={sync(){},appearance(){},openOfficial(){},
   hasAiKey(){return !!key;},saveAiKey(k){if(!/^[A-Za-z0-9._-]{16,200}$/.test(k))return false;key=k;return true;},forgetAiKey(){key=null;},
   aiDraft(req){window.sent.push(JSON.parse(req));setTimeout(()=>window.TurnCardAiResult(JSON.stringify(window.sent.length===1?{ok:false,error:'Venice is busy. Try again in a minute.'}:
    {ok:true,draft:{teach:['Goal: Build the best harbor.'],setup:['Boats: Everyone takes 3 boats.','Market: Deal 6 cards face up.'],turn:['Sail: Move one boat.'],finish:['End: After 8 rounds.'],rulings:['Can I pass?: Yes, once per round.'],unsure:['Tie-breaker not found.']}})),10);return true;}};});
  await page.goto(origin+'/#add/Harbor%20Hop');
  await page.getByText('Draft it with AI').click();
  assert.equal(await page.getByRole('button',{name:'Draft player aid'}).isDisabled(),true);
  await page.getByRole('button',{name:'Add key'}).click();
  await page.locator('.ai-key-dialog input').fill('short');await page.getByRole('button',{name:'Save key'}).click();
  await page.getByText('doesn’t look like a Venice API key').waitFor();
  await page.locator('.ai-key-dialog input').fill('vk_test_0123456789abcdef');await page.getByRole('button',{name:'Save key'}).click();
  await page.getByLabel('Rulebook text').fill('Harbor Hop rules: each player takes 3 boats...');
  await page.getByRole('button',{name:'Draft player aid'}).click();
  await page.getByText('Venice is busy').waitFor();
  await page.getByRole('button',{name:'Draft player aid'}).click();
  await page.getByText('Draft ready').waitFor();
  assert.equal(await page.getByLabel('Setup',{exact:true}).inputValue(),'Boats: Everyone takes 3 boats.\nMarket: Deal 6 cards face up.');
  const req=await page.evaluate(()=>window.sent[1]);
  assert.equal(req.name,'Harbor Hop');assert.match(req.rules,/3 boats/);assert.equal(JSON.stringify(req).includes('vk_test'),false);
  await page.getByRole('button',{name:'Add game'}).click();
  const id=decodeURIComponent(new URL(page.url()).hash.slice(1)).split('/')[0];
  await page.goto(origin+'/#'+id+'/setup/2');
  await page.getByText('AI draft: check against the rulebook.').waitFor();
  await page.goto(origin+'/#'+id+'/rulings/2');
  await page.getByText('Can I pass?').waitFor();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),360);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});
test('change and reset the box photo of a guide-pack game',{timeout:30000},async()=>{
 const browser=await chromium.launch({args:chromiumBin.args.filter(a=>a!=='--single-process'),executablePath:await chromiumBin.executablePath(),headless:true});
 try{
  const page=await (await browser.newContext({viewport:{width:360,height:740},isMobile:true,hasTouch:true})).newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{
   const target=new URL(route.request().url()),file=target.pathname.slice(1)||'index.html';
   if(target.origin!==origin)return route.abort();
   if(file==='guides.json')return route.fulfill({json:data});
   if(!allowed.has(file)&&!/^covers\/[a-z0-9]+(-[a-z0-9]+)*\.webp$/.test(file))return route.fulfill({status:404,body:''});
   return route.fulfill({path:path.join(assets,file)});
  });
  await page.addInitScript(p=>{window.TurnCardNative={sync(){},appearance(){},openOfficial(){},pickCover(){setTimeout(()=>window.TurnCardCoverPicked(p),0);}};},photo);
  await page.goto(origin+'/#cascadia/choose');
  const original=await page.locator('.night-hero-image').getAttribute('src');
  await page.getByLabel('Game options').click();
  await page.getByRole('button',{name:'Change box photo'}).click();
  await page.getByText('Box photo changed').waitFor();
  assert.equal(await page.locator('.night-hero-image').getAttribute('src'),photo);
  await page.getByText(/Box photo: your own/).waitFor();
  await page.reload();
  assert.equal(await page.locator('.night-hero-image').getAttribute('src'),photo);
  await page.getByLabel('Game options').click();
  await page.getByRole('button',{name:'Use the original box photo'}).click();
  await page.getByText('Back to the original').waitFor();
  assert.equal(await page.locator('.night-hero-image').getAttribute('src'),original);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});
