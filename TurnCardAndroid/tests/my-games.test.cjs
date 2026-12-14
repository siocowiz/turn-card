/* Logic checks for games added on the device. RUN: node --test tests/my-games.test.cjs */
'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const mine=require('../assets/my-games.js');
const store=()=>{const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};};
const base={name:'Zoo Run',min:2,max:4,minutes:'30',setup:'Deal cards: Give everyone 5.\nShuffle the deck',rulings:'Can I pass? Yes, once per round.'};
test('lines split titles, bullets and rulings',()=>{
 assert.deepEqual(mine.lines('1. Deal cards: Give everyone 5.\n\n- Shuffle the deck','setup'),[['Deal cards','Give everyone 5.',null],['Shuffle the deck','',null]]);
 assert.deepEqual(mine.lines('Can I pass? Yes, once per round.','rulings'),[['Can I pass?','Yes, once per round.',null]]);
 assert.deepEqual(mine.lines('Draft – take one die','turn'),[['Draft','take one die',null]]);
});
test('save, edit, list and remove keep ids stable and separate from guide-pack ids',()=>{
 const s=store();const a=mine.save(s,base,new Set(['zoo-run']));
 assert.match(a.id,/^my-zoo-run-[a-z0-9]{4}$/);
 const g=mine.toGame(mine.list(s)[0]);
 assert.deepEqual(g.counts,[2,3,4]);assert.equal(g.mine,true);assert.equal(g.setup.length,2);assert.equal(g.minutes,30);
 const b=mine.save(s,{...a,name:'Zoo Run Deluxe'});assert.equal(b.id,a.id);assert.equal(mine.list(s).length,1);assert.equal(mine.list(s)[0].name,'Zoo Run Deluxe');
 assert.equal(mine.remove(s,a.id),true);assert.equal(mine.list(s).length,0);
});
test('rejects bad input with plain messages',()=>{
 const s=store();
 assert.throws(()=>mine.save(s,{...base,name:'  '}),/name/);
 assert.throws(()=>mine.save(s,{...base,min:5,max:2}),/player count/);
 assert.throws(()=>mine.save(s,{...base,source:'http://example.com'}),/https/);
 assert.throws(()=>mine.save(s,{...base,art:'javascript:alert(1)'}),/photo/);
 assert.throws(()=>mine.save(s,{...base,minutes:'soon'}),/minutes/);
});
test('restore adds missing games only and ignores junk',()=>{
 const s=store();const a=mine.save(s,base);
 const other=store();const r=mine.restore(other,[a,a,{id:'my-x',name:''},'junk']);
 assert.deepEqual(r,{added:1,kept:1,unreadable:2});
 assert.deepEqual(mine.restore(other,undefined),{added:0,kept:0,unreadable:0});
});
test('a full store fails without losing what is there',()=>{
 const s=store();for(let i=0;i<mine.LIMIT;i++)mine.save(s,{...base,name:'Game '+i});
 assert.throws(()=>mine.save(s,{...base,name:'One more'}),/up to/);
 assert.equal(mine.list(s).length,mine.LIMIT);
 const tight={getItem:()=>null,setItem:()=>{throw Error('QuotaExceededError');}};
 assert.throws(()=>mine.save(tight,base),/no room/);
});
test('box photo overrides: set, replace, reset, limit, restore',()=>{
 const s=store(),url='data:image/webp;base64,AAAA';
 mine.setCover(s,'cascadia',url);assert.deepEqual(mine.covers(s),{cascadia:url});
 assert.throws(()=>mine.setCover(s,'cascadia','https://x/y.png'),/photo/);
 assert.throws(()=>mine.setCover(s,'../x',url),/can’t/);
 mine.setCover(s,'cascadia',null);assert.deepEqual(mine.covers(s),{});
 for(let i=0;i<40;i++)mine.setCover(s,'g'+i,url);
 assert.throws(()=>mine.setCover(s,'one-more',url),/up to 40/);
 const t=store();assert.equal(mine.restoreCovers(t,{a:url,b:'bad','../c':url}),1);assert.equal(mine.restoreCovers(t,null),0);
});
