const assert = require('node:assert/strict')
const vm = require('node:vm')
const mem = new Map()
const state = {
  saved: new Set(['keep','custom']), games: [{id:'keep',aid:true,counts:[2]}, {id:'add',aid:true,counts:[4]}, {id:'custom',mine:true}],
  localStorage: {getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)},
  db:{notes:{keep:'private'},logs:[1], bookmarks:{keep:{n:2,k:3,points:{3:15},open:{secret:'hidden'}}}},
  native:{wizHub:raw=>{state.raw=raw}},key:'main',uiKey:'ui',uiFields:['bookmarks'],clearTimeout,
  progressTimer:null,protectedSnapshot:false,filters:{},progress(){},apply(){},show(){}
}
vm.runInNewContext(require('fs').readFileSync('web/wizhub.js','utf8'),state)
state.openShelfCopy()
assert.deepEqual(JSON.parse(state.raw).pins,['keep'])
assert.doesNotMatch(state.raw,/custom|hidden|private|logs/)
const incoming={format:'turn-card-shelf-v1',pins:['add','unknown'],bookmarks:{keep:{k:0,n:2},add:{k:7,n:4,points:{7:8}},custom:{k:4,n:2}}}
state.restoreShelf(incoming)
state.restoreShelf(incoming)
assert.equal(state.db.bookmarks.keep.k,3)
assert.equal(state.db.bookmarks.add.points[7],8)
assert.equal(state.saved.size,3)
assert.deepEqual(state.db.logs,[1])
assert.equal(JSON.parse(mem.get('ui')).bookmarks.keep.k,3)
assert.throws(()=>state.restoreShelf({}))
console.log('Private shelf export, merge, repeat restore and filtering passed')
