/* Browser check for play backup/restore and the win tally, through the Android bridge shape.
   RUN: TURN_CARD_BROWSER_DEPS=/tmp/turn-card-qa/node_modules node --test tests/backup-ui.test.cjs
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
const game=data.games.find(g=>g.id==='caper-europe');
const plays=[
 {id:'p1',game:game.id,date:'2026-11-02',saved:1,players:[{name:'Ana',score:41,winner:true},{name:'Bo',score:38,winner:false}]},
 {id:'p2',game:game.id,date:'2026-11-09',saved:2,players:[{name:'Ana',score:35,winner:true},{name:'Bo',score:35,winner:true}]},
];
test('back up, wipe, restore; history shows the win tally; fits at 320 px',{timeout:30000},async()=>{
 const browser=await chromium.launch({args:chromiumBin.args.filter(a=>a!=='--single-process'),executablePath:await chromiumBin.executablePath(),headless:true});
 try{
  const context=await browser.newContext({viewport:{width:320,height:740},isMobile:true,hasTouch:true});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{
   const target=new URL(route.request().url()),file=target.pathname.slice(1)||'index.html';
   if(target.origin!==origin)return route.abort();
   if(file==='guides.json')return route.fulfill({json:data});
   if(!allowed.has(file)&&!/^covers\/[a-z0-9]+(-[a-z0-9]+)*\.webp$/.test(file))return route.fulfill({status:404,body:''});
   return route.fulfill({path:path.join(assets,file)});
  });
  await page.addInitScript(()=>{window.TurnCardNative={sync(){},appearance(){},openOfficial(){},
   saveBackup(text,name){window.savedBackup={text,name};},
   restoreBackup(){setTimeout(()=>window.TurnCardRestoreBackup(window.savedBackup.text),0);}};});
  await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
  await page.evaluate(rows=>localStorage.setItem('turncard.plays.v1',JSON.stringify(rows)),plays);
  await page.goto(origin+'/#caper-europe/history/2');
  await page.getByRole('heading',{name:'Play history'}).waitFor();
  const tally=page.locator('.play-tally');
  assert.match(await tally.innerText(),/Ana\s+2 wins\s+of 2/);
  assert.match(await tally.innerText(),/Bo\s+1 win\s+of 2/);
  assert.match(await tally.innerText(),/Best score: 41 · Ana · Nov 2, 2026/);
  assert.match(await page.locator('.play-entry').nth(1).innerText(),/Tied winner/i);

  await page.getByRole('button',{name:'Back up plays'}).click();
  const dialog=page.getByRole('dialog',{name:'Back up plays'});
  assert.match(await dialog.innerText(),/2 plays from 1 game/);
  const width=await page.evaluate(()=>{const d=document.querySelector('.backup-dialog');return {scroll:d.scrollWidth,client:d.clientWidth};});
  assert.ok(width.scroll<=width.client+1,JSON.stringify(width));
  await dialog.getByRole('button',{name:'Save backup file'}).click();
  const saved=await page.evaluate(()=>window.savedBackup);
  assert.match(saved.name,/^turn-card-plays-\d{4}-\d{2}-\d{2}\.json$/);
  const file=JSON.parse(saved.text);
  assert.equal(file.format,'turncard-plays-v1');assert.deepEqual(file.plays.map(p=>p.id),['p1','p2']);
  assert.deepEqual(file.players,['Ana','Bo']);
  assert.equal(await page.evaluate(()=>window.TurnCardCloseRulesSheet()),true,'Android Back closes the backup sheet');
  await dialog.waitFor({state:'detached'});

  await page.evaluate(()=>{localStorage.removeItem('turncard.plays.v1');localStorage.removeItem('turncard.players.v1');});
  await page.goto(origin+'/#');
  await page.getByRole('button',{name:'Recently played'}).click();
  await page.getByRole('heading',{name:'No plays yet'}).waitFor();
  await page.getByRole('button',{name:'Restore from a backup'}).click();
  await dialog.getByRole('button',{name:'Restore from file'}).click();
  await page.locator('#notice',{hasText:'Restored 2 plays.'}).waitFor();
  await dialog.waitFor({state:'detached'});
  assert.match(await page.locator('.games .shelf-row').first().innerText(),/^Caper: Europe/);
  assert.equal(await page.locator('.shelf-count').innerText(),'1 game');
  assert.equal(await page.locator('.shelf-backup').isVisible(),true);

  // Restoring the same file again changes nothing.
  await page.evaluate(()=>window.TurnCardRestoreBackup(window.savedBackup.text));
  await page.locator('#notice',{hasText:'Nothing new'}).waitFor();
  await page.evaluate(()=>window.TurnCardRestoreBackup('{"format":"turncard-v1"}'));
  await page.locator('#notice',{hasText:'not a Turn Card play backup'}).waitFor();
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('turncard.plays.v1')).length),2);
  const doc=await page.evaluate(()=>({w:document.documentElement.clientWidth,s:document.documentElement.scrollWidth}));
  assert.ok(doc.s<=doc.w+1,JSON.stringify(doc));
  assert.deepEqual(errors,[]);
  await context.close();
 }finally{await browser.close();}
});
