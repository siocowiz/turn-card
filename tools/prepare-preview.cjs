const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const base = path.resolve(__dirname, '..');
const assets = path.join(base, 'TurnCardAndroid', 'assets');
const out = path.join(base, 'preview');
const pack = JSON.parse(fs.readFileSync(path.join(assets, 'bundled.turncard'), 'utf8'));
const payload = Buffer.from(pack.payload, 'base64');
const key = crypto.createPublicKey({key: fs.readFileSync(path.join(assets, 'content-key.der')), format:'der', type:'spki'});
if (pack.format !== 'turncard-v1' || !crypto.verify('sha256', payload, key, Buffer.from(pack.signature, 'base64'))) {
  throw new Error('The bundled guide signature did not verify.');
}
const data = JSON.parse(payload);
fs.mkdirSync(out, {recursive:true});
for (const name of fs.readdirSync(assets)) {
  if (name.endsWith('.turncard') || name.endsWith('.der')) continue;
  fs.copyFileSync(path.join(assets, name), path.join(out, name));
}
let guideFile = path.join(out, 'guides.json');
if (!fs.existsSync(guideFile)) fs.writeFileSync(guideFile, JSON.stringify(data, null, 2) + '\n', {flag:'wx'});
else console.log('Preserved existing preview/guides.json; rename it to re-export the bundled baseline.');
console.log(`Preview ready: ${data.games.length} guides, ${data.collection.length} collection entries.`);
