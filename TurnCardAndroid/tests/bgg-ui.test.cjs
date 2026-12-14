/* Real Chromium layout smoke tests for the files loaded by the Android entry point.
   RUN: TURN_CARD_BROWSER_DEPS=/tmp/turn-card-qa/node_modules node --test tests/bgg-ui.test.cjs
   The APK fixture data is private in memory and never leaves the browser test route.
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
const orig=JSON.parse(fs.readFileSync(path.join(assets,'bundled.turncard'),'utf8'));
const data=JSON.parse(Buffer.from(orig.payload,'base64'));
const game=data.games.find(x=>x.id==='caper-europe');
assert(game);
const incomplete=data.collection.find(g=>!g.guide&&g.id!=='caper-europe');
assert(incomplete);
data.bggStats={
 'caper-europe':{rank:1234,ranks:[{name:'Strategy Games',rank:689},{name:'Family Games',rank:994},{name:'Not ranked',rank:0}],weight:2.15,score:7.8,bggId:298341,minMinutes:75,maxMinutes:120,minAge:10,ageSource:'https://keymaster.fun/products/caper-europe',asOf:'2026-12-07',tags:['Gateway','Card drafting','gateway','Cozy']},
 [incomplete.id]:{rank:null,score:null,weight:null,tags:['Dice drafting'],maxMinutes:45}
};
const allowed=new Set(['index.html','styles.css','app.js','icon.svg','turncard-mark.png','shelf-search.js','plays.js','my-games.js','noto-regular.woff','noto-bold.woff','siocowiz-dark.webp','siocowiz-light.webp','bg-equal.webp','bg-midnight.webp','bg-classic.webp','bg-sea-glass.webp','bg-terracotta.webp']);
const origins='https://turncard.test';
async function load(browser,width){
 const context=await browser.newContext({viewport:{width,height:850},isMobile:true,deviceScaleFactor:1,hasTouch:true});
 const page=await context.newPage();
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',async route=>{
  const target=new URL(route.request().url());
  const file=target.pathname.slice(1)||'index.html';
  if(target.origin!==origins)return route.abort();
  if(file==='guides.json')return route.fulfill({json:data});
  if(!allowed.has(file)&&!/^covers\/[a-z0-9]+(-[a-z0-9]+)*\.webp$/.test(file))return route.fulfill({status:404,body:''});
  return route.fulfill({path:path.join(assets,file)});
 });
 await page.addInitScript(()=>{window.TurnCardNative={sync(){},appearance(){},openOfficial(href){window.mockExternalHref=href;}}});
 await page.goto(origins+'/',{waitUntil:'domcontentloaded'});
 await page.getByRole('heading',{name:'My games',exact:true}).waitFor();
 return {page,context,errors};
}
test('Android web entry renders searchable BGG figures and keeps Caper tabs inside their boxes', {timeout:30000},async()=>{
 const browser=await chromium.launch({args:chromiumBin.args.filter(a=>a!=='--single-process'),executablePath:await chromiumBin.executablePath(),headless:true});
 try{
  const {page,context,errors}=await load(browser,360);
  const row=page.locator('.collection-bgg-entry',{hasText:'Caper: Europe'});
  assert.match(await row.innerText(),/Ages 10\+/);
  assert.match(await row.innerText(),/Play time\s+1 hr 15 min–2 hr.*BGG score\s+7\.80\/10.*BGG rank\s+#1,234.*Complexity\s+2\.15\/5/s);
  await row.getByRole('button',{name:'Game stats and tags for Caper: Europe'}).click();
  const dialog=page.getByRole('dialog',{name:'Game stats for Caper: Europe'});
  assert.match(await dialog.innerText(),/Strategy Games\s+#689/);
  assert.match(await dialog.innerText(),/Family Games\s+#994/);
  assert.match(await dialog.innerText(),/BoardGameGeek · Checked Dec 7, 2026/);
  await dialog.getByRole('link',{name:'BoardGameGeek'}).click();
  assert.equal(await page.evaluate(()=>window.mockExternalHref),'https://boardgamegeek.com/boardgame/298341');
  await dialog.getByRole('link',{name:'Recommended age source'}).click();
  assert.equal(await page.evaluate(()=>window.mockExternalHref),'https://keymaster.fun/products/caper-europe');
  assert.doesNotMatch(await dialog.innerText(),/Not ranked/);
  assert.equal(await dialog.getByText('Gateway',{exact:true}).count(),1);
  assert.equal(await page.evaluate(()=>window.TurnCardCloseRulesSheet()),true);
  await dialog.waitFor({state:'detached'});
  await page.getByRole('button',{name:'Search games'}).click();
  const search=page.getByRole('searchbox',{name:'Search games'});
  await search.fill('card drafting');
  assert.equal(await page.locator('.collection-bgg-entry').count(),1);
  await search.fill('dice drafting');
  assert.equal(await page.locator('.collection-bgg-entry').count(),1);
  await page.locator('.collection-bgg-entry .bgg-collection-trigger').click();
  const partial=page.getByRole('dialog',{name:'Game stats for '+incomplete.name});
  assert.match(await partial.innerText(),/Up to 45 min/);
  assert.doesNotMatch(await partial.innerText(),/BGG rank|Complexity|0.00|Ages/);
  await partial.getByRole('button',{name:'Done'}).click();
  await search.fill('cozy');
  await page.getByRole('button',{name:'Player aids'}).click();
  assert.match(await page.locator('.games .shelf-row').first().innerText(),/Caper: Europe/);
  await page.locator('.games .shelf-row').first().click();
  await page.getByRole('heading',{name:'Caper: Europe',exact:true}).waitFor();
  assert.match(await page.locator('.night-badges').innerText(),/Ages 10\+/);
  const hero=page.locator('.night-hero-image');
  await hero.evaluate(e=>e.decode());
  assert.equal(await hero.evaluate(e=>getComputedStyle(e).objectFit),'contain');
  assert.match(await page.locator('.bgg-game-stats').innerText(),/Rank|Cozy/);
  await page.getByRole('link',{name:'2 players',exact:true}).click();
  await page.getByRole('navigation',{name:'Guide sections'}).waitFor();
  await page.getByRole('button',{name:'Game stats and tags for Caper: Europe'}).click();
  assert.match(await dialog.innerText(),/2\.15\/5/);
  await dialog.getByRole('button',{name:'Done'}).click();
  assert.deepEqual(errors,[]);
  await context.close();

  for(const [width,scale] of [[360,1],[360,1.5],[320,1],[320,1.5],[320,2]]){
   const {page,context,errors}=await load(browser,width);
   await page.goto(origins+'/#caper-europe/teach/2',{waitUntil:'domcontentloaded'});
   await page.getByRole('navigation',{name:'Guide sections'}).waitFor();
   await page.evaluate(async s=>{
    await document.fonts.ready;
    for(const tab of document.querySelectorAll('.layout.player-aid .section')){
     tab.style.fontSize=(Number.parseFloat(getComputedStyle(tab).fontSize)*s)+'px';
    }
   },scale);
   const measured=await page.evaluate(()=>{
    const all=[...document.querySelectorAll('.layout.player-aid .section')];
    return {doc:{width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth},tabs:all.map(tab=>{
     const box=tab.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(tab);
     const rects=Array.from(range.getClientRects()).map(({left,right,top,bottom})=>({left,right,top,bottom}));
     return {label:tab.textContent,w:box.width,h:box.height,left:box.left,right:box.right,top:box.top,bottom:box.bottom,
      client:tab.clientWidth,scroll:tab.scrollWidth,rects};
    })};
   });
   assert.equal(measured.tabs.length,5);
   assert.ok(measured.tabs[0].w>measured.tabs[1].w,'Quick teach should receive more width');
   assert.ok(measured.doc.scroll<=measured.doc.width+1,JSON.stringify(measured));
   for(const tab of measured.tabs){
    assert.ok(tab.h>=44&&tab.scroll<=tab.client+1,JSON.stringify({width,scale,tab}));
    assert.ok(tab.rects.every(r=>r.left>=tab.left-.5&&r.right<=tab.right+.5&&r.top>=tab.top-.5&&r.bottom<=tab.bottom+.5),JSON.stringify({width,scale,tab}));
   }
   if(width===320&&scale===2)assert.ok(measured.tabs[0].rects.length>=2,'Quick teach should wrap in the narrow large-text case');
   assert.deepEqual(errors,[]);
   await context.close();
  }
 }finally{await browser.close();}
});
