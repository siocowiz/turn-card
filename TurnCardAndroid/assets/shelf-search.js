((root, make) => {
 const api=make();
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 else root.TurnCardSearch=api;
})(typeof globalThis==='object'?globalThis:this,()=>{
 const stop=new Set(['a','an','the','for','of','and','with']);
 const normal=text=>String(text||'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 const alnum=word=>/^\p{L}+$/u.test(word);
 const words=text=>normal(text).split(' ').filter(Boolean);
 const collator=new Intl.Collator('en',{numeric:true,sensitivity:'base'});
 function close(a,b,max){
  if(Math.abs(a.length-b.length)>max)return false;
  let prior=Array.from({length:b.length+1},(_,i)=>i),older=null;
  for(let i=1;i<=a.length;i++){
   const row=[i];
   for(let j=1;j<=b.length;j++){
    const match=a[i-1]===b[j-1]?0:1;
    let value=Math.min(row[j-1]+1,prior[j]+1,prior[j-1]+match);
    if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])value=Math.min(value,older[j-2]+1);
    row[j]=value;
   }
   older=prior;prior=row;
  }
  return prior[b.length]<=max;
 }
 function tokenMatch(q,t){
  if(q===t)return 7;
  if(t.startsWith(q))return 5;
  if(q.length>=3&&t.includes(q))return 3;
  if(q.length>=4&&alnum(q)&&alnum(t)&&close(q,t,q.length>=7?2:1))return 1;
  return 0;
 }
 function create(games){
  const indexed=games.map(game=>{
   const title=normal(game.name),alias=(Array.isArray(game.searchAliases)?game.searchAliases:[]).map(normal).filter(Boolean),edition=normal(game.edition);
   return {game,title,sort:title.replace(/^(?:the|a|an) /,''),alias,fields:[[words(title),3],[alias.flatMap(words),2],[words(edition),1]]};
  }).sort((a,b)=>collator.compare(a.sort,b.sort)||collator.compare(a.game.edition||'',b.game.edition||'')||String(a.game.id).localeCompare(String(b.game.id)));
  return query=>{
   const phrase=normal(String(query||'').slice(0,100));
   if(!phrase)return indexed.map(x=>x.game);
   const all=words(phrase),unique=[...new Set(all.filter(w=>!stop.has(w)))],q=(unique.length?unique:all).slice(0,10);
   return indexed.map((entry,order)=>{
    let score=0;
    for(const token of q){
     let best=0;
     for(const [list,weight] of entry.fields)for(const word of list){
      const fit=tokenMatch(token,word);
      // Spelling variants only matter after exact or partial title matches.
      if(fit)best=Math.max(best,fit*12+weight);
     }
     if(!best)return null;
     score+=best;
    }
    if(entry.title===phrase||entry.sort===phrase)score+=120;
    else if(entry.title.includes(phrase))score+=48;
    if(entry.alias.includes(phrase))score+=40;
    return {game:entry.game,score,order};
   }).filter(Boolean).sort((a,b)=>b.score-a.score||a.order-b.order).map(x=>x.game);
  };
 }
 function createRulings(rows,aliases={}){
  const find=create(rows.map(([title,answer],i)=>({id:String(i),name:title,edition:answer,searchAliases:[aliases[title]||'']})));
  const filler=new Set(['can','could','do','does','did','i','we','you','my','your','what','how','many','when','why','where','is','are','there','use','using','it','this','that','to','in','at','the','if','a','an','for']);
  return input=>{
   const q=words(input),meaningful=q.filter(w=>!filler.has(w));
   if(!meaningful.length)return rows.map((_,i)=>i);
   return find(meaningful.join(' ')).map(row=>Number(row.id));
  };
 }
 return {create,normal,createRulings};
});
