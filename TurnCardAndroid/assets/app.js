(async () => {
'use strict';
const app=document.querySelector('#app'), native=window.TurnCardNative, plays=window.TurnCardPlays;
const tabs=[['teach','Quick teach','Teach it in a minute'],['setup','Setup','Set up the game'],['turn','Turn','On your turn'],['finish','Scoring','End and scoring'],['rulings','Rulings','Common questions']];
const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e};
const link=(text,href,cls)=>{const e=node('a',text,cls);e.href=href;return e};
const button=(text,fn,cls='utility')=>{const e=node('button',text,cls);e.type='button';e.addEventListener('click',fn);return e};
const sectionURL=(g,t,n)=>'#'+g.id+'/'+t+(n?'/'+n:'');
const countText=n=>n===1?'Solo':n+' players';
let data,findGames,findCollection,shelfQuery="",previous="",timer;
let statsById={},collectionByGuide=new Map(),statsSheet=null;
const myGames=window.TurnCardMyGames;let packGames=[],packCollection=[];
const update=document.querySelector('#sync');
if(native){update.textContent='Sync';update.addEventListener('click',e=>{e.preventDefault();native.sync()});}
const paletteNames=[['equal','Game Night'],['classic','Classic'],['sea-glass','Sea Glass'],['terracotta','Terracotta'],['midnight','Midnight']];
const palettePaper={equal:'#0d0f13',classic:'#f4f1ea','sea-glass':'#ebf4f2',terracotta:'#f7eee7',midnight:'#0a1020'};
const appearanceKey='turncard.palette.v2', paletteDialog=document.querySelector('#palette-dialog'), paletteToggle=document.querySelector('#palette-toggle');
let activePalette='equal', paletteOpener;
function setPalette(key,save=false){
 if(!paletteNames.some(([id])=>id===key))key='equal';
 activePalette=key;document.documentElement.dataset.palette=key;
 document.querySelector('meta[name="theme-color"]').content=palettePaper[key];
 if(save)try{localStorage.setItem(appearanceKey,key);}catch{}
 if(native&&typeof native.appearance==='function')native.appearance(key);
 for(const item of document.querySelectorAll('.palette-option'))item.setAttribute('aria-pressed',String(item.dataset.choice===key));
}
for(const [id,label] of paletteNames){
 const choice=button(label,()=>setPalette(id,true),'palette-option');choice.dataset.choice=id;
 const swatches=node('span',null,'palette-sample');swatches.setAttribute('aria-hidden','true');swatches.append(node('i'),node('i'),node('i'));choice.prepend(swatches);
 document.querySelector('#palette-options').append(choice);
}
try{setPalette(localStorage.getItem(appearanceKey));}catch{setPalette('equal');}
function openPalette(opener){
 if(paletteDialog.open)return;
 paletteOpener=opener;paletteDialog.showModal();document.querySelector('.palette-option[aria-pressed="true"]')?.focus();
}
paletteToggle.addEventListener('click',()=>openPalette(paletteToggle));
document.querySelector('#palette-done').addEventListener('click',()=>paletteDialog.close());
paletteDialog.addEventListener('close',()=>{if(paletteOpener?.isConnected)paletteOpener.focus();});
window.TurnCardClosePalette=()=>{if(!paletteDialog.open)return false;paletteDialog.close();return true;};
const rankFmt=new Intl.NumberFormat('en-PH',{maximumFractionDigits:0});
const checkedFmt=new Intl.DateTimeFormat('en-PH',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
const numeric=value=>typeof value==='number'&&Number.isFinite(value)?value:null;
const integer=(value,max=10000000)=>Number.isInteger(value)&&value>0&&value<=max?value:null;
const fixed=(value,max)=>numeric(value)!==null&&value>0&&value<=max?value.toFixed(2):null;
function duration(minutes){
 const hrs=Math.floor(minutes/60),rest=minutes%60;
 return [hrs?hrs+' hr':'',rest?rest+' min':''].filter(Boolean).join(' ');
}
function timeEstimate(min,max){
 const a=integer(min,1440),b=integer(max,1440);
 if(a&&b)return a===b?duration(a):a<b?duration(a)+'–'+duration(b):null;
 return a?'From '+duration(a):b?'Up to '+duration(b):null;
}
function uniqLabels(raw,cap){
 if(!Array.isArray(raw))return [];
 const seen=new Set(),labels=[];
 for(const item of raw){
  const label=typeof item==='string'?item.trim():'',key=label.toLocaleLowerCase('en');
  if(!label||label.length>72||seen.has(key))continue;
  seen.add(key);labels.push(label);
  if(labels.length>=cap)break;
 }
 return labels;
}
function makeStats(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
 const rank=integer(raw.rank),score=fixed(raw.score,10),weight=fixed(raw.weight,5),time=timeEstimate(raw.minMinutes,raw.maxMinutes);
 const ranks=[],seen=new Set();
 for(const item of (Array.isArray(raw.ranks)?raw.ranks:[])){
  const name=typeof item?.name==='string'?item.name.trim():'',rank=integer(item?.rank),key=name.toLocaleLowerCase('en');
  if(!name||name.length>72||!rank||seen.has(key))continue;
  seen.add(key);ranks.push({name,rank});
  if(ranks.length>=24)break;
 }
 const tags=uniqLabels(raw.tags,24);
 let checked=null;
 if(typeof raw.asOf==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(raw.asOf)){
  const t=new Date(raw.asOf+'T00:00:00Z');
  if(Number.isFinite(t.valueOf())&&t.toISOString().slice(0,10)===raw.asOf)checked=checkedFmt.format(t);
 }
 const bggId=integer(raw.bggId);
 const age=Number.isInteger(raw.minAge)&&raw.minAge>0&&raw.minAge<=99?'Ages '+raw.minAge+'+':null;
 const ageSource=age&&typeof raw.ageSource==='string'&&/^https:\/\//.test(raw.ageSource)?raw.ageSource:null;
 if(!rank&&!score&&!weight&&!time&&!age&&!ranks.length&&!tags.length)return null;
 return {rank,score,weight,time,ranks,tags,checked,bggId,age,ageSource,ageBasis:raw.ageBasis==='base game'?'base game':null};
}
const rawStats=(g)=>g&&Object.prototype.hasOwnProperty.call(statsById,g.id)?statsById[g.id]:g?.bggStats;
function statsFor(g){
 const own=makeStats(rawStats(g));
 if(own)return own;
 if(g?.guide&&!g.expansion&&!g.accessory&&Object.prototype.hasOwnProperty.call(statsById,g.guide))return makeStats(statsById[g.guide]);
 const matching=g&&collectionByGuide.get(g.id);
 return matching&&!matching.accessory&&!matching.expansion?makeStats(rawStats(matching)):null;
}
// Rewritten guide wording shipped in the APK (assets/guide-text.json). It changes titles and details only.
// Each entry is tied to a fingerprint of the pack text it was written from, so a newer signed pack is never shadowed.
const guideTextFields=['teach','setup','turn','finish','rulings','byCount','workedExample','setupQuick','endQuick','scoreAtGlance'];
function guideFingerprint(g){
 const text=JSON.stringify(guideTextFields.map(k=>g[k]??null));let h=0x811c9dc5;
 for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0;}
 return h.toString(16).padStart(8,'0')+':'+text.length;
}
function rewordRows(rows,next){
 if(!Array.isArray(rows)||!Array.isArray(next)||rows.length!==next.length)return null;
 const out=rows.map((row,i)=>{const n=next[i];return Array.isArray(n)&&typeof n[0]==='string'&&typeof n[1]==='string'?[n[0],n[1],...row.slice(2)]:null;});
 return out.every(Boolean)?out:null;
}
function rewordGame(g,t){
 const done={};
 for(const tab of tabs.map(x=>x[0])){const r=rewordRows(g[tab],t[tab]);if(!r)return false;done[tab]=r;}
 let byCount=g.byCount;
 if(g.byCount){
  byCount={};
  for(const [n,opts] of Object.entries(g.byCount)){
   byCount[n]={};
   for(const [k,v] of Object.entries(opts)){
    const nv=t.byCount?.[n]?.[k];
    if(Array.isArray(v)){const r=rewordRows(v,nv);if(!r)return false;byCount[n][k]=r;continue;}
    byCount[n][k]={};
    for(const [i,row] of Object.entries(v)){const r=rewordRows([row],[nv?.[i]]);if(!r)return false;byCount[n][k][i]=r[0];}
   }
  }
 }
 let ex=g.workedExample;
 if(ex&&t.workedExample){
  const s=t.workedExample.steps;
  if(!Array.isArray(s)||s.length!==ex.steps.length||!s.every(x=>typeof x==='string'))return false;
  ex={...ex,title:String(t.workedExample.title||ex.title),steps:s};
 }
 const quick={};
 for(const k of ['setupQuick','endQuick']){
  if(!g[k]||!t[k])continue;quick[k]={};
  for(const [n,rows] of Object.entries(g[k])){const r=rewordRows(rows,t[k][n]);if(!r)return false;quick[k][n]=r;}
 }
 const glance=g.scoreAtGlance&&t.scoreAtGlance?rewordRows(g.scoreAtGlance,t.scoreAtGlance):g.scoreAtGlance;
 if(!glance&&g.scoreAtGlance)return false;
 // Ruling search aliases are keyed by the question, so they follow it to its new wording.
 // The original wording joins them, so any word that used to find a ruling still finds it.
 const old=g.rulingAliases||{},moved={};
 const keep=(row,now)=>{moved[now[0]]=[moved[now[0]],old[row[0]],row[0],row[1]].filter(Boolean).join(' ');};
 g.rulings.forEach((row,i)=>keep(row,done.rulings[i]));
 for(const [n,opts] of Object.entries(g.byCount||{}))(opts.extra||[]).forEach((row,i)=>keep(row,byCount[n].extra[i]));
 g.rulingAliases=moved;
 Object.assign(g,done,quick);if(g.byCount)g.byCount=byCount;if(ex)g.workedExample=ex;if(glance)g.scoreAtGlance=glance;
 return true;
}
async function applyGuideText(games){
 let pack;try{const r=await fetch('guide-text.json',{cache:'no-store'});if(!r.ok)return;pack=await r.json();}catch{return;}
 const entries=pack&&typeof pack.games==='object'?pack.games:{};
 for(const g of games){
  const t=entries[g?.id];
  if(!t||t.fp!==guideFingerprint(g))continue;
  try{rewordGame(g,t);}catch{}
 }
}
function searchable(g){
 const tags=statsFor(g)?.tags;
 if(!tags?.length)return g;
 return {...g,searchAliases:[...(Array.isArray(g.searchAliases)?g.searchAliases:[]),...tags]};
}
try{
 const response=await fetch('guides.json',{cache:'no-store'});
 if(!response.ok)throw Error();
 data=await response.json();
 if(!Array.isArray(data.games))throw Error();
 const raw=Array.isArray(data.collection)?data.collection:[];
 const valid=raw.filter(g=>g&&typeof g.name==='string'&&typeof g.id==='string').slice(0,400);
 statsById=data.bggStats&&typeof data.bggStats==='object'&&!Array.isArray(data.bggStats)?data.bggStats:{};
 collectionByGuide=new Map();
 for(const g of valid)if(g.guide&&g.id!==g.guide&&!g.expansion&&!g.accessory&&!collectionByGuide.has(g.guide))collectionByGuide.set(g.guide,g);
 // Straightened, front-facing covers shipped in the app (assets/covers). They replace angled box shots by id.
 const flatCovers=new Set(["lost-cities","star-wars-the-deckbuilding-game","the-search-for-lost-species","monkey-palace","el-grande","star-wars-the-deckbuilding-game-mandalorian-faction-pack","star-wars-the-deckbuilding-game-rebels-empire-reinforcements-expansion","the-white-castle","sea-salt-paper","flip-7","tacta","concordia-salsa","puerto-rico-1897","project-l","five-tribes-the-djinns-of-naqala","fliptoons","fliptoons-season-2","gloomhaven-buttons-bugs","ito","lorenzo-il-magnifico","peanuts-talent-show","shackleton-base-a-journey-to-the-moon","tiny-epic-galaxies","clans-of-caledonia","hansa-teutonica","the-search-for-planet-x","wingspan-pocket","orleans-invasion","orleans-trade-intrigue","radlands","space-base","wandering-towers","space-base-the-emergence-of-shy-pluto","misfit-heroes","steampunk-rally-fusion","gwent-the-legendary-card-game","valeria-card-kingdoms","shallow-sea","yokohama","kronologic-paris-1920","lords-of-waterdeep-scoundrels-of-skullport","robinson-crusoe-adventures-on-the-cursed-island","kushi-express-grandmaster","iki","lure","creature-caravan","survive-the-island","alien-frontiers","arboretum","concordia","invincible-the-card-game","gold-country","super-motherload","p-i","sherlock-13","the-white-castle-matcha","pond","parks-europe","lure-deep-waters","rival-restaurants","toy-battle","jaipur","splendor-duel","clank-catacombs","the-crew-mission-deep-sea","duel-for-cardia","bomb-busters","caper-europe","orleans","war-chest","castle-combo","dice-forge","dice-forge-rebellion","flamecraft-duals","sky-team","stardew-valley-the-board-game","the-lord-of-the-rings-duel-for-middle-earth","magical-athlete","pan-am-the-game","moon-colony-bloodbath","deep-sea-adventure-boost","magical-athlete-second-wind","the-gang","combo-creatures-the-witty-ones","combo-creatures-the-quick-ones","harvest","high-society","a-wild-venture","critter-kitchen","honeypot","megaland"]);
 for(const g of [...data.games,...valid])if(g&&typeof g.art==='string'&&g.art&&flatCovers.has(g.id))g.art='covers/'+g.id+'.webp';
 await applyGuideText(data.games);
 packGames=data.games;packCollection=valid;mergeMine();
}catch{
 app.replaceChildren(node('p','Couldn’t open your guides.','loading'),button('Try again',()=>location.reload()));return;
}
// Games added on this device join the shelf, search and collection like guide-pack games.
function mineList(){try{return myGames?myGames.list(localStorage):[];}catch{return [];}}
function mergeMine(){
 let own={};try{own=myGames?myGames.covers(localStorage):{};}catch{}
 for(const g of [...packGames,...packCollection]){if(!('packArt' in g))g.packArt=g.art;g.art=own[g.id]||g.packArt;g.ownCover=!!own[g.id];}
 const mine=mineList().map(myGames.toGame),ids=new Set(packGames.map(g=>g.id));
 const added=mine.filter(g=>!ids.has(g.id));
 data.games=[...packGames,...added];
 const collection=[...packCollection,...added.map(g=>({id:g.id,name:g.name,guide:g.id,edition:g.edition,art:g.art,mine:true}))];
 findGames=window.TurnCardSearch.create(data.games.map(searchable));
 findCollection=window.TurnCardSearch.create(collection.map(searchable));
}
function toast(text){const n=document.querySelector('#notice');clearTimeout(timer);n.textContent=text;n.hidden=false;timer=setTimeout(()=>n.hidden=true,2700);}
function external(text,href,cls='source-link'){
 const a=link(text,href,cls);
 if(native)a.addEventListener('click',e=>{e.preventDefault();native.openOfficial(a.href);});
 else {a.target='_blank';a.rel='noopener';}
 return a;
}
function ruleTarget(g,page){
 const first=String(page||'').match(/^(?:PDF\s+)?(\d+)/i)?.[1],target=new URL(g.source);
 if(first&&!g.rulePagesAreSpreads&&/\.pdf$/i.test(target.pathname))target.hash='page='+first;
 return target;
}
function official(g,page){
 if(!g.source){const none=node('span','No rulebook link yet','muted-note');return none;}
 const target=ruleTarget(g,page);
 return external(target.hash.startsWith('#page=')?'Open rulebook picture':'Official manual',target.href);
}
function rulePageLinks(g,pages){
 if(!g.source)return node('div',null,'rule-page-links');
 const links=node('div',null,'rule-page-links'),seen=new Set([ruleTarget(g).href]);
 for(const page of pages){
  if(!page)continue;
  const target=ruleTarget(g,page),num=target.hash.match(/^#page=(\d+)$/)?.[1];
  if(!num||seen.has(target.href))continue;
  seen.add(target.href);links.append(external('Page '+num,target.href,'rule-page-link'));
 }
 return links;
}
function rankText(n){return '#'+rankFmt.format(n);}
function metricPairs(s){
 return [['BGG rank',s.rank?rankText(s.rank):null],['BGG score',s.score?s.score+'/10':null],
 ['Complexity',s.weight?s.weight+'/5':null],['Play time',s.time],[s.ageBasis?'Base-game age':'Recommended age',s.age]].filter(x=>x[1]);
}
function shelfStats(s){
 const block=node('span',null,'bgg-shelf-summary');
 const metric=(label,value,cls)=>{
  const item=node('span',null,'bgg-shelf-metric '+cls);
  item.append(node('span',label,'bgg-metric-label'),node('span',value,'bgg-metric-value'));
  block.append(item);
 };
 if(s.time)metric('Play time',s.time,'bgg-time');
 if(s.score)metric('BGG score',s.score+'/10','bgg-score');
 if(s.rank)metric('BGG rank',rankText(s.rank),'bgg-extra');
 if(s.weight)metric('Complexity',s.weight+'/5','bgg-extra');
 return block.children.length?block:null;
}
function statTiles(s){
 const dl=node('dl',null,'bgg-stat-tiles');
 for(const [title,value] of metricPairs(s)){
  const item=node('div');item.append(node('dt',title),node('dd',value));dl.append(item);
 }
 return dl;
}
function statTags(s,limit=s.tags.length){
 const tags=node('span',null,'bgg-tags');
 tags.setAttribute('aria-label','Game tags');
 for(const tag of s.tags.slice(0,limit))tags.append(node('span',tag));
 return tags;
}
function closeStatsSheet(){if(!statsSheet?.open)return false;statsSheet.close();return true;}
function openStatsSheet(g,s,opener){
 if(statsSheet?.open)return;
 const d=node('dialog',null,'bgg-dialog');statsSheet=d;d.setAttribute('aria-label','Game stats for '+g.name);
 const top=node('header',null,'bgg-dialog-head');
 const title=node('div');title.append(node('p','Game stats','bgg-eyebrow'),node('h2',g.name));
 const close=button('Done',()=>d.close(),'utility');top.append(title,close);d.append(top);
 const summary=statTiles(s);if(summary.children.length)d.append(summary);
 if(s.ranks.length){
  const category=node('section',null,'bgg-section'),list=node('dl',null,'bgg-category-ranks');
  category.append(node('h3','Category ranks'));
  for(const {name,rank} of s.ranks){const item=node('div');item.append(node('dt',name),node('dd',rankText(rank)));list.append(item);}
  category.append(list);d.append(category);
 }
 if(s.tags.length){
  const category=node('section',null,'bgg-section');category.append(node('h3','Game tags'),statTags(s));d.append(category);
 }
 if(s.bggId||s.checked||s.ranks.length){
  const context=(s.checked?' · Checked '+s.checked:'')+(s.time?' · Published play time.':'');
  const note=node('p','BoardGameGeek'+context,'bgg-note');
  if(s.bggId)note.replaceChildren(external('BoardGameGeek','https://boardgamegeek.com/boardgame/'+s.bggId),document.createTextNode(context));
  d.append(note);
 }
 if(s.ageSource){const note=node('p',null,'bgg-note');note.append(external('Recommended age source',s.ageSource));d.append(note);}
 d.addEventListener('close',()=>{if(statsSheet===d)statsSheet=null;d.remove();if(opener?.isConnected)opener.focus();},{once:true});
 document.body.append(d);d.showModal();close.focus();
}
function statTrigger(g,s,small=false){
 const b=button(small?'Stats':'Stats & tags',()=>openStatsSheet(g,s,b),small?'bgg-collection-trigger':'bgg-stat-trigger');
 b.setAttribute('aria-label','Game stats and tags for '+g.name);b.setAttribute('aria-haspopup','dialog');
 return b;
}
function gameStats(g){
 const s=statsFor(g);if(!s)return null;
 const block=node('section',null,'bgg-game-stats');
 const top=node('header',null,'bgg-stats-head');
 top.append(node('h2','Game stats'),statTrigger(g,s));block.append(top);
 const tiles=statTiles({...s,age:null});if(tiles.children.length)block.append(tiles);
 if(s.tags.length)block.append(statTags(s,5));
 return block;
}
const edgeColors=new Map();
function edgeColor(img){
 if(edgeColors.has(img.src))return edgeColors.get(img.src);
 try{
  const c=document.createElement('canvas');c.width=c.height=16;const x=c.getContext('2d',{willReadFrequently:true});
  x.drawImage(img,0,0,16,16);const px=x.getImageData(0,0,16,16).data;let r=0,gr=0,b=0,n=0;
  for(let i=0;i<16;i++)for(const [cx,cy] of [[i,0],[i,15],[0,i],[15,i]]){const o=(cy*16+cx)*4;if(px[o+3]<128)continue;r+=px[o];gr+=px[o+1];b+=px[o+2];n++;}
  const color=n?'rgb('+Math.round(r/n)+','+Math.round(gr/n)+','+Math.round(b/n)+')':'';
  edgeColors.set(img.src,color);return color;
 }catch{return '';}
}
function coverFrame(g,cls='cover-frame'){
 const frame=node('span',null,cls);
 if(!g?.art){frame.classList.add('no-cover');frame.append(visualIcon('cards'));return frame;}
 const img=art(g);img.alt='';img.loading='lazy';img.decoding='async';
 const paint=()=>{const c=edgeColor(img);if(c)frame.style.backgroundColor=c;};
 if(img.complete&&img.naturalWidth)paint();else img.addEventListener('load',paint,{once:true});
 frame.append(img);return frame;
}
function art(g){if(!g.art)return node('span',null,'cover-unavailable');const img=node('img');img.alt=g.name+' box cover';img.src=g.art;img.width=760;img.height=500;return img;}
function getPlays(){return plays.read(localStorage);}
function go(url){location.hash=url;}
const shelfLayoutKey='turncard.shelf-layout.v1';
const shelfLayouts=[['two','2 columns'],['three','3 columns'],['list','Detailed list']];
let shelfLayout='two';
try{const stored=localStorage.getItem(shelfLayoutKey);if(shelfLayouts.some(([key])=>key===stored))shelfLayout=stored;}catch{}
// Phosphor Icons 2.1.1, MIT; see assets/phosphor-license.txt.
const iconPaths={"plus":["M224,128a8,8,0,0,1-8,8H136v80a8,8,0,0,1-16,0V136H40a8,8,0,0,1,0-16h80V40a8,8,0,0,1,16,0v80h80A8,8,0,0,1,224,128Z"],"dots-three":["M140,128a12,12,0,1,1-12-12A12,12,0,0,1,140,128Zm56-12a12,12,0,1,0,12,12A12,12,0,0,0,196,116ZM60,116a12,12,0,1,0,12,12A12,12,0,0,0,60,116Z"],"grid-nine":["M216,48H40A16,16,0,0,0,24,64V192a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V64A16,16,0,0,0,216,48ZM104,144V112h48v32Zm48,16v32H104V160ZM40,112H88v32H40Zm64-16V64h48V96Zm64,16h48v32H168Zm48-16H168V64h48ZM88,64V96H40V64ZM40,160H88v32H40Zm176,32H168V160h48v32Z"],"clock-counter-clockwise":["M136,80v43.47l36.12,21.67a8,8,0,0,1-8.24,13.72l-40-24A8,8,0,0,1,120,128V80a8,8,0,0,1,16,0Zm-8-48A95.44,95.44,0,0,0,60.08,60.15C52.81,67.51,46.35,74.59,40,82V64a8,8,0,0,0-16,0v40a8,8,0,0,0,8,8H72a8,8,0,0,0,0-16H49c7.15-8.42,14.27-16.35,22.39-24.57a80,80,0,1,1,1.66,114.75,8,8,0,1,0-11,11.64A96,96,0,1,0,128,32Z"],"palette":["M200.77,53.89A103.27,103.27,0,0,0,128,24h-1.07A104,104,0,0,0,24,128c0,43,26.58,79.06,69.36,94.17A32,32,0,0,0,136,192a16,16,0,0,1,16-16h46.21a31.81,31.81,0,0,0,31.2-24.88,104.43,104.43,0,0,0,2.59-24A103.28,103.28,0,0,0,200.77,53.89Zm13,93.71A15.89,15.89,0,0,1,198.21,160H152a32,32,0,0,0-32,32,16,16,0,0,1-21.31,15.07C62.49,194.3,40,164,40,128a88,88,0,0,1,87.09-88h.9a88.35,88.35,0,0,1,88,87.25A88.86,88.86,0,0,1,213.81,147.6ZM140,76a12,12,0,1,1-12-12A12,12,0,0,1,140,76ZM96,100A12,12,0,1,1,84,88,12,12,0,0,1,96,100Zm0,56a12,12,0,1,1-12-12A12,12,0,0,1,96,156Zm88-56a12,12,0,1,1-12-12A12,12,0,0,1,184,100Z"],"list-checks":["M224,128a8,8,0,0,1-8,8H128a8,8,0,0,1,0-16h88A8,8,0,0,1,224,128ZM128,72h88a8,8,0,0,0,0-16H128a8,8,0,0,0,0,16Zm88,112H128a8,8,0,0,0,0,16h88a8,8,0,0,0,0-16ZM82.34,42.34,56,68.69,45.66,58.34A8,8,0,0,0,34.34,69.66l16,16a8,8,0,0,0,11.32,0l32-32A8,8,0,0,0,82.34,42.34Zm0,64L56,132.69,45.66,122.34a8,8,0,0,0-11.32,11.32l16,16a8,8,0,0,0,11.32,0l32-32a8,8,0,0,0-11.32-11.32Zm0,64L56,196.69,45.66,186.34a8,8,0,0,0-11.32,11.32l16,16a8,8,0,0,0,11.32,0l32-32a8,8,0,0,0-11.32-11.32Z"],"squares-four":["M104,40H56A16,16,0,0,0,40,56v48a16,16,0,0,0,16,16h48a16,16,0,0,0,16-16V56A16,16,0,0,0,104,40Zm0,64H56V56h48v48Zm96-64H152a16,16,0,0,0-16,16v48a16,16,0,0,0,16,16h48a16,16,0,0,0,16-16V56A16,16,0,0,0,200,40Zm0,64H152V56h48v48Zm-96,32H56a16,16,0,0,0-16,16v48a16,16,0,0,0,16,16h48a16,16,0,0,0,16-16V152A16,16,0,0,0,104,136Zm0,64H56V152h48v48Zm96-64H152a16,16,0,0,0-16,16v48a16,16,0,0,0,16,16h48a16,16,0,0,0,16-16V152A16,16,0,0,0,200,136Zm0,64H152V152h48v48Z"],"cards":["M184,72H40A16,16,0,0,0,24,88V200a16,16,0,0,0,16,16H184a16,16,0,0,0,16-16V88A16,16,0,0,0,184,72Zm0,128H40V88H184V200ZM232,56V176a8,8,0,0,1-16,0V56H64a8,8,0,0,1,0-16H216A16,16,0,0,1,232,56Z"],"arrow-left":["M224,128a8,8,0,0,1-8,8H59.31l58.35,58.34a8,8,0,0,1-11.32,11.32l-72-72a8,8,0,0,1,0-11.32l72-72a8,8,0,0,1,11.32,11.32L59.31,120H216A8,8,0,0,1,224,128Z"],"clipboard-text":["M168,152a8,8,0,0,1-8,8H96a8,8,0,0,1,0-16h64A8,8,0,0,1,168,152Zm-8-40H96a8,8,0,0,0,0,16h64a8,8,0,0,0,0-16Zm56-64V216a16,16,0,0,1-16,16H56a16,16,0,0,1-16-16V48A16,16,0,0,1,56,32H92.26a47.92,47.92,0,0,1,71.48,0H200A16,16,0,0,1,216,48ZM96,64h64a32,32,0,0,0-64,0ZM200,48H173.25A47.93,47.93,0,0,1,176,64v8a8,8,0,0,1-8,8H88a8,8,0,0,1-8-8V64a47.93,47.93,0,0,1,2.75-16H56V216H200Z"],"arrow-right":["M221.66,133.66l-72,72a8,8,0,0,1-11.32-11.32L196.69,136H40a8,8,0,0,1,0-16H196.69L138.34,61.66a8,8,0,0,1,11.32-11.32l72,72A8,8,0,0,1,221.66,133.66Z"],"x":["M205.66,194.34a8,8,0,0,1-11.32,11.32L128,139.31,61.66,205.66a8,8,0,0,1-11.32-11.32L116.69,128,50.34,61.66A8,8,0,0,1,61.66,50.34L128,116.69l66.34-66.35a8,8,0,0,1,11.32,11.32L139.31,128Z"],"question":["M140,180a12,12,0,1,1-12-12A12,12,0,0,1,140,180ZM128,72c-22.06,0-40,16.15-40,36v4a8,8,0,0,0,16,0v-4c0-11,10.77-20,24-20s24,9,24,20-10.77,20-24,20a8,8,0,0,0-8,8v8a8,8,0,0,0,16,0v-.72c18.24-3.35,32-17.9,32-35.28C168,88.15,150.06,72,128,72Zm104,56A104,104,0,1,1,128,24,104.11,104.11,0,0,1,232,128Zm-16,0a88,88,0,1,0-88,88A88.1,88.1,0,0,0,216,128Z"],"users":["M117.25,157.92a60,60,0,1,0-66.5,0A95.83,95.83,0,0,0,3.53,195.63a8,8,0,1,0,13.4,8.74,80,80,0,0,1,134.14,0,8,8,0,0,0,13.4-8.74A95.83,95.83,0,0,0,117.25,157.92ZM40,108a44,44,0,1,1,44,44A44.05,44.05,0,0,1,40,108Zm210.14,98.7a8,8,0,0,1-11.07-2.33A79.83,79.83,0,0,0,172,168a8,8,0,0,1,0-16,44,44,0,1,0-16.34-84.87,8,8,0,1,1-5.94-14.85,60,60,0,0,1,55.53,105.64,95.83,95.83,0,0,1,47.22,37.71A8,8,0,0,1,250.14,206.7Z"],"list":["M224,128a8,8,0,0,1-8,8H40a8,8,0,0,1,0-16H216A8,8,0,0,1,224,128ZM40,72H216a8,8,0,0,0,0-16H40a8,8,0,0,0,0,16ZM216,184H40a8,8,0,0,0,0,16H216a8,8,0,0,0,0-16Z"],"book-open":["M232,48H160a40,40,0,0,0-32,16A40,40,0,0,0,96,48H24a8,8,0,0,0-8,8V200a8,8,0,0,0,8,8H96a24,24,0,0,1,24,24,8,8,0,0,0,16,0,24,24,0,0,1,24-24h72a8,8,0,0,0,8-8V56A8,8,0,0,0,232,48ZM96,192H32V64H96a24,24,0,0,1,24,24V200A39.81,39.81,0,0,0,96,192Zm128,0H160a39.81,39.81,0,0,0-24,8V88a24,24,0,0,1,24-24h64Z"],"magnifying-glass":["M229.66,218.34l-50.07-50.06a88.11,88.11,0,1,0-11.31,11.31l50.06,50.07a8,8,0,0,0,11.32-11.32ZM40,112a72,72,0,1,1,72,72A72.08,72.08,0,0,1,40,112Z"]};
function visualIcon(name){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
 svg.setAttribute('viewBox','0 0 256 256');svg.setAttribute('aria-hidden','true');svg.classList.add('tc-icon');
 for(const d of iconPaths[name]||[]){
  const p=document.createElementNS(ns,'path');p.setAttribute('d',d);svg.append(p);
 }
 return svg;
}
function iconLabel(el,name){el.prepend(visualIcon(name));return el;}
function layoutIcon(key){return visualIcon(key==='two'?'squares-four':key==='three'?'grid-nine':'list');}
let shelfMode=findCollection('').length?'collection':'all';
function library(){
 document.title='Turn Card · Game shelf';
 const intro=node('section',null,'intro');
 intro.classList.add('night-intro');
 const heading=node('div',null,'intro-title'),aids=data.games.length,owned=findCollection('').length;
 heading.append(node('h1','My games'),node('p',aids+' player aids'+(owned?' · '+owned+' in your collection':''),'intro-sub'));intro.append(heading);
 const form=node('form',null,'shelf-search');form.setAttribute('role','search');
 const input=node('input');input.type='search';input.placeholder='Search games or tags';input.value=shelfQuery;
 input.maxLength=100;input.setAttribute('aria-label','Search games');input.setAttribute('autocomplete','off');
 input.setAttribute('enterkeyhint','search');input.setAttribute('spellcheck','false');
 const clear=button('Clear',()=>{input.value='';renderResults();input.focus()},'utility clear-search');
 form.append(input,clear);form.hidden=!shelfQuery;
 const searchBtn=iconLabel(button(null,()=>{form.hidden=!form.hidden;searchBtn.setAttribute('aria-expanded',String(!form.hidden));if(!form.hidden)input.focus();},'night-search-trigger'),'magnifying-glass');
 searchBtn.setAttribute('aria-label','Search games');searchBtn.setAttribute('aria-expanded',String(!form.hidden));
 const addBtn=iconLabel(link(null,'#add','night-search-trigger night-add-trigger'),'plus');addBtn.setAttribute('aria-label','Add a game');addBtn.title='Add a game';
 const introTools=node('div',null,'intro-tools');introTools.append(addBtn,searchBtn);intro.append(introTools);
 const shelves=node('div',null,'night-shelf-tabs');shelves.setAttribute('role','group');shelves.setAttribute('aria-label','Game shelf filter');
 for(const [key,label] of (findCollection('').length?[['collection','Collection'],['all','Player aids'],['played','Recently played']]:[['all','All games'],['played','Recently played']])){
  const tab=button(label,()=>{shelfMode=key;for(const b of shelves.children)b.setAttribute('aria-pressed',String(b.dataset.filter===key));renderResults();},'night-shelf-tab');
  tab.dataset.filter=key;tab.setAttribute('aria-pressed',String(shelfMode===key));shelves.append(tab);
 }
 const count=node('p',null,'shelf-count');count.setAttribute('role','status');
 const list=node('div',null,'games');list.dataset.layout=shelfLayout;
 const toolbar=node('div',null,'shelf-toolbar'), picker=node('div',null,'shelf-views');
 picker.setAttribute('role','group');picker.setAttribute('aria-label','Shelf layout');
 for(const [key,label] of shelfLayouts){
  const choice=button(null,()=>{
   shelfLayout=key;list.dataset.layout=key;
   try{localStorage.setItem(shelfLayoutKey,key);}catch{}
   for(const b of picker.children)b.setAttribute('aria-pressed',String(b.dataset.layout===key));
  },'shelf-view');
  choice.dataset.layout=key;choice.setAttribute('aria-label',label);choice.setAttribute('aria-pressed',String(key===shelfLayout));
  choice.title=label;choice.append(layoutIcon(key));picker.append(choice);
 }
 const controls=node('div',null,'shelf-view-tools');controls.append(node('span','View','shelf-view-label'),picker);
 toolbar.append(count,controls);let matches=[];
 const totals=new Map(), lastPlayed=new Map();
 const quick=node('section',null,'night-quick-shelf');
 let home=null;
 const backupRow=node('p',null,'shelf-backup');
 backupRow.append(node('span','Plays are stored only on this device.'),button('Back up plays',e=>openBackup(e.currentTarget),'utility'));
 try{for(const play of getPlays()){
  totals.set(play.game,1+(totals.get(play.game)||0));
  if(!lastPlayed.has(play.game)||lastPlayed.get(play.game)<play.date)lastPlayed.set(play.game,play.date);
 }}catch{}
 function renderResults(){
  shelfQuery=input.value;
  matches=shelfMode==='collection'?findCollection(shelfQuery):findGames(shelfQuery);
  controls.hidden=shelfMode==='collection';
  if(shelfMode==='played')matches=matches.filter(g=>lastPlayed.has(g.id)).sort((a,b)=>lastPlayed.get(b.id).localeCompare(lastPlayed.get(a.id)));
  quick.hidden=true;
  if(home)home.hidden=!!shelfQuery.trim();
  allHead.hidden=!!shelfQuery.trim();
  clear.hidden=!shelfQuery;
  count.textContent=(shelfQuery.trim()?'Results: ':'')+matches.length+(matches.length===1?' game':' games');
  const fragment=document.createDocumentFragment();
  if(!matches.length){
   const empty=node('div',null,'shelf-empty');
   if(shelfMode==='played'&&!shelfQuery.trim()){
    const restore=button('Restore from a backup',e=>openBackup(e.currentTarget),'utility');
    empty.append(node('h2','No plays yet'),node('p','Games appear here after you log a play.'),restore);
   }
   else{
    const q=shelfQuery.trim();
    empty.append(node('h2','No matching games'),node('p','Try a title or tag, or add it if it’s a game you just got.'));
    empty.append(iconLabel(link(q?'Add “'+q.slice(0,40)+'” as a new game':'Add a game','#add/'+encodeURIComponent(q.slice(0,60)),'primary'),'plus'));
   }
   fragment.append(empty);
  }
  for(const g of matches){
   if(shelfMode==='collection'){
    const existing=data.games.find(x=>x.id===g.guide);
    const row=existing?link(null,sectionURL(existing,'choose'),'shelf-row collection-row'):node('article',null,'shelf-row collection-row');
    const cover=coverFrame(g.art?g:existing,'shelf-row-cover collection-mark cover-frame');
    const body=node('span',null,'shelf-row-body');body.append(node('span',g.name,'shelf-row-title'));
    const sub=g.edition?g.edition+' · ':'';
    const stat=statsFor(g),primary=stat&&shelfStats(stat);
    body.append(node('span',sub+(existing?'Player aid available':g.accessory?'Accessory · use base-game rules':g.expansion?'Expansion · recorded':'In collection · no aid yet')+(stat?.age&&!stat.ageBasis?' · '+stat.age:''),'shelf-row-meta'));
    if(primary)body.append(primary);
    if(stat?.tags.length)body.append(statTags(stat,3));
    row.append(cover,body);
    if(existing&&!stat){const arrow=node('span','›','shelf-row-arrow');arrow.setAttribute('aria-hidden','true');row.append(arrow);}
    if(stat){const entry=node('div',null,'collection-bgg-entry');entry.append(row,statTrigger(g,stat,true));fragment.append(entry);}
    else fragment.append(row);
    continue;
   }
   const row=link(null,sectionURL(g,'choose'),'shelf-row');
   const cover=coverFrame(g,'shelf-row-cover cover-frame');
   const body=node('span',null,'shelf-row-body'), title=node('span',g.name,'shelf-row-title');
   const n=g.counts, played=totals.get(g.id)||0;
   const players=n.length===1?countText(n[0]):n[0]+'–'+n[n.length-1]+' players';
   const stat=statsFor(g),primary=stat&&shelfStats(stat);
   const meta=node('span',players+(stat?.age&&!stat.ageBasis?' · '+stat.age:''),'shelf-row-meta'), details=node('span',null,'shelf-row-details');
   const date=lastPlayed.get(g.id);
   if(g.edition)details.append(node('span',g.edition));
   if(played&&date){
    const formatted=new Intl.DateTimeFormat('en-PH',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(new Date(date+'T00:00:00Z'));
    details.append(node('span',played+(played===1?' play':' plays')+' · Last played '+formatted));
   }else details.append(node('span','No plays logged'));
   const arrow=node('span','›','shelf-row-arrow');arrow.setAttribute('aria-hidden','true');
   body.append(title,meta);if(primary)body.append(primary);body.append(details);row.append(cover,body,arrow);fragment.append(row);
  }
  list.classList.toggle('collection-list',shelfMode==='collection');
  list.replaceChildren(fragment);
  backupRow.hidden=shelfMode!=='played'||!matches.length;
 }
 input.addEventListener('input',renderResults);input.addEventListener('search',renderResults);
 form.addEventListener('submit',event=>{event.preventDefault();if(matches.length===1){const item=shelfMode==='collection'?data.games.find(g=>g.id===matches[0].guide):matches[0];if(item){input.blur();go(sectionURL(item,'choose'));}}});
 try{
  const id=localStorage.getItem('turncard.last-guide.v1'),g=data.games.find(q=>q.id===id),n=g&&lastTableSize(g);
  if(g&&n){
   const k=link(null,sectionURL(g,'turn',n),'night-quick-link');const img=art(g);img.alt='';
   const label=node('span',null,'night-quick-label');label.append(node('strong',g.name),node('small','Turn rules · '+countText(n)));
   k.append(img,label,visualIcon('list-checks'));quick.append(node('h2','Quick access'),k);
  }
 }catch{}
 home=homeRows(lastPlayed);
 const allHead=node('h2','All games','home-all-title');
 const credit=node('footer',null,'built-by');
 for(const tone of ['dark','light']){const img=node('img');img.src='siocowiz-'+tone+'.webp';img.alt='Built by siocowiz';img.width=720;img.height=110;img.className='built-by-'+tone;credit.append(img);}
 app.append(intro,form,home,allHead,shelves,toolbar,list,backupRow,quick,credit);
 renderResults();
}
function featureCarousel(picks,stats){
 const wrap=node('section',null,'feature');wrap.setAttribute('aria-label','Featured games');wrap.setAttribute('aria-roledescription','carousel');
 const track=node('ul',null,'feature-track');track.setAttribute('role','list');
 const info=node('div',null,'feature-info'),eyebrow=node('span',null,'feature-eyebrow'),title=node('strong',null,'feature-title'),meta=node('span',null,'feature-meta');
 const open=link('Open','#','feature-go');open.prepend(visualIcon('book-open'));
 info.setAttribute('aria-live','polite');info.append(eyebrow,title,meta,open);
 const dots=node('div',null,'feature-dots');dots.setAttribute('aria-hidden','true');
 const slides=picks.map((p,i)=>{
  const li=node('li',null,'feature-slide'),a=link(null,p.url||sectionURL(p.g,'choose'),'feature-card');
  a.setAttribute('aria-label',p.g.name);a.append(coverFrame(p.g,'cover-frame feature-cover'));
  a.addEventListener('click',e=>{if(i!==current){e.preventDefault();centre(i,true);}});
  li.append(a);track.append(li);dots.append(node('span',null,'feature-dot'));return li;
 });
 const describe=p=>{
  const c=p.g.counts,s=stats(p.g),bits=[c.length===1?countText(c[0]):c[0]+'–'+c[c.length-1]+' players'];
  if(s.time)bits.push(s.time);if(Number(s.weight)>0)bits.push('Weight '+Number(s.weight).toFixed(1));
  return bits.join(' · ');
 };
 let current=-1,frame=0;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function centre(i,smooth){const li=slides[i];if(!li)return;track.scrollTo({left:li.offsetLeft+li.offsetWidth/2-track.clientWidth/2,behavior:smooth&&!reduce?'smooth':'auto'});}
 function select(i){
  if(i===current)return;current=i;const p=picks[i];
  info.classList.remove('is-in');void info.offsetWidth;info.classList.add('is-in');
  eyebrow.textContent=p.kind;title.textContent=p.g.name;meta.textContent=describe(p);
  open.href=p.url||sectionURL(p.g,'choose');open.setAttribute('aria-label','Open '+p.g.name);
  slides.forEach((li,k)=>{li.classList.toggle('is-current',k===i);li.firstChild.tabIndex=k===i?0:-1;dots.children[k].classList.toggle('on',k===i);});
 }
 function paint(){
  frame=0;const mid=track.scrollLeft+track.clientWidth/2;let best=0,bestD=Infinity;
  slides.forEach((li,k)=>{
   const w=li.offsetWidth||1,d=(li.offsetLeft+w/2-mid)/w,a=Math.min(Math.abs(d),2);
   if(Math.abs(d)<bestD){bestD=Math.abs(d);best=k;}
   const s=1-Math.min(a,1)*.2-Math.max(a-1,0)*.08,ry=Math.max(-1,Math.min(1,d))*-24;
   const cd=Math.max(-2,Math.min(2,d));
   li.style.transform='translateX('+(-cd*14).toFixed(2)+'%) perspective(900px) translateZ('+(-a*40).toFixed(1)+'px) rotateY('+ry.toFixed(2)+'deg) scale('+s.toFixed(3)+')';
   li.style.opacity=String((1-Math.min(a,1.6)*.32).toFixed(3));li.style.zIndex=String(10-Math.round(a*3));
  });
  select(best);
 }
 track.addEventListener('scroll',()=>{if(!frame)frame=requestAnimationFrame(paint);},{passive:true});
 if(window.ResizeObserver)new ResizeObserver(()=>{if(!frame)frame=requestAnimationFrame(paint);}).observe(track);
 wrap.append(track,info,dots);
 requestAnimationFrame(()=>{centre(0,false);paint();});
 return wrap;
}
function homeRows(lastPlayed){
 const home=node('div',null,'home-rows'),stats=g=>statsFor(g)||{};
 const byScore=(a,b)=>(Number(stats(b).score)||0)-(Number(stats(a).score)||0)||a.name.localeCompare(b.name);
 const raw=g=>rawStats(g)||{};
 // Featured: a swipeable cover carousel. Continue first, then recent plays, then top picks.
 try{
  const picks=[],seen=new Set(),add=(g,kind,url)=>{if(g&&!seen.has(g.id)&&picks.length<10){seen.add(g.id);picks.push({g,kind,url});}};
  let lastId=null;try{lastId=localStorage.getItem('turncard.last-guide.v1');}catch{}
  const last=data.games.find(q=>q.id===lastId),ln=last&&lastTableSize(last);
  if(last&&ln)add(last,'Continue · Turn rules · '+countText(ln),sectionURL(last,'turn',ln));
  for(const g of data.games.filter(g=>lastPlayed.has(g.id)).sort((a,b)=>lastPlayed.get(b.id).localeCompare(lastPlayed.get(a.id))))add(g,'Recently played');
  for(const g of [...data.games].sort(byScore))add(g,'Top rated');
  if(picks.length>=3)home.append(featureCarousel(picks,stats));
 }catch{}
 const rows=[
  ['Added by you',data.games.filter(g=>g.mine).sort((a,b)=>a.name.localeCompare(b.name)),true],
  ['Recently played',data.games.filter(g=>lastPlayed.has(g.id)).sort((a,b)=>lastPlayed.get(b.id).localeCompare(lastPlayed.get(a.id)))],
  ['Made for two',data.games.filter(g=>g.counts.length&&Math.max(...g.counts)===2).sort(byScore)],
  ['30 minutes or less',data.games.filter(g=>integer(raw(g).maxMinutes,1440)&&raw(g).maxMinutes<=30).sort(byScore)],
  ['Big groups · 5+ players',data.games.filter(g=>Math.max(...g.counts)>=5).sort(byScore)],
  ['Play together · Co-op',data.games.filter(g=>stats(g).tags?.includes('Co-op')).sort(byScore)],
  ['Easy to teach',data.games.filter(g=>Number(stats(g).weight)>0&&Number(stats(g).weight)<1.8).sort(byScore)],
  ['Solo',data.games.filter(g=>g.counts.includes(1)).sort(byScore)],
  ['Heavier games',data.games.filter(g=>Number(stats(g).weight)>=2.8).sort(byScore)],
 ];
 for(const [title,games,always] of rows){
  if(games.length<(always?1:2))continue;
  const section=node('section',null,'home-row'),head=node('h2',null,'home-row-title'),list=node('ul',null,'home-row-list');
  head.append(document.createTextNode(title),node('span',String(games.length),'home-row-count'));
  section.setAttribute('aria-label',title);list.setAttribute('role','list');
  for(const g of games.slice(0,24)){
   const item=node('li'),a=link(null,sectionURL(g,'choose'),'home-card');a.setAttribute('aria-label',g.name);
   const n=g.counts;
   a.append(coverFrame(g),node('span',g.name,'home-card-title'),node('span',n.length===1?countText(n[0]):n[0]+'–'+n[n.length-1]+' players','home-card-meta'));
   item.append(a);list.append(item);
  }
  section.append(head,list);home.append(section);
 }
 const add=link(null,'#add','home-add');
 const addText=node('span',null,'home-add-text');addText.append(node('strong','Got a new game?'),node('span','Add it with a box photo and your own setup and turn notes.','home-add-sub'));
 const plus=node('span',null,'home-add-icon');plus.append(visualIcon('plus'));
 add.append(plus,addText);home.append(add);
 return home;
}

// Add or edit a game of your own. Everything stays on this device (and in your backup file).
let pendingCover=null;
window.TurnCardCoverPicked=url=>{if(pendingCover)pendingCover(url);return true;};
function shrinkPhoto(file){
 return new Promise((resolve,reject)=>{
  const url=URL.createObjectURL(file),img=new Image();
  img.onload=()=>{
   const k=Math.min(1,720/Math.max(img.naturalWidth,img.naturalHeight)),c=document.createElement('canvas');
   c.width=Math.max(1,Math.round(img.naturalWidth*k));c.height=Math.max(1,Math.round(img.naturalHeight*k));
   c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);
   let out=c.toDataURL('image/webp',.78);if(!out.startsWith('data:image/webp'))out=c.toDataURL('image/jpeg',.8);
   resolve(out);
  };
  img.onerror=()=>{URL.revokeObjectURL(url);reject(Error('That file is not a picture Turn Card can open.'));};
  img.src=url;
 });
}
function openAiKey(done){
 const d=node('dialog',null,'bgg-dialog ai-key-dialog');d.setAttribute('aria-labelledby','ai-key-title');
 const head=node('header',null,'bgg-dialog-head'),title=node('div'),h=node('h2','Venice API key');h.id='ai-key-title';
 title.append(node('p','Draft with AI','bgg-eyebrow'),h);head.append(title,button('Close',()=>d.close(),'utility'));
 const input=node('input');input.type='password';input.autocomplete='off';input.spellcheck=false;input.placeholder='Paste your key';input.setAttribute('aria-label','Venice API key');
 const err=node('p',null,'form-error');err.hidden=true;
 const save=button('Save key',()=>{
  if(native.saveAiKey(input.value)){d.close();toast('Venice key saved on this phone.');done&&done();}
  else{err.textContent='That doesn’t look like a Venice API key.';err.hidden=false;}
 },'primary');
 const body=node('div',null,'ai-key-body');
 body.append(node('p','Create a key at venice.ai under Settings → API. Each draft uses a little of your Venice credit, usually about 1 US cent.','local-note'),
  node('p','The key stays in Turn Card’s private storage on this phone. It is only sent to Venice, and only when you tap Draft. It is not in backups.','local-note'),
  (()=>{const l=node('label',null,'field');l.append(node('span','Key','field-label'),input);return l;})(),err,save);
 d.append(head,body);d.addEventListener('close',()=>d.remove(),{once:true});document.body.append(d);d.showModal();input.focus();
}
function pickPhoto(take){
 pendingCover=take;
 if(native&&typeof native.pickCover==='function'){native.pickCover();return;}
 const input=node('input');input.type='file';input.accept='image/*';
 input.addEventListener('change',async()=>{const f=input.files?.[0];if(!f)return;try{take(await shrinkPhoto(f));}catch(e){toast(e.message);}});
 input.click();
}
function creditText(g){return g.ownCover?'Box photo: your own, saved on this phone. '+(g.credit||''):g.credit;}
function changeCover(g){
 pickPhoto(url=>{
  if(typeof url!=='string'||!/^data:image\/(?:webp|jpeg|png);base64,/.test(url)){toast('That picture could not be used.');return;}
  try{myGames.setCover(localStorage,g.id,url);mergeMine();render(false);toast('Box photo changed. It’s saved on this phone.');}catch(e){toast(e.message);}
 });
}
function resetCover(g){
 try{myGames.setCover(localStorage,g.id,null);mergeMine();render(false);toast('Back to the original box photo.');}catch(e){toast(e.message);}
}
function gameForm(record,prefill=''){
 const editing=!!record,r=record||{name:prefill.slice(0,60),min:2,max:4,minutes:'',edition:'',source:'',art:'',teach:'',setup:'',turn:'',finish:'',rulings:''};
 const top=node('div',null,'game-tools');
 top.append(link(editing?'Back':'All games',editing?'#'+r.id+'/choose':'#','back'));
 const shell=node('section',null,'panel add-game'),head=node('div',null,'panel-head');
 head.append(node('p',editing?'YOUR GAME':'NEW GAME','eyebrow'),node('h2',editing?'Edit '+r.name:'Add a game'));
 const intro=node('p','Saved only on this phone. It shows on your shelf, works with Log play and History, and is included when you back up plays.','add-game-note');
 const formEl=node('form',null,'add-game-form');formEl.noValidate=true;
 const field=(label,input,hint)=>{const l=node('label',null,'field');l.append(node('span',label,'field-label'),input);if(hint)l.append(node('span',hint,'field-hint'));return l;};
 // Box photo
 let art=r.art||'';
 const photo=node('div',null,'add-photo'),preview=node('span',null,'cover-frame add-photo-frame');
 const pick=button('Choose box photo',()=>choosePhoto(),'utility add-photo-pick');
 const drop=button('Remove photo',()=>{art='';paint();},'utility add-photo-remove');
 function paint(){
  preview.replaceChildren();preview.classList.toggle('no-cover',!art);preview.style.backgroundColor='';
  if(art){const img=node('img');img.alt='Box photo preview';img.src=art;img.addEventListener('load',()=>{const c=edgeColor(img);if(c)preview.style.backgroundColor=c;},{once:true});preview.append(img);}
  else preview.append(visualIcon('cards'));
  pick.textContent=art?'Change photo':'Choose box photo';drop.hidden=!art;
 }
 function take(url){
  if(typeof url!=='string'||!/^data:image\/(?:webp|jpeg|png);base64,/.test(url)){toast('That picture could not be used.');return;}
  if(url.length>330000){toast('That picture is too large. Try another one.');return;}
  art=url;paint();
 }
 function choosePhoto(){pickPhoto(take);}
 const photoText=node('div',null,'add-photo-text');
 photoText.append(node('strong','Box photo'),node('span','Use a straight-on photo of the box front. Optional.','field-hint'),pick,drop);
 photo.append(preview,photoText);paint();
 // Basics
 const name=node('input');name.type='text';name.maxLength=60;name.required=true;name.value=r.name||'';name.autocomplete='off';name.name='name';
 const edition=node('input');edition.type='text';edition.maxLength=60;edition.value=r.edition||'';edition.placeholder='e.g. 2nd edition, publisher';edition.name='edition';
 const sel=(v,label)=>{const x=node('select');x.setAttribute('aria-label',label);for(let n=1;n<=12;n++){const o=node('option',String(n));o.value=String(n);x.append(o);}x.value=String(v);return x;};
 const min=sel(r.min,'Fewest players'),max=sel(r.max,'Most players');
 const players=node('div',null,'add-players');players.append(min,node('span','to','add-to'),max);
 const minutes=node('input');minutes.type='number';minutes.inputMode='numeric';minutes.min='1';minutes.max='1440';minutes.placeholder='e.g. 45';minutes.value=r.minutes??'';
 const source=node('input');source.type='url';source.inputMode='url';source.placeholder='https://';source.value=r.source||'';source.maxLength=400;
 const basics=node('div',null,'add-basics');
 basics.append(field('Name',name),field('Edition',edition,'Optional'),field('Players',players),field('Play time (minutes)',minutes,'Optional'),field('Rulebook link',source,'Optional. A link to the publisher’s rulebook.'));
 // Player aid text
 const guideBox=node('fieldset',null,'add-guide');guideBox.append(node('legend','Player aid'));
 guideBox.append(node('p','One step per line. Start a line with a short title and a colon to make it bold, like “Deal cards: Give everyone 5.” Leave any section empty and fill it in later.','field-hint'));
 const areas={};
 let aiDraft=!!r.aiDraft,aiNotes=r.aiNotes||'';
 const aiNote=node('p',null,'ai-flag');aiNote.hidden=!aiDraft;
 const showFlag=()=>{aiNote.hidden=!aiDraft;aiNote.textContent='AI draft. Check every step against the rulebook before you play.'+(aiNotes?' Not confirmed: '+aiNotes:'');};showFlag();
 if(native&&typeof native.aiDraft==='function')guideBox.append(aiPanel());
 guideBox.append(aiNote);
 function aiPanel(){
  const box=node('details',null,'ai-panel'),sum=node('summary');sum.append(node('strong','Draft it with AI'),node('span','Venice writes a first version for you to check.','field-hint'));box.append(sum);
  const rules=node('textarea');rules.rows=5;rules.maxLength=200000;rules.placeholder='Paste the rulebook text here (recommended). Without it, Venice searches the web, which is less reliable.';
  const status=node('p',null,'ai-status');status.setAttribute('role','status');
  const keyRow=node('p',null,'ai-key');
  const go=button('Draft player aid',()=>start(),'primary ai-go');
  function keyState(){
   keyRow.replaceChildren();const has=native.hasAiKey();
   keyRow.append(node('span',has?'Venice key saved on this phone.':'Add your Venice API key to use this.'),button(has?'Change':'Add key',()=>openAiKey(keyState),'utility'));
   if(has)keyRow.append(button('Remove',()=>{native.forgetAiKey();keyState();toast('Venice key removed.');},'utility'));
   go.disabled=!has;
  }
  function start(){
   if(!name.value.trim()){status.textContent='Enter the game’s name first.';name.focus();return;}
   if(Number(min.value)>Number(max.value)){status.textContent='Check the player count.';return;}
   const filled=Object.values(areas).some(t=>t.value.trim());
   if(filled&&!confirm('Replace what you already wrote with the AI draft?'))return;
   const ok=native.aiDraft(JSON.stringify({name:name.value.trim(),edition:edition.value.trim(),min:Number(min.value),max:Number(max.value),rules:rules.value}));
   if(!ok){status.textContent='Could not start. Check your Venice key and try again.';return;}
   go.disabled=true;go.textContent='Drafting… (about 30 seconds)';status.textContent=rules.value.trim()?'Reading your rulebook text…':'Searching the web for the rules…';
   window.TurnCardAiResult=raw=>{
    window.TurnCardAiResult=null;go.textContent='Draft player aid';keyState();
    let reply;try{reply=JSON.parse(raw);}catch{reply={ok:false,error:'The draft could not be read.'};}
    if(!reply.ok||!reply.draft){status.textContent=reply.error||'No draft this time. Try again.';return;}
    const d=reply.draft,pick=k=>Array.isArray(d[k])?d[k].filter(x=>typeof x==='string').map(x=>x.replace(/\s+/g,' ').trim()).filter(Boolean).slice(0,40):[];
    let n=0;for(const [k] of tabs){const rows=pick(k);if(rows.length){areas[k].value=rows.join('\n');n++;}}
    if(!n){status.textContent='The draft came back empty. Try pasting the rulebook text.';return;}
    aiDraft=true;aiNotes=pick('unsure').join(' ').slice(0,2000);showFlag();
    status.textContent='Draft ready. Read it through, fix anything wrong, then save.';
    aiNote.scrollIntoView({block:'center',behavior:'smooth'});
   };
  }
  keyState();
  box.append(field('Rulebook text',rules),keyRow,go,status);return box;
 }
 const hints={teach:'What the game is about and how to win, in a few lines.',setup:'Each setup step on its own line. You can tick them off while setting up.',turn:'What you do on your turn.',finish:'When the game ends and how scoring works.',rulings:'Questions that come up, like “Can I pass? Yes, once per round.”'};
 for(const [key,label] of tabs){const t=node('textarea');t.rows=key==='setup'?6:4;t.maxLength=12000;t.value=r[key]||'';t.placeholder=hints[key];areas[key]=t;guideBox.append(field(label,t));}
 const error=node('p',null,'form-error');error.setAttribute('role','alert');error.hidden=true;
 const actions=node('div',null,'log-submit add-actions');
 const save=node('button',editing?'Save changes':'Add game','primary');save.type='submit';actions.append(save);
 const removeRow=node('div',null,'add-remove-row');removeRow.hidden=!editing;
 if(editing){
  removeRow.append(button('Remove this game',()=>{
   let count=0;try{count=plays.history(getPlays(),r.id).length;}catch{}
   if(!confirm('Remove '+r.name+' from this device?'+(count?' Its '+count+(count===1?' logged play stays':' logged plays stay')+' in storage but won’t be shown.':'')))return;
   try{myGames.remove(localStorage,r.id);mergeMine();toast(r.name+' was removed.');go('#');}catch(e){toast(e.message);}
  },'utility danger add-remove'));
 }
 formEl.addEventListener('submit',e=>{
  e.preventDefault();error.hidden=true;
  const raw={id:editing?r.id:undefined,added:r.added,aiDraft,aiNotes,name:name.value,edition:edition.value,min:Number(min.value),max:Number(max.value),minutes:minutes.value.trim(),source:source.value.trim(),art};
  for(const k in areas)raw[k]=areas[k].value;
  try{
   const saved=myGames.save(localStorage,raw,new Set(packGames.map(g=>g.id)));mergeMine();
   toast(editing?'Saved.':saved.name+' was added.');go('#'+saved.id+'/choose');
  }catch(err){error.textContent=err.message;error.hidden=false;error.scrollIntoView({block:'center',behavior:'smooth'});}
 });
 formEl.append(photo,basics,guideBox,error,actions,removeRow);
 shell.append(head,intro,formEl);app.append(top,shell);
 if(!editing&&!prefill)name.focus({preventScroll:true});
}
function gameTop(g,gameCount,reference=false){
 const top=node('div',null,'game-tools');
 top.append(link('All games','#','back'));
 if(gameCount){
  const change=link(countText(gameCount)+' ▾',sectionURL(g,'choose'),'utility change-count');
  change.setAttribute('aria-label','Change player count: '+countText(gameCount));top.append(change);
 }
 const title=node('section',null,'game-title '+g.hue+(reference?' reference-title':''));
 const meta=node('div',null,'game-meta');meta.append(node('p',g.edition,'eyebrow'),official(g));
 if(!reference)title.append(meta);title.append(node('h1',g.name));
 app.append(top,title);
}
const tableSizeKey=g=>'turncard.table-size.v1.'+g.id;
function lastTableSize(g){
 try{const n=Number(localStorage.getItem(tableSizeKey(g)));return g.counts.includes(n)?n:null;}catch{return null;}
}
function noteTable(g,n){
 try{localStorage.setItem(tableSizeKey(g),String(n));localStorage.setItem('turncard.last-guide.v1',g.id);}catch{}
}
let rulesSheet=null;
function closeRulesSheet(){
 if(!rulesSheet?.open)return false;rulesSheet.close();return true;
}
window.TurnCardCloseRulesSheet=()=>closeStatsSheet()||closeRulesSheet()||closeBackupSheet();
function openRulesSheet(g,n,opener){
 const modal=node('dialog',null,'night-rules-sheet');rulesSheet=modal;
 modal.setAttribute('aria-label','Quick rulings for '+g.name);
 const head=node('header',null,'night-sheet-head');
 const close=iconLabel(button(null,()=>modal.close(),'night-circle'),'x');close.setAttribute('aria-label','Close rulings');
 const ctx=node('label',g.name+' · Players ','night-sheet-context');
 const size=node('select');size.setAttribute('aria-label','Rulings player count');
 for(const num of g.counts){const o=node('option',countText(num));o.value=String(num);size.append(o);}
 size.value=String(n);ctx.append(size);
 head.append(node('span',null,'sheet-handle'),node('h2','Quick rulings'),close,ctx);
 const inner=node('div',null,'night-sheet-content rulings');
 const redraw=()=>{inner.replaceChildren();renderSection(g,'rulings',Number(size.value),inner);
 const refs=node('details',null,'reference-links');
 refs.append(node('summary','Rulebook & sources'),official(g));
 const pages=rulePageLinks(g,rows(g,'rulings',Number(size.value)).map(entry=>entry[2]));
 if(pages.children.length)refs.append(pages);
 inner.append(refs);};
 size.addEventListener('change',redraw);redraw();modal.append(head,inner);
 modal.addEventListener('close',()=>{if(rulesSheet===modal)rulesSheet=null;modal.remove();opener.focus();},{once:true});
 document.body.append(modal);modal.showModal();close.focus();
}
function choose(g){
 const hero=node('div',null,'night-hero'), artbox=node('div',null,'night-hero-artbox');if(g.art){const glow=art(g);glow.alt='';glow.className='night-hero-backdrop';glow.setAttribute('aria-hidden','true');const cover=art(g);cover.classList.add('night-hero-image');artbox.append(glow,cover);}else{artbox.classList.add('without-cover');}hero.append(artbox);
 const back=iconLabel(link(null,'#','night-circle night-back'),'arrow-left');back.setAttribute('aria-label','All games');
 const menu=node('details',null,'night-hero-menu'), dots=node('summary',null,'night-circle');
 dots.setAttribute('aria-label','Game options');dots.append(visualIcon('dots-three'));
 const opts=node('div',null,'night-menu-items');
 opts.append(iconLabel(button('Color palette',e=>{menu.open=false;openPalette(dots);},'night-menu-option'),'palette'));
 opts.append(button(update.textContent,()=>{menu.open=false;update.click()},'night-menu-option'));
 opts.append(iconLabel(button('Back up plays',()=>{menu.open=false;openBackup(dots);},'night-menu-option'),'clipboard-text'));
 if(g.mine)opts.prepend(iconLabel(link('Edit this game',sectionURL(g,'edit-game'),'night-menu-option'),'list'));
 else{
  if(g.ownCover)opts.prepend(button('Use the original box photo',()=>{menu.open=false;resetCover(g);},'night-menu-option'));
  opts.prepend(iconLabel(button('Change box photo',()=>{menu.open=false;changeCover(g);},'night-menu-option'),'cards'));
 }
 menu.append(dots,opts);hero.append(back,menu);
 const card=node('section',null,'night-game-card');
 const header=node('header',null,'night-game-head');header.append(node('h1',g.name));
 const badges=node('div',null,'night-badges');
 const parts=g.edition==='Libellud base game'?['Base game','Libellud']:[g.edition];
 for(const part of parts)badges.append(node('span',part));
 const ageStats=statsFor(g);if(ageStats?.age&&!ageStats.ageBasis)badges.append(node('span',ageStats.age));
 header.append(badges);card.append(header);
 const prior=lastTableSize(g), ns=g.counts;
 let latest;try{latest=plays.history(getPlays(),g.id)[0];}catch{}
 const logCount=plays.defaultCount(g.counts,latest?.players.length);
 const meta=node('div',null,'night-game-meta');
 for(const [glyph,caption,value] of [['users','Players',ns.length===1?countText(ns[0]):ns[0]+'–'+ns[ns.length-1]],g.mine&&g.minutes?['clock-counter-clockwise','Play time',g.minutes+' min']:['clock-counter-clockwise','Last used',prior?countText(prior):'Not yet']]){
  const place=node('div');place.append(iconLabel(node('span',caption,'night-meta-label'),glyph),node('strong',value));meta.append(place);
 }
 const manual=official(g);manual.className='night-rulebook';
 manual.replaceChildren(iconLabel(node('span','Rulebook','night-meta-label'),'book-open'),node('strong',g.source?(g.mine?'Your link':'Publisher'):'Not added'));
 meta.append(manual);card.append(meta);
 if(g.mine){
  const own=node('div',null,'mine-banner');
  own.append(node('span','You added this game. It’s saved on this phone only.'),link('Edit',sectionURL(g,'edit-game'),'utility'));
  card.append(own);
 }
 const bgg=gameStats(g);if(bgg)card.append(bgg);
 const options=node('div',null,'night-player-pick');
 options.append(node('h2','Choose players'));
 const grid=node('div',null,'night-count-grid');grid.classList.toggle('few',ns.length<4);
 for(const n of g.counts){
  const a=link(n===1?'Solo':String(n),sectionURL(g,'teach',n),'night-count');
  a.setAttribute('aria-label',countText(n));if(prior===n)a.classList.add('last-used');
  a.addEventListener('click',()=>noteTable(g,n));grid.append(a);
 }
 options.append(grid);card.append(options);
 const actions=node('div',null,'night-game-actions');
 const rule=iconLabel(button('Rulings',()=>openRulesSheet(g,prior||logCount,rule),'night-text-action'),'question');
 actions.append(iconLabel(link('Log play',sectionURL(g,'log',logCount),'night-text-action'),'clipboard-text'),
  iconLabel(link('History',sectionURL(g,'history',logCount),'night-text-action'),'clock-counter-clockwise'),rule);
 card.append(actions);
 if(prior){
  const jump=iconLabel(link(null,sectionURL(g,'turn',prior),'night-primary'),'list-checks');
  jump.append(node('strong','Open turn rules'),node('span',countText(prior),'night-primary-count'),visualIcon('arrow-right'));
  const dock=node('div',null,'night-game-dock');dock.append(jump);card.append(dock);
 }
 card.append(node('p',creditText(g),'footer game-identity-credit'));app.append(hero,card);
}
function rows(g,tab,n){
 const opts=g.byCount?.[n], replacements=opts?.[tab];
 const result=g[tab].map((row,i)=>replacements?.[i]||row);
 if(tab==='rulings'&&opts?.extra)result.push(...opts.extra);
 return result;
}
async function copy(g,tab,n){
 const url=(native?'https://turn-card.devotedbuttercup32.chatgpt.site/':location.origin+'/')+sectionURL(g,tab,n);
 try{await navigator.clipboard.writeText(url);toast('Copied. Only people with access can open it.');}
 catch{const f=node('input');f.value=url;f.readOnly=true;f.setAttribute('aria-label','Guide link');document.querySelector('.reference-links .sources').append(f);f.focus();f.select();toast('Copy the selected guide link.');}
}
let activePicture=null;
function closePicture(){
 if(!activePicture)return false;
 const p=activePicture;activePicture=null;document.body.classList.remove('photo-open');
 if(typeof p.modal.close==='function'&&p.modal.open)p.modal.close();
 p.modal.remove();if(p.opener?.isConnected)p.opener.focus();return true;
}
window.TurnCardCloseVisual=closePicture;
function enlargePicture(frame){
 closePicture();
 const opener=document.activeElement,modal=node('dialog',null,'picture-dialog');
 modal.setAttribute('aria-label',frame.label);modal.setAttribute('aria-modal','true');
 const header=node('div',null,'picture-head'),controls=node('div',null,'picture-controls');
 const tray=node('div',null,'picture-tray');tray.tabIndex=0;tray.setAttribute('aria-label','Image viewing area');
 const im=node('img');im.src=frame.src;im.alt=frame.alt;tray.append(im);
 const zoom=button('Zoom in',()=>{
  const enlarged=tray.classList.toggle('zoomed');
  zoom.textContent=enlarged?'Fit to screen':'Zoom in';
  tray.scrollLeft=0;tray.scrollTop=0;
 },'utility');
 const close=button('Close',closePicture,'utility');
 controls.append(zoom,close);header.append(node('h2',frame.label),controls);
 modal.append(header,tray);
 modal.addEventListener('cancel',event=>{event.preventDefault();closePicture()});
 modal.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();closePicture()}});
 document.body.append(modal);activePicture={modal,opener};document.body.classList.add('photo-open');
 if(typeof modal.showModal==='function')modal.showModal();else modal.setAttribute('open','');
 close.focus();
}
function showPicture(g,card){
 const detail=node('div',null,'visual inline-visual');
 detail.append(node('h4',card.heading,'visual-title'));
 const photos=node('div',null,'visual-photos'+(card.images.length>1?' strip':''));
 for(const frame of card.images){
  const f=node('figure');const img=node('img');img.src=frame.src;img.alt=frame.alt;
  const preview=button(null,()=>enlargePicture(frame),'picture-preview');
  preview.setAttribute('aria-label','Enlarge '+frame.label);preview.append(img);
  img.addEventListener('error',()=>preview.replaceWith(official(g,card.page)));
  f.append(preview,node('figcaption',frame.label));photos.append(f);
 }
 const copy=node('div',null,'visual-copy');copy.append(node('p',card.caption),node('p',card.credit,'photo-credit'));
 detail.append(photos,copy);return detail;
}
// Layout only: the guide's words are unchanged; counts and amounts are made easier to spot.
const numberWords='one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty';
const numberPattern=new RegExp('(?<![\\p{L}\\p{N}])(?:[+-]?\\d+(?:[.,]\\d+)?(?:\\s?[–-]\\s?\\d+)?(?:\\s?%)?|(?:'+numberWords+'))(?![\\p{L}\\p{N}])','giu');
function emphasize(text,words=false){
 const out=document.createDocumentFragment(),value=String(text??'');let last=0;
 for(const m of value.matchAll(numberPattern)){
  if(!words&&!/\d/.test(m[0]))continue;
  out.append(value.slice(last,m.index),node('strong',m[0],'num'));last=m.index+m[0].length;
 }
 out.append(value.slice(last));return out;
}
// A detail written as short lines (one idea each) shows as a bulleted list. A ruling's opening "Yes." or "No." becomes a badge.
function prose(text,words=false,answer=false){
 const lines=String(text??'').split('\n').map(x=>x.trim()).filter(Boolean),out=document.createDocumentFragment();
 if(answer&&lines.length){
  const m=lines[0].match(/^(Yes|No)\.\s*(.*)$/);
  if(m){const tag=node('span',m[1],'answer-tag '+m[1].toLowerCase());out.append(tag);if(m[2])lines[0]=m[2];else lines.shift();}
 }
 if(lines.length===1){const p=node('p');p.append(emphasize(lines[0],words));out.append(p);}
 else if(lines.length){
  const list=node('ul',null,'points');
  for(const line of lines){const li=node('li');li.append(emphasize(line,words));list.append(li);}
  out.append(list);
 }
 return out;
}
function pageChip(g,page){
 if(!page)return null;
 const label='Rulebook p. '+String(page).replace(/^PDF\s+/i,'');
 if(!g.source||g.mine)return node('span',label,'page-chip');
 return external(label,ruleTarget(g,page).href,'page-chip');
}
const checklistKey=(g,n)=>'turncard.setup-done.v1.'+g.id+'.'+n;
function readChecklist(g,n){try{const v=JSON.parse(sessionStorage.getItem(checklistKey(g,n))||'[]');return new Set(Array.isArray(v)?v.filter(Number.isInteger):[]);}catch{return new Set();}}
function saveChecklist(g,n,done){try{sessionStorage.setItem(checklistKey(g,n),JSON.stringify([...done]));}catch{}}
function renderSection(g,tab,n,body){
 const records=rows(g,tab,n), l=node('ol',null,'entries');l.setAttribute('role','list');
 if(!records.length){
  const empty=node('div',null,'section-empty');
  empty.append(node('p',g.mine?'Nothing written here yet.':'No entries for this section.'));
  if(g.mine)empty.append(link('Add '+(tabs.find(t=>t[0]===tab)?.[1]||'steps').toLowerCase(),sectionURL(g,'edit-game'),'primary'));
  body.append(empty);return;
 }
 function addEntry(i,expanded=false){
  const [title,text,page]=records[i], row=node('li',null,'entry'), words=node('div',null,'entry-body');
  let mark=node('span',tab==='rulings'?'?':String(i+1),'marker');mark.setAttribute('aria-hidden','true');
  if(tab==='setup'){
   mark=button(String(i+1),()=>{
    if(done.has(i))done.delete(i);else done.add(i);
    saveChecklist(g,n,done);row.classList.toggle('done',done.has(i));mark.setAttribute('aria-pressed',String(done.has(i)));updateProgress();
   },'marker setup-check');
   mark.setAttribute('aria-label','Step '+(i+1)+' done: '+title);mark.setAttribute('aria-pressed',String(done.has(i)));
   row.classList.toggle('done',done.has(i));
  }
  const picture=g.visuals?.[tab+':'+i];
  const fold=tab==='rulings'?node('details',null,'ruling'):null;
  if(fold){fold.append(node('summary',title,'ruling-title'));fold.open=expanded;}
  else words.append(node('h3',title));
  words.append(prose(text,tab==='setup',tab==='rulings'));
  const chip=pageChip(g,page);
  if(g.id==='el-dorado'&&tab==='setup'&&String(page)==='5'&&i===0)words.append(external('Official setup picture',ruleTarget(g,page).href,'rule-page-link'));
  const topFigure=tab==='finish'&&i===0&&g.endQuick;
  if(!topFigure&&picture&&(!picture.only||picture.only.includes(n)))words.append(showPicture(g,picture));
  if(chip)words.append(chip);
  if(fold){fold.append(words);row.append(fold);}else row.append(mark,words);
  l.append(row);
 }
 if(tab==='rulings'){
  if(g.officialCorrections?.length){
   const panel=node('details',null,'official-corrections');
   panel.append(node('summary','Official rule updates'));
   const list=node('ul');
   for(const note of g.officialCorrections){
    const item=node('li');
    item.append(node('strong',note.status==='applied'?'Already in this guide':'Separate official note'),node('p',note.text),external('Read the official update',note.url));
    list.append(item);
   }
   panel.append(list);body.append(panel);
  }
  const wrap=node('form',null,'rule-search');wrap.setAttribute('role','search');wrap.addEventListener('submit',e=>e.preventDefault());
  const field=node('input');field.type='search';field.placeholder='Search rulings';field.setAttribute('aria-label','Search rulings');field.setAttribute('autocomplete','off');
  field.setAttribute('enterkeyhint','search');field.maxLength=100;
  const clear=button('Clear',()=>{field.value='';draw();field.focus()});
  const count=node('p',null,'rule-results');count.setAttribute('role','status');const find=window.TurnCardSearch.createRulings(records,g.rulingAliases);
  function draw(){
   const q=field.value.trim(),hits=find(q);l.replaceChildren();clear.hidden=!q;
   count.textContent=q?hits.length+(hits.length===1?' match':' matches'):'Tap a question to see the answer.';
   if(!hits.length){
    const e=node('li',null,'no-rules');e.append(node('strong','No matching rulings'),node('p','Try a card name or one word, or open the official manual.'));l.append(e);
   }else for(const i of hits)addEntry(i,!!q&&i===hits[0]);
  }
  field.addEventListener('input',draw);field.addEventListener('search',draw);
  wrap.append(field,clear);body.append(wrap,count,l);draw();return;
 }
 const done=tab==='setup'?readChecklist(g,n):null;
 let updateProgress=()=>{};
 if(tab==='setup'){
  const bar=node('div',null,'setup-progress'),label=node('p',null,'setup-progress-text'),meter=node('span',null,'setup-meter'),fill=node('span');
  label.setAttribute('role','status');meter.setAttribute('aria-hidden','true');meter.append(fill);
  const reset=button('Reset',()=>{done.clear();saveChecklist(g,n,done);for(const li of l.children){li.classList.remove('done');li.querySelector('.setup-check')?.setAttribute('aria-pressed','false');}updateProgress();},'utility setup-reset');
  updateProgress=()=>{const total=records.length,count=[...done].filter(i=>i<total).length;
   label.textContent=count===total?'All set. Ready to play!':count?count+' of '+total+' steps done':'Tap a number to tick off each step';
   fill.style.width=(total?count/total*100:0)+'%';reset.hidden=!count;bar.classList.toggle('complete',count===total);};
  bar.append(label,meter,reset);body.append(bar);updateProgress();
 }
 if(tab==='setup'){
  const nums=node('dl',null,'setup-numbers');
  for(const [label,value] of g.setupQuick?.[n]||g.setupQuick?.base||[]){
   const block=node('div');block.append(node('dt',label),node('dd',value));nums.append(block);
  }
  if(nums.children.length)body.append(nums);
 }
 if(tab==='finish'&&g.endQuick){
  const quick=node('div',null,'end-quick');
  for(const [title,value] of g.endQuick[n]||g.endQuick.base){
   const card=node('div',null,'end-answer');card.append(node('h3',title),prose(value));quick.append(card);
  }
  body.append(quick);
  if(g.scoreAtGlance){
   const chart=node('table',null,'score-reference'),rowsBody=node('tbody');
   chart.append(node('caption','Scoring at a glance'));
   for(const [item,rule] of g.scoreAtGlance){
    const tr=node('tr');const th=node('th',item);th.scope='row';tr.append(th,node('td',rule));rowsBody.append(tr);
   }
   chart.append(rowsBody);body.append(chart);
  }
  const finishPic=g.visuals?.['finish:0'];
  if(finishPic){const art=node('div',null,'finish-picture');art.append(showPicture(g,finishPic));body.append(art);}
  const more=node('details',null,'finish-more');
  more.append(node('summary','Full end-game rules'),l);body.append(more);
 }else body.append(l);
 for(let i=0;i<records.length;i++)addEntry(i);
 if(tab==='turn'&&g.workedExample){
  const ex=g.workedExample,box=node('details',null,'worked-example');
  box.append(node('summary','See an example'));
  const inner=node('div',null,'worked-example-content'),list=node('ol');
  inner.append(node('h3',ex.title));
  if(ex.only?.length)inner.append(node('p',ex.only.map(countText).join(' / ')+' example','worked-example-note'));
  for(const step of ex.steps){const li=node('li');li.append(emphasize(step));list.append(li);}
  inner.append(list);
  if(ex.page){const chip=pageChip(g,ex.page);if(chip)inner.append(chip);}
  box.append(inner);body.insertBefore(box,l);
 }
}
function guide(g,tab,n){
 gameTop(g,n,true);
 const stat=statsFor(g);
 if(stat){
  // Stats sit in the top row beside the player count, not on a row of their own.
  const tools=app.querySelector('.game-tools'),end=node('div',null,'game-tools-end');
  end.append(statTrigger(g,stat,true));const count=tools.querySelector('.change-count');if(count)end.append(count);tools.append(end);
 }
 const layout=node('div',null,'layout player-aid'), nav=node('nav',null,'sections');nav.setAttribute('aria-label','Guide sections');
 for(const [k,label] of tabs){
  const a=link(label,sectionURL(g,k,n),'section');
  a.dataset.card=k;if(k===tab)a.setAttribute('aria-current','page');
  nav.append(a);
 }
 const body=node('section',null,'panel '+tab+' '+g.hue),head=node('div',null,'panel-head');
 head.append(node('h2',tabs.find(t=>t[0]===tab)[2]));
 const count=rows(g,tab,n).length,who=countText(n);
 const sub={teach:count+' points to say out loud',setup:count+(count===1?' step':' steps')+' for '+who.toLowerCase(),turn:count+(count===1?' step':' steps')+', in order',finish:'When it ends and who wins',rulings:count+(count===1?' question':' questions')}[tab];
 if(count&&sub)head.append(node('p',sub,'panel-sub'));
 body.append(head);
 if(g.aiDraft){const flag=node('p','AI draft: check against the rulebook.','ai-flag guide-ai-flag');body.append(flag);}
 renderSection(g,tab,n,body);
 const supporting=node('div',null,'guide-foot');
 if(tab==='teach')supporting.append(link('Go to setup',sectionURL(g,'setup',n),'primary'));
 if(tab==='finish')supporting.append(link('Log play',sectionURL(g,'log',n),'primary'));
 const resources=node('details',null,'reference-links'), sources=node('div',null,'sources');
 resources.append(node('summary','Rulebook & sources'),sources);
 const pages=rulePageLinks(g,[...rows(g,tab,n).map(entry=>entry[2]),tab==='turn'?g.workedExample?.page:null]);
 if(pages.children.length)resources.append(pages);
 sources.append(official(g));if(!g.mine)sources.append(button('Copy link',()=>copy(g,tab,n)));
 if(g.mine)sources.append(link('Edit this game',sectionURL(g,'edit-game'),'utility'));
 if(g.faq)sources.append(external('More rules and references',g.faq));
 if(g.forum)sources.append(external('BGG rules forum',g.forum));
 const wrap=node('div',null,'panel-wrap');wrap.append(body,supporting,resources,node('p',creditText(g),'footer'));
 layout.append(nav,wrap);app.append(layout);
}
function playHistory(g,n){
 gameTop(g,n);
 const shell=node('section',null,'panel play-panel'), head=node('div',null,'panel-head');
 head.append(node('p','ON THIS DEVICE','eyebrow'),node('h2','Play history'));shell.append(head);
 const box=node('div',null,'play-content');let all=[];
 try{all=plays.history(getPlays(),g.id);}catch(e){box.append(node('p',e.message,'form-error'));}
 const actions=node('div',null,'history-actions');
 actions.append(node('strong',all.length+(all.length===1?' play':' plays')),link('Log play',sectionURL(g,'log',n),'primary'));box.append(actions);
 if(!all.length)box.append(node('p','No plays recorded yet.','empty-note'));
 if(all.length>1){
  const {players:tally,best}=plays.summary(all),wins=node('section',null,'play-entry play-tally'),list=node('ul',null,'score-list');
  list.setAttribute('role','list');
  wins.append(node('h3','Wins'));
  for(const person of tally){
   const row=node('li');
   row.append(node('span',person.name),node('span',person.wins+(person.wins===1?' win':' wins'),'result-score'),node('span','of '+person.plays,'tally-plays'));
   list.append(row);
  }
  wins.append(list);
  if(best){
   const when=new Intl.DateTimeFormat('en-PH',{year:'numeric',month:'short',day:'numeric',timeZone:'UTC'}).format(new Date(best.date+'T00:00:00Z'));
   wins.append(node('p','Best score: '+best.score+' · '+best.name+' · '+when,'local-note'));
  }
  box.append(wins);
 }
 const rows=node('div',null,'play-list');
 for(const play of all){
  const card=node('article',null,'play-entry'), h=node('div',null,'play-entry-head');
  const date=new Date(play.date+'T12:00:00');const when=new Intl.DateTimeFormat('en-PH',{year:'numeric',month:'short',day:'numeric'}).format(date);
  h.append(node('h3',when),link('Edit',sectionURL(g,'log',n)+'/'+play.id,'utility'));card.append(h);
  const players=node('ul',null,'score-list');players.setAttribute('role','list');
  for(const person of play.players){
   const row=node('li');row.append(node('span',person.name),node('span',person.score==null?'':String(person.score),'result-score'));
   if(person.winner)row.append(node('span',play.players.filter(x=>x.winner).length>1?'Tied winner':'Winner','winner'));
   players.append(row);
  }
  card.append(players);rows.append(card);
 }
 const keep=node('p',null,'local-note history-backup');
 keep.append(document.createTextNode('Dates, names, and scores are stored only on this device. '),button('Back up plays',e=>openBackup(e.currentTarget),'utility'));
 box.append(rows,keep);shell.append(box);
 app.append(shell,link('Back to the guide',sectionURL(g,'finish',n),'back'));
}
function logPlay(g,n,edit){
 gameTop(g,0);
 const shell=node('section',null,'panel play-panel log-panel'), head=node('div',null,'panel-head');
 head.append(node('p','THIS GAME','eyebrow'),node('h2',edit?'Edit play':'Log a play'));shell.append(head);
 const box=node('div',null,'play-content');
 let history=[];try{history=getPlays();}catch(e){box.append(node('p',e.message,'form-error'));shell.append(box);app.append(shell);return;}
 const old=edit?history.find(p=>p.id===edit&&p.game===g.id):null;
 if(edit&&!old){box.append(node('p','I couldn’t find that play.','form-error'),link('Back to history',sectionURL(g,'history',n),'back'));shell.append(box);app.append(shell);return;}
 const form=node('form',null,'play-form');
 const metadata=node('div',null,'play-meta-row');
 const dateLabel=node('label','Date','field');const date=node('input');date.type='date';date.required=true;date.max=plays.day();date.value=old?.date||plays.day();
 dateLabel.append(date);metadata.append(dateLabel);
 let roster=[],rosterIssue='';
 try{roster=plays.readRoster(localStorage,history);}catch(e){rosterIssue=e.message;}
 const initialCount=old?.players.length||n,draft=old?old.players.map(p=>({...p})):plays.lastGroup(history,g.id,roster);
 let activeName=-1;
 const sizeLabel=node('label','Players','field'),size=node('select'),valid=[...new Set([...g.counts,initialCount])].sort((a,b)=>a-b);
 for(const value of valid){const o=node('option',value===1?'1 (solo)':String(value));o.value=String(value);size.append(o);}
 size.value=String(initialCount);sizeLabel.append(size);metadata.append(sizeLabel);form.append(metadata);
 const fields=node('div',null,'players-form'), inputs=[];
 const snapshot=()=>inputs.forEach((p,i)=>{draft[i]={name:p.name.value,score:p.score.value,winner:p.winner.checked};});
 const playCount=()=>Number(size.value);
 const savedBox=node('section',null,'saved-players'), savedTop=node('div',null,'saved-players-head');
 savedTop.append(node('p','Saved players','field-label'));
 savedBox.append(savedTop);
 if(!old&&draft.some(p=>p.name))savedBox.append(node('p','Filled from your last play of this game.','local-note lineup-note'));
 const chips=node('div',null,'recent-chips saved-chips'), notice=node('p',null,'local-note roster-note');notice.setAttribute('role','status');
 savedBox.append(chips,notice);
 const manage=node('details',null,'manage-players');
 manage.append(node('summary','Manage saved players'));
 const addRow=node('div',null,'roster-add'),addLabel=node('label','New player','field'),addName=node('input');
 addName.type='text';addName.maxLength=45;addName.autocomplete='off';addLabel.append(addName);
 const rosterRows=node('div',null,'roster-list'), rosterError=node('p',null,'form-error');rosterError.hidden=true;rosterError.setAttribute('role','alert');
 function showError(text){rosterError.hidden=!text;rosterError.textContent=text||'';}
 function useSaved(name){
  const duplicate=inputs.findIndex(row=>row.name.value.trim().toLowerCase()===name.toLowerCase());
  if(duplicate>=0){notice.textContent=name+' is already in this play.';return;}
  const i=activeName>=0&&inputs[activeName]?activeName:inputs.findIndex(row=>!row.name.value.trim());
  if(i<0){notice.textContent='Tap the name you want to replace, then tap a saved player.';return;}
  const row=inputs[i],replacing=!!row.name.value.trim();
  if(replacing){row.score.value='';row.winner.checked=false;}
  row.name.value=name;activeName=-1;notice.textContent=name+' added.';
 }
 function drawRoster(){
  chips.replaceChildren();rosterRows.replaceChildren();
  if(!roster.length)chips.append(node('p','Names are saved when you log a play. You can also add them now.','local-note'));
  for(const name of roster){
   chips.append(button(name,()=>useSaved(name),'utility recent-chip'));
   const e=node('div',null,'roster-entry'),remove=button('Remove',()=>{
    try{roster=plays.forgetName(localStorage,name,history);drawRoster();showError('');notice.textContent=name+' removed from saved players.';}catch(err){showError(err.message);}
   },'utility delete-play');
   remove.setAttribute('aria-label','Remove saved player '+name);
   e.append(node('span',name),remove);rosterRows.append(e);
  }
 }
 function addPlayer(){
  try{
   roster=plays.saveNames(localStorage,[addName.value],history);
   notice.textContent=addName.value.trim()+' saved.';addName.value='';drawRoster();showError('');
  }catch(e){showError(e.message);}
 }
 addName.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();addPlayer();}});
 addRow.append(addLabel,button('Add name',addPlayer,'utility'));
 manage.append(addRow,rosterRows,node('p','Removing a name here does not change old plays.','local-note'),rosterError);
 savedBox.append(manage);form.append(savedBox);drawRoster();if(rosterIssue)showError(rosterIssue);
 function renderPlayers(){
  fields.replaceChildren();inputs.length=0;
  for(let i=0;i<playCount();i++){
  const row=node('fieldset',null,'player-row'), legend=node('legend','Player '+(i+1));row.append(legend);
  const nameLabel=node('label','Name','field'),name=node('input');name.type='text';name.maxLength=45;name.required=true;name.value=draft[i]?.name||'';name.autocomplete='off';name.addEventListener('focus',()=>{activeName=i;});nameLabel.append(name);
  const scoreLabel=node('label','Final score','field'),score=node('input');score.type='number';score.step='any';score.inputMode='decimal';score.placeholder='Optional';score.value=draft[i]?.score??'';scoreLabel.append(score);
  const winnerLabel=node('label',null,'winner-toggle'),winner=node('input');winner.type='checkbox';winner.checked=!!draft[i]?.winner;winnerLabel.append(winner,node('span','Winner'));
  row.append(nameLabel,scoreLabel,winnerLabel);fields.append(row);inputs.push({name,score,winner});
 }
 }
 size.addEventListener('change',()=>{snapshot();activeName=-1;renderPlayers();});
 renderPlayers();
 const error=node('p',null,'form-error');error.setAttribute('role','alert');error.hidden=true;
 const actions=node('div',null,'log-actions log-submit'),save=node('button','Save play','primary');save.type='submit';
 actions.append(save,link('Cancel',sectionURL(g,'history',n),'utility'));
 const checking=node('div',null,'confirm-delete'),deleteZone=node('div',null,'delete-zone');checking.hidden=true;
 if(old){
  const ask=button('Delete play',()=>{checking.hidden=false;checking.querySelector('button')?.focus()},'utility delete-play');
  const keep=button('Keep play',()=>{checking.hidden=true;ask.focus()});
  const erase=button('Delete from this device',()=>{
   try{plays.remove(localStorage,g.id,old.id);toast('Play deleted.');go(sectionURL(g,'history',n));}catch(e){error.hidden=false;error.textContent=e.message;}
  },'utility delete-play');
  checking.append(node('p','Delete this play from this device?'),keep,erase);
  deleteZone.append(ask,checking);
 }
 form.append(fields,node('p','Select more than one winner for a tie. Scores are optional.','local-note'),error,actions,deleteZone);
 form.addEventListener('submit',e=>{
  e.preventDefault();
  try{
   const record={id:old?.id||(Date.now()+'-'+Math.random().toString(36).slice(2,12)),game:g.id,date:date.value,saved:old?.saved??Date.now(),
    players:inputs.map(p=>({name:p.name.value,score:p.score.value,winner:p.winner.checked}))};
   const logged=plays.put(localStorage,record);
   let message='Play saved.';
   if(!old)try{plays.saveNames(localStorage,logged.players.map(p=>p.name),history);}catch{message='Play saved. Names could not be added to saved players.';}
   toast(message);go(sectionURL(g,'history',plays.defaultCount(g.counts,playCount())));
  }catch(err){error.hidden=false;error.textContent=err.message;}
 });
 box.append(form);shell.append(box);app.append(shell);
}
let backupSheet=null;
function closeBackupSheet(){if(!backupSheet?.open)return false;backupSheet.close();return true;}
function applyRestore(text){
 try{
  const {added,kept,unreadable}=plays.restore(localStorage,text);
  let games={added:0};
  let photos=0;
  try{const file=JSON.parse(text);games=myGames.restore(localStorage,file.games);photos=myGames.restoreCovers(localStorage,file.covers);if(games.added||photos)mergeMine();}catch{}
  let message=added?'Restored '+added+(added===1?' play.':' plays.'):kept?'Nothing new: those plays are already on this device.':'That backup has no plays.';
  if(games.added)message=(added?message+' ':'')+'Restored '+games.added+(games.added===1?' game you added.':' games you added.');
  if(photos)message+=' Restored '+photos+(photos===1?' box photo.':' box photos.');
  if(unreadable)message+=' '+unreadable+(unreadable===1?' play':' plays')+' could not be read.';
  closeBackupSheet();render(false);toast(message);
 }catch(e){toast(e.message);}
}
// Android hands the chosen file's text back here; the browser preview uses a file input.
window.TurnCardRestoreBackup=text=>{applyRestore(text);return true;};
function saveBackup(){
 let text;try{
  text=plays.backup(localStorage);
  const mine=mineList();
  let own={};try{own=myGames.covers(localStorage);}catch{}
  if(mine.length||Object.keys(own).length){const file=JSON.parse(text);if(mine.length)file.games=mine;if(Object.keys(own).length)file.covers=own;text=JSON.stringify(file,null,1);}
  if(text.length>8*1024*1024)throw Error('The backup is too large. Use smaller photos for the games you added.');
 }catch(e){toast(e.message);return;}
 const name='turn-card-plays-'+plays.day()+'.json';
 if(native&&typeof native.saveBackup==='function'){native.saveBackup(text,name);return;}
 const url=URL.createObjectURL(new Blob([text],{type:'application/json'})),a=link(null,url);
 a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);toast('Backup file saved.');
}
function chooseBackup(){
 if(native&&typeof native.restoreBackup==='function'){native.restoreBackup();return;}
 const input=node('input');input.type='file';input.accept='.json,application/json';
 input.addEventListener('change',async()=>{
  const file=input.files?.[0];if(!file)return;
  if(file.size>8*1024*1024){toast('That is not a Turn Card play backup.');return;}
  applyRestore(await file.text());
 });
 input.click();
}
function openBackup(opener){
 if(backupSheet?.open)return;
 const d=node('dialog',null,'bgg-dialog backup-dialog');backupSheet=d;d.setAttribute('aria-labelledby','backup-title');
 const top=node('header',null,'bgg-dialog-head'),title=node('div'),heading=node('h2','Back up plays');heading.id='backup-title';
 title.append(node('p','On this device','bgg-eyebrow'),heading);
 const close=button('Done',()=>d.close(),'utility');top.append(title,close);d.append(top);
 let records=[];
 try{records=getPlays();}catch(e){d.append(node('p',e.message,'form-error'));}
 const games=new Set(records.map(r=>r.game)).size;
 d.append(node('p',records.length?records.length+(records.length===1?' play':' plays')+' from '+games+(games===1?' game':' games')+' are saved on this device.':'No plays are saved on this device yet.','backup-count'));
 const actions=node('div',null,'backup-actions'),save=button('Save backup file',saveBackup,'primary');
 save.disabled=!records.length;
 actions.append(save,button('Restore from file',chooseBackup,'utility'));d.append(actions);
 const ownCount=mineList().length;
 if(ownCount)d.append(node('p','The backup also includes the '+(ownCount===1?'game':ownCount+' games')+' you added, with photos.','backup-count'));
 d.append(node('p','Uninstalling Turn Card or clearing its data deletes your play history. Save a backup file and keep it somewhere private: it contains names, dates and scores.','local-note'),
  node('p','Restoring adds plays that are missing and saved player names. It never changes or deletes plays already on this device.','local-note'));
 d.addEventListener('close',()=>{if(backupSheet===d)backupSheet=null;d.remove();if(opener?.isConnected)opener.focus();},{once:true});
 document.body.append(d);d.showModal();close.focus();
}
function render(scroll=true){
 if(statsSheet?.open)closeStatsSheet();
 if(rulesSheet?.open)closeRulesSheet();
 if(backupSheet?.open)closeBackupSheet();
 const [id,oldTab,count,edit]=location.hash.slice(1).split('/'),g=data.games.find(g=>g.id===id),n=Number(count);
 const raw=oldTab==='drill'?'teach':oldTab;
 const tab=g&&g.counts.includes(n)&&(tabs.some(t=>t[0]===raw)||raw==='log'||raw==='history')?raw:'choose',key=id+'/'+tab+'/'+count+'/'+(edit||'');
 if(key!==previous){closePicture();previous=key;}
 app.replaceChildren();
 if(id==='add'||(g?.mine&&oldTab==='edit-game')){
  document.body.dataset.screen='utility';document.title=(g?'Edit '+g.name:'Add a game')+' · Turn Card';
  gameForm(g?mineList().find(r=>r.id===g.id):null,id==='add'&&oldTab?decodeURIComponent(oldTab):'');
  if(scroll)window.scrollTo(0,0);return;
 }
 document.body.dataset.screen=!g?"shelf":tab==="choose"?"choose":tabs.some(t=>t[0]===tab)?"guide":"utility";
 if(!g)library();else{
  document.title=g.name+' · Turn Card';
  if(tab==='choose')choose(g);
  else if(tab==='history')playHistory(g,n);
  else if(tab==='log')logPlay(g,n,edit);
  else guide(g,tab,n);
 }
 if(scroll)window.scrollTo(0,0);
}
window.addEventListener('hashchange',()=>render());
render(false);
})();
