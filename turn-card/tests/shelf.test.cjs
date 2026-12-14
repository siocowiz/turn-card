const assert=require('node:assert/strict'),{test}=require('node:test');
const find=require('../dist/shelf-search.js'),p=require('../dist/plays.js'),{games}=require('../guide-data.cjs');
const ids=rows=>rows.map(x=>x.id);
test('title, edition, accents, partial words, and common typos',()=>{
 const search=find.create(games);
 for(const q of ['el dor','eldorado','La course','ravensbuger','Quest dorado','el dórádo 2023'])assert.equal(search(q)[0]?.id,'el-dorado',q);
 for(const q of ['hramonies','harmoneis','harmon','libellud'])assert.deepEqual(ids(search(q)),['harmonies'],q);
 assert.equal(search('unrelated terms zulu').length,0);
});
test('search matches, ranks and sorts a hundred games',()=>{
 const names=['The Quest for El Dorado','Harmonies','Katamino','Ark Nova','Cascadia','Dune Imperium',
  ...Array.from({length:94},(_,i)=>'Library Game '+String(i+1).padStart(2,'0'))];
 const list=names.map((name,i)=>({name,id:'g'+i,edition:i===3?'Second printing':'Base'})).reverse();
 const search=find.create(list);
 assert.equal(search('').length,100);
 assert.equal(search('game 87')[0].name,'Library Game 87');
 assert.equal(search('Ark printing')[0].name,'Ark Nova');
 assert.equal(search('dune')[0].name,'Dune Imperium');
 assert.deepEqual(search('there are no matches here'),[]);
 assert.equal(search('game 51')[0].name,'Library Game 51');
 assert.ok(search('').findIndex(g=>g.name==='Ark Nova')<search('').findIndex(g=>g.name==='The Quest for El Dorado'));
});
function storage(){const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)}}
const a={id:'abc',game:'harmonies',date:'2024-08-18',saved:10,players:[{name:' Ana ',score:'102',winner:true},{name:'Bo',score:102,winner:true},{name:'Chi',score:'-3.5',winner:false}]};
test('play dates, ties, scores and optional non-scoring games survive a read',()=>{
 const local=storage();p.put(local,a);
 p.put(local,{id:'no-points',game:'el-dorado',date:'2024-08-21',saved:20,players:[{name:'Bo',score:'',winner:true},{name:'Ana',score:null,winner:false}]});
 const rows=p.read(local);
 assert.equal(p.history(rows,'harmonies').length,1);
 assert.deepEqual(p.history(rows,'harmonies')[0].players,[{name:'Ana',score:102,winner:true},{name:'Bo',score:102,winner:true},{name:'Chi',score:-3.5,winner:false}]);
 assert.deepEqual(p.history(rows,'el-dorado')[0].players.map(x=>x.score),[null,null]);
 assert.deepEqual(p.recent(rows),['Bo','Ana','Chi']);
});
test('editing does not double count, deleting is scoped by game',()=>{
 const local=storage();p.put(local,a);p.put(local,{...a,date:'2024-08-19'});
 assert.equal(p.read(local).length,1);assert.equal(p.read(local)[0].date,'2024-08-19');
 p.remove(local,'el-dorado',a.id);assert.equal(p.read(local).length,1);
 p.remove(local,a.game,a.id);assert.equal(p.read(local).length,0);
});
test('reject duplicate names, fabricated dates, and nonnumeric values',()=>{
 assert.throws(()=>p.normalize({...a,date:'2024-02-31'}),/valid date/);
 assert.throws(()=>p.normalize({...a,players:[{name:'Ana'},{name:' ANA '}]}),/different name/);
 assert.throws(()=>p.normalize({...a,players:[{name:'Ana',score:'122 pts'}]}),/number/);
});
test('quick log starts at the last table size or a valid count',()=>{
 assert.equal(p.defaultCount([1,2,3,4],3),3);
 assert.equal(p.defaultCount([1,2,3,4],0),2);
 assert.equal(p.defaultCount([3,4,5],2),3);
 assert.equal(p.defaultCount([1],null),1);
});
test('saved players migrate from history and remain after a play is deleted',()=>{
 const local=storage();p.put(local,a);
 assert.deepEqual(p.readRoster(local,p.read(local)),['Ana','Bo','Chi']);
 p.remove(local,a.game,a.id);
 assert.deepEqual(p.readRoster(local,p.read(local)),['Ana','Bo','Chi']);
 assert.deepEqual(p.saveNames(local,['  Ana ','Di']),['Ana','Bo','Chi','Di']);
});
test('last group only prefills names for the same game; removed names stay in history',()=>{
 const local=storage();p.put(local,a);
 const more={...a,id:'later',game:'harmonies',date:'2024-08-25',saved:21,players:[{name:'Jo',score:83,winner:true},{name:'Ana',score:66,winner:false}]};
 p.put(local,more);
 p.put(local,{...a,id:'extra',game:'el-dorado',date:'2024-08-26',saved:22});
 const logs=p.read(local), roster=p.readRoster(local,logs);
 assert.deepEqual(p.lastGroup(logs,'harmonies',roster),[{name:'Jo',score:null,winner:false},{name:'Ana',score:null,winner:false}]);
 const active=p.forgetName(local,'jo',logs);
 assert.deepEqual(p.lastGroup(logs,'harmonies',active),[{name:'',score:null,winner:false},{name:'Ana',score:null,winner:false}]);
 assert.equal(p.history(p.read(local),'harmonies')[0].players[0].name,'Jo');
 assert.deepEqual(p.lastGroup(logs,'not-logged',active),[]);
});
test('rule search finds full questions, card names and setup exceptions',()=>{
 const [dorado,harmonies]=games;
 const el=find.createRulings(dorado.rulings,dorado.rulingAliases);
 const ha=find.createRulings(harmonies.rulings,harmonies.rulingAliases);
 assert.match(dorado.rulings[el('Can I use Transmitter when the market is full?')[0]][0],/Transmitter/);
 assert.match(dorado.rulings[el('two explorers')[0]][0],/machete/);
 assert.match(harmonies.rulings[ha('red roof')[0]][0],/red/);
 assert.deepEqual(ha('xyz unrelated nonsense'),[]);
});
test('a stored play dated after today (time-zone change) stays readable and survives other writes',()=>{
 const local=storage(),future=new Date(Date.now()+36*3600*1000).toISOString().slice(0,10);
 local.setItem(p.KEY,JSON.stringify([{...a,id:'ahead',date:future},{id:'odd',game:'harmonies',future:'format'}]));
 assert.equal(p.read(local).length,1);
 assert.throws(()=>p.put(local,{...a,id:'new',date:future}),/no later than today/);
 p.put(local,a);p.remove(local,a.game,a.id);
 const raw=JSON.parse(local.getItem(p.KEY));
 assert.deepEqual(raw.map(r=>r.id),['ahead','odd']);
});
test('win tally counts ties for each winner and finds the best score',()=>{
 const rows=[p.normalize(a),p.normalize({...a,id:'b2',date:'2024-09-01',players:[{name:'ana',score:110,winner:true},{name:'Di',score:'',winner:false}]})];
 const {players,best}=p.summary(rows);
 assert.deepEqual(players,[{name:'Ana',plays:2,wins:2},{name:'Bo',plays:1,wins:1},{name:'Chi',plays:1,wins:0},{name:'Di',plays:1,wins:0}]);
 assert.deepEqual(best,{name:'ana',score:110,date:'2024-09-01'});
 assert.equal(p.summary([]).best,null);
});
test('backup restores into an empty device and merges without overwriting local plays',()=>{
 const phone=storage();p.put(phone,a);p.saveNames(phone,['Zed']);
 const file=p.backup(phone);
 assert.equal(JSON.parse(file).format,'turncard-plays-v1');
 const fresh=storage();
 assert.deepEqual(p.restore(fresh,file),{added:1,kept:0,unreadable:0});
 assert.deepEqual(p.read(fresh),p.read(phone));
 assert.deepEqual(p.readRoster(fresh),['Ana','Bo','Chi','Zed']);
 const other=storage();p.put(other,{...a,date:'2024-08-19'});p.put(other,{...a,id:'mine',date:'2024-08-20'});
 assert.deepEqual(p.restore(other,file),{added:0,kept:1,unreadable:0});
 assert.equal(p.read(other).find(r=>r.id===a.id).date,'2024-08-19');
 assert.equal(p.read(other).length,2);
 assert.deepEqual(p.restore(other,p.backup(other)),{added:0,kept:2,unreadable:0});
});
test('restore rejects files that are not play backups and leaves data alone',()=>{
 const local=storage();p.put(local,a);const before=local.getItem(p.KEY);
 for(const bad of ['','{}','not json',JSON.stringify({format:'turncard-v1',payload:'x'}),JSON.stringify({format:'turncard-plays-v1',plays:'x'})])
  assert.throws(()=>p.restore(local,bad),/not a Turn Card play backup/);
 assert.equal(local.getItem(p.KEY),before);
 const mixed=JSON.stringify({format:'turncard-plays-v1',plays:[{...a,id:'ok2'},{id:'x',game:'y',date:'nope',players:[]}]});
 assert.deepEqual(p.restore(local,mixed),{added:1,kept:0,unreadable:1});
});
