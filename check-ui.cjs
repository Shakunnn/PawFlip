// A DOM-free unit-test harness for the bundled script. No browser or networking.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const file=fs.readFileSync('PawFlip.html','utf-8');
const scripts=[...file.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match=>match[1]);
const ids=[...file.matchAll(/ id="([\w-]+)"/g)].map(match=>match[1]);
assert.equal(new Set(ids).size,ids.length);
assert.equal(scripts.length,3);
let stored;
function fakeDOM(mobile,rolls){
 const registry={},events={},timers=new Map();let tick=0,time=0,anim=0;
 class Element {
   constructor(id){this.id=id;this.children=[];this.data={};this.dataset={};this.classList={
    toggle:(id,cond)=>this.data[id]=cond,contains:id=>!!this.data[id]
   };this.style={};this.textContent='';this.attrs={};this.parentNode={};this.nodes={}}
   setAttribute(k,v){this.attrs[k]=v}
   append(n){if(n.parentNode?.children)n.parentNode.children=n.parentNode.children.filter(v=>v!==n);this.children.push(n);n.parentNode=this}
   get firstElementChild(){return this.children[0]||this.querySelector('i')}
   querySelector(k){return this.nodes[k]||=new Element(k)}
   closest(){return this}
   matches(){return false}
   getBoundingClientRect(){return {left:12,top:13,width:40,height:40}}
   focus(){}
   showModal(){this.open=true}
   close(){this.open=false}
   remove(){}
   addEventListener(e,cb){events[e]=cb}
   animate(){anim++;return {}}
 }
 ids.forEach(id=>registry[id]=new Element(id))
 registry.world.data.atMenu=file.includes('id="world" class="atMenu"');
 registry.achievement.hidden=true;
 registry.world.append(registry.achievement);
 const doc=new Element('doc');doc.body=new Element('body');doc.createElement=k=>new Element(k);
 doc.getElementById=k=>{assert.ok(k in registry,k);return registry[k]};
 const math=Object.create(Math);math.random=()=>rolls.shift()??.01;
 const context=vm.createContext({console,Math:math,document:doc,window:new Element('window'),matchMedia:q=>({matches:mobile&&q.includes('860'),addEventListener(){}}),localStorage:{getItem(){return stored},setItem(k,v){stored=v}},
 setTimeout(cb,delay){timers.set(++tick,[time+delay,cb]);return tick},clearTimeout(k){timers.delete(k)},clearInterval(){},setInterval(){return 1}});
 scripts.forEach(script=>vm.runInContext(script,context));
 function advance(n=750){
   let end=time+n;
   while(true){
     let entry=[...timers].filter(([id,[t,fn]])=>t<=end).sort((a,b)=>a[1][0]-b[1][0])[0]
     if(!entry)break;
     const [id,[t,f]]=entry;time=t;timers.delete(id);f();
   }time=end
 }
 const keydown=code=>events.keydown({key:code,code,target:doc,preventDefault(){}});
 const keyup=code=>events.keyup({code});
 const action=doKey=>{const b=new Element('btn');b.dataset.do=doKey;registry.dialog.onclick({target:b})};
 return {r:registry,advance,keydown,keyup,action};
}
let {r,advance,keydown,keyup,action}=fakeDOM(false,[.10,.02,.98,.99,.02,.05]);
assert.equal(r.world.data.atMenu,true);
assert.equal(r.startLabel.textContent,'开始游戏');
r.menuHelp.onclick();assert.ok(r.dialog.open&&r.content.innerHTML.includes('护盾'));action('close');
r.menuStats.onclick();assert.ok(r.dialog.open&&r.content.innerHTML.includes('成就 · 0 / 5'));action('close');
r.flip.onclick();advance();assert.equal(r.total.textContent,'0');
r.startGame.onclick();assert.equal(r.world.data.atMenu,false);
assert.equal(r.items.children.length,5);
assert.equal(r.progress.children.length,9);
assert.equal(r.wallet.textContent,'0');
r.items.children[0].onclick();assert.equal(r.toast.textContent,'还差 10 枚金币')
r.coin.onclick();advance();assert.equal(r.streak.textContent,'1');
r.flip.onclick();advance();assert.equal(r.streak.textContent,'2');assert.equal(r.collect.hidden,false);
r.collect.onclick();assert.equal(r.wallet.textContent,'16');
assert.ok(r.achievement.innerHTML.includes('见好就收'));assert.ok(r.achievement.innerHTML.includes('主动领取一次连胜奖金'));
assert.equal(r.achievement.hidden,false);assert.ok(!r.dialog.open);
advance(3250);assert.equal(r.achievement.hidden,true);assert.equal(r.streak.textContent,'0');
r.items.children[0].onclick();assert.equal(r.odds.textContent,'35%');assert.equal(r.wallet.textContent,'6');
keydown('Space');advance(1510);keyup('Space');advance()
assert.equal(r.total.textContent,'5');assert.equal(r.streak.textContent,'1');
r.score.onclick();assert.ok(r.dialog.open&&r.content.innerHTML.includes('已达成'));r.close.onclick();assert.ok(!r.dialog.open);
r.help.onclick();assert.ok(r.content.innerHTML.includes('连胜'));action('close');assert.ok(!r.dialog.open);
r.history.onclick();assert.ok(r.content.innerHTML.includes('最近 5 次'));action('close')
r.cat.onclick();assert.equal(JSON.parse(stored).pet,true);
assert.ok(r.achievement.innerHTML.includes('猫的朋友'));
r.home.onclick();assert.ok(r.world.data.atMenu);assert.equal(r.startLabel.textContent,'继续游戏');
r.newGame.onclick();assert.ok(r.dialog.open);action('cancelReset');assert.ok(!r.dialog.open);
assert.equal(JSON.parse(stored).total,5);assert.ok(r.world.data.atMenu);
keydown('Enter');assert.equal(r.world.data.atMenu,false);
keydown('Escape');assert.equal(r.world.data.atMenu,true);
keydown('Space');keyup('Space');advance();assert.equal(r.total.textContent,'5');
assert.equal(r.world.data.atMenu,false)
;({r,advance,keydown,keyup,action}=fakeDOM(true,[]));
assert.equal(r.startLabel.textContent,'继续游戏');assert.equal(r.achievement.hidden,true);
assert.equal(r.saveStreak.textContent,'1');r.startGame.onclick();r.cat.onclick();assert.equal(r.achievement.hidden,true);
assert.equal(r.total.textContent,'5');r.openShop.onclick();assert.equal(r.shopCover.hidden,false);r.shopCover.onclick();assert.equal(r.shopCover.hidden,true);
keydown('Space');advance(1500);assert.ok(r.achievement.innerHTML.includes('崭露头角'));assert.ok(!r.dialog.open);
advance(5000);keyup('Space');assert.ok(r.achievement.innerHTML.includes('九命猫'));assert.equal(r.achievement.parentNode,r.dialogAward);
assert.ok(r.dialog.open&&r.content.innerHTML.includes('九连正面'));assert.equal(r.streak.textContent,'9');
action('close');assert.equal(r.achievement.parentNode,r.world);assert.equal(r.streak.textContent,'0');r.settings.onclick();action('reset');action('erase');
assert.equal(r.wallet.textContent,'0');assert.equal(r.total.textContent,'0');
assert.equal(r.achievement.hidden,true);
r.cat.onclick();assert.ok(r.achievement.innerHTML.includes('猫的朋友'));
r.home.onclick();r.newGame.onclick();action('erase');
assert.ok(!r.world.data.atMenu);assert.ok(!JSON.parse(stored).pet);assert.ok(r.achievement.hidden);
// A prior-format save should not re-award already completed badges.
stored=JSON.stringify({total:40,best:4,heads:16,wallet:60,streak:3,levels:[0,0,0,0,1],history:[1,1,1]});
({r,advance,keydown,keyup,action}=fakeDOM(false,[.99,.93,.05,.04,.01,.09]));
r.startGame.onclick();assert.ok(r.achievement.hidden);
r.flip.onclick();advance();
assert.ok(r.achievement.innerHTML.includes('有惊无险'));assert.equal(r.streak.textContent,'3');
r.collect.onclick();r.cat.onclick();assert.deepEqual(JSON.parse(stored).pending,['bank','friend']);
advance(3200);assert.ok(r.achievement.innerHTML.includes('见好就收'));
advance(3200);assert.ok(r.achievement.innerHTML.includes('猫的朋友'));
advance(3200);assert.equal(r.achievement.hidden,true);assert.deepEqual(JSON.parse(stored).pending,[]);
r.flip.onclick();r.home.onclick();advance();assert.equal(r.world.data.atMenu,true);assert.equal(r.total.textContent,'42');
r.startGame.onclick();r.flip.onclick();advance();r.flip.onclick();advance();r.flip.onclick();advance();
assert.equal(r.streak.textContent,'3');assert.ok(r.achievement.hidden);r.collect.onclick();assert.ok(r.achievement.hidden);
r.home.onclick();r.newGame.onclick();action('erase');r.startGame.onclick();
keydown('Space');advance(1550);keyup('Space');
assert.deepEqual(JSON.parse(stored).pending,['three']);assert.ok(r.achievement.hidden);
// If the user reloads in the middle of a flip, the notification is delivered once.
({r,advance,keydown,keyup,action}=fakeDOM(false,[]));
assert.ok(r.achievement.innerHTML.includes('崭露头角'));advance(3250);
({r,advance,keydown,keyup,action}=fakeDOM(false,[]));
assert.ok(r.achievement.hidden);r.startGame.onclick();
assert.equal(r.streak.textContent,'3');
console.log('Menu, all 5 in-game achievements, queue, win dialog, old saves, reset, and refresh tests passed.')
