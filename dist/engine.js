'use strict';
const Game=(()=>{
  const goal=9;
  const items=[
    {name:"幸运草", icon:"luck", levels:[10,25,50,80,120,175,250,350,500,700,950], desc:"正面概率 +5%"},
    {name:"招财钱袋",icon:"bag",levels:[15,40,85,150,250,400],desc:"正面收益 +3"},
    {name:"小鱼干",icon:"fish",levels:[12,35,65,115],desc:"反面收益 +1"},
    {name:"闪电爪",icon:"bolt",levels:[30,70,160,250],desc:"抛掷耗时 -0.1 秒"},
    {name:"月光护盾",icon:"shield",levels:[60],desc:"3 连起抵挡一次反面"}
  ];
  // The achievement screen and notifications use the same permanent milestones.
  const achievements=[
    {id:'three',icon:'star',name:'崭露头角',desc:'连续 3 次正面',earned:s=>s.best>=3},
    {id:'bank',icon:'bag',name:'见好就收',desc:'主动领取一次连胜奖金',earned:s=>s.banked>0},
    {id:'guard',icon:'shield',name:'有惊无险',desc:'用护盾保住连胜',earned:s=>s.saves>0},
    {id:'friend',icon:'heart',name:'猫的朋友',desc:'摸摸屋顶的小猫',earned:s=>s.pet},
    {id:'nine',icon:'trophy',name:'九命猫',desc:'完成 9 连挑战',earned:s=>s.wins>0}
  ];
  function fresh(){
    return {wallet:0,total:0,earned:0,heads:0,streak:0,best:0,levels:[0,0,0,0,0],history:[],last:null,
      wins:0,banked:0,saves:0,pet:false,complete:false,sound:true,music:false,motion:true,pending:[]}
  }
  const chance=s=>30+5*s.levels[0], headPay=s=>3+3*s.levels[1], tailPay=s=>1+s.levels[2],
        speed=s=>700-s.levels[3]*100, pot=s=>5*s.streak*(s.streak-1);
  function restore(str){
    const s=fresh();
    if(!str)return s;
    try{
      const data=JSON.parse(str);
      for(const k of Object.keys(s)){
        if(typeof s[k]==="boolean"&&typeof data[k]==="boolean")s[k]=data[k];
        if(typeof s[k]==="number"&&Number.isSafeInteger(data[k])&&data[k]>=0)s[k]=data[k];
      }
      s.levels=items.map((item,i)=>Math.min(item.levels.length,Math.max(0,Number(data.levels?.[i])|0)));
      s.streak=Math.min(s.streak,goal);s.best=Math.max(s.best,s.streak);
      s.heads=Math.min(s.heads,s.total);
      s.history=Array.isArray(data.history)?data.history.filter(x=>x===0||x===1).slice(-60):[];
      s.last=s.history.at(-1)??null;
      s.complete=s.streak===goal;
      if(Array.isArray(data.pending)){
        s.pending=[...new Set(data.pending)].filter(id=>achievements.some(a=>a.id===id&&a.earned(s)));
      }
    }catch{ return fresh() }
    return s;
  }
  function price(s,i){return items[i].levels[s.levels[i]]??null}
  function buy(s,i){
    if(!items[i]||s.complete)return false;
    const cost=price(s,i);
    if(cost===null||s.wallet<cost)return false;
    s.wallet-=cost;s.levels[i]++;return true;
  }
  function credit(s,n){s.wallet+=n;s.earned+=n}
  function bank(s){
    if(s.complete||s.streak<2)return 0;
    const n=pot(s);credit(s,n);s.streak=0;s.banked+=n;return n;
  }
  function flip(s,roll=Math.random()){
    if(s.complete)return null;
    let heads=roll<chance(s)/100,base=heads?headPay(s):tailPay(s),bonus=0,blocked=false,previous=s.streak;
    s.total++;
    s.last=Number(heads);
    s.history.push(s.last);if(s.history.length>60)s.history.shift();
    if(heads){
      s.heads++;s.streak++;s.best=Math.max(s.streak,s.best);
      if(s.streak===goal){s.complete=true;s.wins++;bonus=pot(s)}
    }else if(s.levels[4]&&s.streak>=3){
      s.levels[4]=0;blocked=true;s.saves++;
    }else{s.streak=0}
    credit(s,base+bonus);
    return {heads,base,bonus,blocked,previous};
  }
  function resume(s){if(s.complete){s.complete=false;s.streak=0}}
  return {fresh,restore,items,goal,achievements,chance,headPay,tailPay,speed,pot,price,buy,bank,flip,resume};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Game;
