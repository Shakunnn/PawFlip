const a=require('node:assert/strict'),g=require('./dist/engine.js');
const h=s=>g.flip(s,0), t=s=>g.flip(s,.999);
let s=g.fresh();
a.equal(g.buy(s,0),false);a.equal(g.chance(s),30);
a.equal(g.flip(s,.30).heads,false);a.equal(g.flip(s,.29999).heads,true);a.equal(s.wallet,4);
a.equal(g.bank(s),0);h(s);a.equal(g.pot(s),10);a.equal(g.bank(s),10);a.equal(g.bank(s),0);a.equal(s.wallet,17);a.equal(s.streak,0);
a.equal(g.buy(s,0),true);a.equal(s.wallet,7);a.equal(g.chance(s),35);a.equal(g.buy(s,0),false);
s.wallet=99999;
for(let i=0;i<5;i++){for(;g.price(s,i)!==null;)a.ok(g.buy(s,i));a.equal(g.buy(s,i),false)}
a.equal(g.chance(s),85);a.equal(g.speed(s),300);a.equal(g.tailPay(s),5);a.equal(g.headPay(s),21)
h(s);h(s);a.equal(t(s).blocked,false);a.equal(s.levels[4],1);a.equal(s.streak,0);
h(s);h(s);h(s);a.equal(t(s).blocked,true);a.equal(s.levels[4],0);a.equal(s.streak,3);a.equal(g.pot(s),30);
const saved=JSON.stringify(s); a.deepEqual(g.restore(saved),s);t(s);a.equal(s.streak,0)
const b=s.wallet;
for(let i=0;i<9;i++)h(s);
a.equal(s.wallet,b+9*21+360);a.equal(g.bank(s),0);a.equal(g.flip(s),null);a.equal(s.wins,1);a.deepEqual(g.restore(JSON.stringify(s)),s);
g.resume(s);a.equal(s.streak,0);a.equal(s.wins,1);a.equal(g.chance(s),85)
a.deepEqual(g.restore('{oops'),g.fresh());
let seed=10;const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647};
let results=[];
for(let i=0;i<1000;i++){
 s=g.fresh();
 while(!s.complete&&s.total<5000){
  g.flip(s,rand());
  if(s.complete)break;
  for(const j of [0,1,2,4]){
    if(j===2&&s.levels[j]>=2||j===4&&s.streak<3)continue;
    if(g.buy(s,j))break;
  }
  if(s.streak>=2&&g.chance(s)<55)g.bank(s);
  a.ok(s.wallet>=0&&s.streak<=9&&s.history.length<=60)
 }
 a.ok(s.complete);results.push(s.total);
}
results.sort((a,b)=>a-b);console.log('All checks passed. 1,000 playthroughs. Flip counts [min, P50, P90, max]',[results[0],results[500],results[900],results.at(-1)]);
