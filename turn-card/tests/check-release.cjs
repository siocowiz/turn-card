const fs = require('node:fs');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');
const [apk, previousFixture, expectedAdditions] = process.argv.slice(2);
const prev = JSON.parse(fs.readFileSync(previousFixture));
const unzip = name => execFileSync('unzip', ['-p', apk, name], {maxBuffer:30*1024*1024});
const pack = JSON.parse(unzip('assets/bundled.turncard'));
const payload = Buffer.from(pack.payload, 'base64');
const key = crypto.createPublicKey({key:unzip('assets/content-key.der'),format:'der',type:'spki'});
assert(crypto.verify('sha256',payload,key,Buffer.from(pack.signature,'base64')));
const curr = JSON.parse(payload);
assert.equal(curr.version,prev.version+1);
for(const game of prev.games) assert.deepEqual(curr.games.find(g=>g.id===game.id),game);
assert.equal(curr.collection.length,prev.collection.length);
assert.equal(new Set(curr.collection.map(c=>c.id)).size,curr.collection.length);
assert.equal(curr.games.length-prev.games.length,Number(expectedAdditions));
for(const entry of prev.collection){
 const next=curr.collection.find(e=>e.id===entry.id);
 assert(next);
 const {guide:prevGuide,...p}=entry;
 const {guide:nextGuide,...n}=next;
 assert.deepEqual(p,n,'Unexpected collection metadata change: '+entry.id);
 if(prevGuide) assert.equal(nextGuide,prevGuide);
}
for(const game of curr.games){
 assert(game.workedExample,'No worked example: '+game.id);
 assert(curr.collection.some(c=>c.guide===game.id),'No catalog entry: '+game.id);
}
console.log(JSON.stringify({guides:curr.games.length,collection:curr.collection.length,additions:Number(expectedAdditions),contentSignature:true}));
