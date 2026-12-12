'use strict';
(()=>{
  const $=id=>document.getElementById(id), el=(tag,cl)=>{const n=document.createElement(tag);n.className=cl;return n};
  const icon=id=>'<svg class="icon" aria-hidden="true"><use href="#s-'+id+'"/></svg>';
  const txt=(id,val)=>{$(id).textContent=String(val)};
  const num=n=>n>=1e6?(n/1e6).toFixed(1)+'M':n>=1e5?(n/1000).toFixed(1)+'K':String(n);
  const key='pawflip.rooftop.v1';
  const dialog=$('dialog'),world=$('world'),mobile=matchMedia('(max-width:860px)');
  let state,stored=true,busy=false,held=false,replay=false,which='',speakTimer,cashAtLanding=false;
  try{state=Game.restore(localStorage.getItem(key))}catch{state=Game.fresh();stored=false}
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)state.motion=false;
  let inMenu=true,returnAfterToss=false,resetFromMenu=false;
  const seen=new Set(Game.achievements.filter(a=>a.earned(state)).map(a=>a.id));
  const banner=$('achievement');
  let bannerTimer,activeBadge=null;
  function save(){try{localStorage.setItem(key,JSON.stringify(state));stored=true}catch{stored=false}}
  function tell(value){txt('live',value)}
  function notify(value,ms=1500){
    tell(value);clearTimeout(speakTimer);txt('toast',value);$('toast').hidden=false;
    speakTimer=setTimeout(()=>{$('toast').hidden=true},ms)
  }
  let audio,bgmID,beat=0,songBus;
  function unlock(){
    if(!state.sound&&!state.music)return;
    try{
      const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
      if(!audio)audio=new C();
      if(audio.state==='suspended')audio.resume().catch(()=>{});
      music();
    }catch{}
  }
  function tone(hz,t=0,len=.11,vol=.045,type='square',to=0,isMusic=false){
    if(!audio||(!state.sound&&!isMusic)||document.hidden)return;
    const o=audio.createOscillator(),g=audio.createGain(),at=audio.currentTime+t;
    o.type=type;o.frequency.setValueAtTime(hz,at);
    if(to)o.frequency.exponentialRampToValueAtTime(to,at+len);
    g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(vol,at+.009);
    g.gain.exponentialRampToValueAtTime(.0001,at+len);
    o.connect(g);g.connect(isMusic?songBus:audio.destination);
    o.start(at);o.stop(at+len+.02)
  }
  function melody(notes,d=.08){notes.forEach((n,i)=>tone(n,i*d,.19,.048,'triangle'))}
  function music(){
    if(!state.music||document.hidden){
      clearInterval(bgmID);bgmID=undefined;
      if(songBus){songBus.disconnect();songBus=null}
      return;
    }
    if(!audio||bgmID)return;
    songBus=audio.createGain();songBus.connect(audio.destination);
    const bars=[[146.83,220,277.18,329.63,369.99],[123.47,185,220,293.66,369.99],[98,146.83,185,220,293.66],[110,164.81,220,277.18,329.63]];
    function play(){
      const chord=bars[Math.floor(beat/8)%4],k=[0,2,3,4,1,3,2,4][beat%8];
      if(beat%8===0)tone(chord[0]/2,0,2.25,.032,'sine',0,true);
      tone(chord[k],0,1.15,.026,'triangle',0,true);
      if(beat%4===2)tone(chord[3]*2,0,1.4,.012,'sine',0,true);
      beat++;
    }
    play();bgmID=setInterval(play,340)
  }
  document.addEventListener('pointerdown',unlock,{passive:true});
  const dots=[];
  for(let i=0;i<Game.goal;i++){const dot=el('i','');dots.push(dot);$('progress').append(dot)}
  let seed=983;
  function decor(){seed=seed*16807%2147483647;return seed/2147483647}
  for(let i=0;i<56;i++){
    const node=el('i',i%7===0?'bright':'');
    node.style.cssText='left:'+decor()*100+'%;top:'+decor()*51+'%;--sz:'+(i%6===0?3:2)+'px;--t:'+(1.8+decor()*3)+'s;--d:-'+decor()*4+'s';$('stars').append(node)
  }
  [[20,31,7],[15,56,3.5],[72,21,5.5],[81,42,3],[76,63,7.5],[29,74,3.5],[27,18,2.5],[68,77,2.5],[10,45,2.2]].forEach(([x,y,n],i)=>{
    const star=el('i','');star.style.cssText='left:'+x+'%;top:'+y+'%;--s:'+n+'%;--d:-'+(i*.34)+'s';$('twinkles').append(star)
  });
  const rows=Game.items.map((item,i)=>{
    const row=el('button','item');
    row.innerHTML=icon(item.icon)+'<span class="info"><span>'+item.name+'<b></b></span><small></small></span><span class="price"></span>';
    row.onclick=()=>purchase(i);$('items').append(row);
    return {row,lvl:row.querySelector('b'),desc:row.querySelector('small'),price:row.querySelector('.price')};
  });
  const closeShop=el('button','square');
  closeShop.innerHTML=icon('close');closeShop.setAttribute('aria-label','收起商店');
  closeShop.onclick=()=>shop(false);document.querySelector('.shopTitle').append(closeShop);
  closeShop.hidden=!mobile.matches;
  for(let i=0;i<10;i++)$('recent').append(el('span','slot'));
  function display(){
    const s=state;
    txt('wallet',num(s.wallet));txt('mWallet',num(s.wallet));txt('streak',s.streak);
    txt('odds',Game.chance(s)+'%');txt('gain','+'+Game.headPay(s));txt('best',s.best);txt('total',num(s.total));
    $('wallet').parentNode.title='可用金币 '+s.wallet;
    $('progress').setAttribute('aria-valuenow',s.streak);
    dots.forEach((dot,i)=>dot.classList.toggle('lit',i<s.streak));
    $('coin').setAttribute('aria-label',(s.last===null?'猫爪金币':s.last?'正面猫爪':'反面月亮')+'，点击抛掷');
    $('toss').classList.toggle('moon',s.last===0);
    $('rotation').style.transform='rotateX('+(s.last===0?180:0)+'deg)';
    const canBank=s.streak>=2&&!s.complete;
    $('collect').hidden=!canBank;$('hint').hidden=canBank;
    txt('pool','+'+Game.pot(s));
    txt('hint',s.streak===1?'再来 1 次正面，奖金 +10':s.complete?'九连达成！':'连出 2 次正面可领取奖金');
    const info=[
      '当前概率 '+Game.chance(s)+'%','当前正面 +'+Game.headPay(s),'当前反面 +'+Game.tailPay(s),
      '每次 '+(Game.speed(s)/1000).toFixed(1)+' 秒','3 连起自动生效'
    ];
    let available=false;
    Game.items.forEach((item,i)=>{
      const r=rows[i],price=Game.price(s,i),max=price===null,can=!max&&price<=s.wallet;
      const l=s.levels[i];
      r.lvl.textContent=i===4?'':('LV.'+l);
      r.row.classList.toggle('enabled',can);r.row.classList.toggle('owned',max);available=available||can;
      r.desc.textContent=max?info[i]:item.desc;
      r.price.innerHTML=max?(i===4?'已装备':'满级'):icon('coin')+'<b>'+price+'</b>';
      r.row.title=info[i]+(max?'':i===4?'，使用后可再买':'，点击升级');
      r.row.setAttribute('aria-label',item.name+'，'+r.lvl.textContent+' '+r.desc.textContent+'，'+(max?r.price.textContent:price+' 枚金币'));
    });
    $('openShop').classList.toggle('canBuy',available);
    Array.from($('recent').children).forEach((e,i)=>{
      const n=s.history.at(-1-i);
      e.innerHTML=n===undefined?'':icon(n?'coin':'silver');
      e.title=n===undefined?'':(i?'倒数第 '+(i+1)+' 次':'最近一次')+(n?'正面':'反面');
    });
    updateSound();
    world.classList.toggle('still',!s.motion)
  }
  function updateSound(){
    $('sound').innerHTML=icon(state.sound?'audio':'mute');
    $('sound').title=state.sound?'关闭音效':'开启音效';
    $('sound').setAttribute('aria-pressed',String(state.sound));
  }
  // Save unannounced awards with the action. Old saves have no pending items.
  function checkpoint(){
    for(const a of Game.achievements){
      if(!seen.has(a.id)&&a.earned(state)){
        seen.add(a.id);state.pending.push(a.id);
      }
    }
    save()
  }
  function placeBanner(){
    const target=dialog.open?$('dialogAward'):world;
    if(banner.parentNode!==target)target.append(banner)
  }
  function showNextBadge(){
    if(busy||activeBadge||!state.pending.length||document.hidden)return;
    const id=state.pending.shift();
    const a=Game.achievements.find(item=>item.id===id);
    if(!a)return showNextBadge();
    activeBadge=a;save();placeBanner();
    banner.classList.toggle('reveal',state.motion);
    banner.innerHTML='<span class="badgeArt">'+icon(a.icon)+'</span><span class="badgeCopy"><strong><em>成就达成</em>'+a.name+'</strong><small>'+a.desc+'</small></span><i class="life"></i>';
    banner.hidden=false;
    if(state.motion&&banner.animate)banner.animate([
      {opacity:0,transform:'translateY(-12px) scale(.91)'},
      {opacity:1,transform:'translateY(3px) scale(1.04)',offset:.08},
      {opacity:1,transform:'none',offset:.14},
      {opacity:1,transform:'none',offset:.93},
      {opacity:0,transform:'translateY(-7px)'}
    ],{duration:3200,easing:'ease-out'});
    if(a.id!=='nine')melody([659.25,830.61,987.77,1318.51],.092);
    bannerTimer=setTimeout(()=>{clearBanner();showNextBadge()},3200)
  }
  function clearBanner(){
    clearTimeout(bannerTimer);activeBadge=null;banner.hidden=true;banner.innerHTML='';
    world.append(banner)
  }
  function menuInfo(){
    const hasSave=state.total>0||state.pet;
    txt('startLabel',hasSave?'继续游戏':'开始游戏');
    $('menuSave').hidden=!hasSave;
    $('menuPrompt').hidden=hasSave;
    $('newGame').hidden=!hasSave;
    txt('saveCoins',num(state.wallet));txt('saveStreak',state.streak);txt('saveBest',state.best);
  }
  function enterMenu(){
    held=false;replay=false;cashAtLanding=false;
    if(busy){returnAfterToss=true;return}
    if(world.classList.contains('open'))shop(false);
    returnAfterToss=false;inMenu=true;menuInfo();
    world.classList.toggle('atMenu',true);
    $('toast').hidden=true;
    $('startGame').focus({preventScroll:true})
  }
  function begin(){
    if(!inMenu||dialog.open)return;
    unlock();inMenu=false;world.classList.toggle('atMenu',false);
    if(state.complete)show('finish');
    else{
      melody([523,659,784],.074);
      $('flip').focus({preventScroll:true});
      if(!stored)notify('进度无法保存，关闭页面后将丢失',3200);
    }
    showNextBadge()
  }
  function pop(node){
    if(state.motion&&node.animate)node.animate([{scale:'1'},{scale:'1.18',offset:.35},{scale:'1'}],{duration:250})
  }
  function purchase(i){
    if(inMenu||busy||state.complete)return;
    const cost=Game.price(state,i);
    if(cost===null){notify(i===4?'护盾已装备，3 连起自动生效':'已经升到最高级了');return}
    if(!Game.buy(state,i)){tone(160,0,.12,.04,'square',104);notify('还差 '+(cost-state.wallet)+' 枚金币');return}
    save();display();melody([493.88,659.26,987.77]);pop(rows[i].row.firstElementChild);
    notify([ '正面概率升至 '+Game.chance(state)+'%', '正面收益升至 +'+Game.headPay(state), '反面收益升至 +'+Game.tailPay(state),'每次抛掷只需 '+(Game.speed(state)/1000).toFixed(1)+' 秒','已装备月光护盾'][i])
  }
  function cash(){
    if(inMenu||dialog.open||world.classList.contains('open'))return;
    if(busy){held=false;replay=false;cashAtLanding=true;return}
    const gain=Game.bank(state);
    if(!gain)return;
    held=false;checkpoint();display();showNextBadge();melody([523.25,659.26,783.99,1046.5]);pop($('wallet').parentNode);
    notify('奖金 +'+gain+' 已入账，开始新一轮')
  }
  function scatter(container,x,y,many=false){
    if(!state.motion||!container.animate)return;
    for(let i=0;i<(many?62:13);i++){
      const node=el('span','bit'),theta=decor()*Math.PI*2,dx=Math.cos(theta)*(many?395:165)*(decor()*.6+.6),dy=Math.sin(theta)*(many?290:120)-25;
      node.style.background=['#ffdf67','#ffffd7','#ff9d43','#fc8884','#93efff'][i%5];node.style.left=x+'px';node.style.top=y+'px';
      container.append(node);
      const animation=node.animate([{transform:'scale(.2)',opacity:1},{transform:'translate('+dx+'px,'+dy+'px) scale(1)',opacity:1,offset:.64},{transform:'translate('+dx*1.28+'px,'+(dy+88)+'px) scale(.3)',opacity:0}],{duration:(many?1300:550)+decor()*300,easing:'ease-out'});
      animation.onfinish=()=>node.remove()
    }
  }
  function award(r){
    if(r.blocked){notify('护盾生效，保住了 '+state.streak+' 连！');melody([880,659,880])}
    else if(r.heads){
      const n=440*2**(state.streak/12);melody([n,n*1.5,n*2],.053);
      const rect=$('coin').getBoundingClientRect();
      scatter(document.body,rect.left+rect.width/2,rect.top+rect.height/2);
      pop(dots[state.streak-1]);
    }else{
      tone(264,0,.13,.049,'triangle',115);tone(153,.08,.14,.049,'triangle',87);
      if(r.previous>=3)notify('连胜中断，已入账的金币保留',1180)
    }
    const float=$('float');float.innerHTML=icon('coin')+'<b>+'+r.base+'</b>';
    if(float.animate)float.animate([{opacity:1,transform:'translateY(5px)'},{opacity:1,offset:.52},{opacity:0,transform:'translateY('+(state.motion?'-50px':'0')+')'}],{duration:Math.min(830,Game.speed(state)+180)});
    tell((r.heads?'正面':'反面')+'，获得 '+r.base+' 枚金币，当前连胜 '+state.streak);
    pop($('wallet').parentNode)
  }
  function toss(){
    if(inMenu||busy||dialog.open||state.complete||world.classList.contains('open')||document.hidden)return;
    busy=true;
    clearTimeout(speakTimer);$('toast').hidden=true;
    const prev=state.last,period=Game.speed(state),turn=Game.flip(state);
    // Resolve and store one toss at launch so refresh cannot discard a losing outcome.
    checkpoint();
    const from=prev===0?180:0,target=turn.heads?0:180;
    let delta=target-from+1080;
    if(delta>1100)delta-=360;
    if(delta<800)delta+=360;
    tone(410,0,.095,.026,'triangle',1250);
    if(state.motion&&$('rotation').animate){
      const frames=[];
      for(let i=0;i<=36;i++){
        const k=i/36,progress=Math.min(1,k/.90),h=4*progress*(1-progress);
        const up= k<.9?-h*32:Math.sin((k-.9)*Math.PI*10)*3;
        frames.push({transform:'translateY('+up+'%) rotateZ('+(h*9)+'deg) rotateX('+(from+delta*progress)+'deg) scale('+(1+h*.14)+')',offset:k});
      }
      $('rotation').animate(frames,{duration:period,easing:'linear'});
    }
    setTimeout(()=>{
      busy=false;display();award(turn);
      if(state.complete){
        held=false;replay=false;cashAtLanding=false;show('finish');showNextBadge();return
      }
      showNextBadge();
      if(returnAfterToss){enterMenu();return}
      if(cashAtLanding){cashAtLanding=false;cash();return}
      if(held||replay){replay=false;toss()}
    },period)
  }
  function press(){
    if(inMenu||returnAfterToss||dialog.open||world.classList.contains('open'))return;
    unlock();if(busy){replay=true;return}toss()
  }
  function shop(open){
    held=false;replay=false;
    world.classList.toggle('open',open);
    $('shopCover').hidden=!open;
    $('openShop').setAttribute('aria-expanded',String(open));
    closeShop.hidden=!mobile.matches;
    for(const element of [document.querySelector('header'),$('openShop'),$('cat'),$('totals'),$('history'),document.querySelector('.field')])element.inert=open;
    if(open)closeShop.focus({preventScroll:true})
  }
  mobile.addEventListener('change',()=>shop(false));
  $('openShop').onclick=()=>{if(!inMenu&&!busy)shop(true)};
  $('home').onclick=enterMenu;
  $('startGame').onclick=begin;
  $('menuHelp').onclick=()=>show('help');
  $('menuStats').onclick=()=>show('stats');
  $('newGame').onclick=()=>show('reset');
  for(const [x,y,size] of [[21,25,7],[10,51,4],[77,14,4],[82,36,8],[71,69,5],[18,73,5],[1,35,2.8],[95,62,3]]){
    const star=el('i','');star.style.cssText='left:'+x+'%;top:'+y+'%;--s:'+size+'%;--d:-'+decor()*2+'s';$('menuSparks').append(star)
  }
  $('shopCover').onclick=()=>shop(false);
  $('coin').onclick=$('flip').onclick=press;
  $('collect').setAttribute('aria-label','收下奖金并重置连胜');
  $('collect').title='奖金入账，连胜归零';
  $('collect').onclick=cash;
  $('cat').onclick=()=>{
    if(busy)return;
    state.pet=true;checkpoint();showNextBadge();if(inMenu)menuInfo();const n=$('meow');n.innerHTML=icon('heart');
    if(n.animate)n.animate([{opacity:1,transform:'translateY(0)'},{opacity:1,offset:.6},{opacity:0,transform:'translateY(-35px)'}],{duration:1050});
    tone(520,0,.11,.05,'triangle',880);tone(880,.09,.24,.04,'triangle',480);
    pop($('cat'))
  };
  $('sound').onclick=()=>{
    state.sound=!state.sound;unlock();save();updateSound();if(state.sound)melody([660,880])
  };
  const titles={
    help:['help','玩法说明'],stats:['trophy','统计与成就'],settings:['gear','游戏设置'],
    history:['chart','抛掷记录'],finish:['star','通关成功'],reset:['cat','重新开始？']
  };
  function stats(){
    const s=state;
    const data=[['总抛掷',s.total],['最佳连胜',s.best],['正面次数',s.heads],['实际正面率',s.total?(100*s.heads/s.total).toFixed(1)+'%':'-'],['累计金币',s.earned],['通关次数',s.wins]];
    const awards=Game.achievements.map(a=>[a.icon,a.name,a.desc,a.earned(s)]);
    return '<div class="data">'+data.map(([label,value])=>'<div>'+label+'<b>'+num(value)+'</b></div>').join('')+'</div><h3>成就 · '+awards.filter(v=>v[3]).length+' / '+awards.length+'</h3>'+awards.map(([ic,label,desc,done])=>'<div class="row '+(done?'':'locked')+'">'+icon(ic)+'<span>'+label+'<small>'+desc+'</small></span><span class="achieved">'+(done?'已达成':'未达成')+'</span></div>').join('')
  }
  function settings(){
    const list=[['sound','游戏音效','抛掷、升级和连胜提示音'],['music','屋顶晚风','播放轻柔的合成器背景音乐'],['motion','动态效果','金币翻转、星光及庆祝粒子']];
    return list.map(([key,title,desc])=>'<div class="row"><span>'+title+'<small>'+desc+'</small></span><button role="switch" aria-label="'+title+'" aria-checked="'+state[key]+'" class="switch" data-toggle="'+key+'">'+(state[key]?'开':'关')+'</button></div>').join('')+
      '<div class="row"><span>重新开始<small>清空金币、升级和所有记录</small></span><button class="small danger" data-do="reset">重置</button></div><p class="note">'+(stored?'进度自动保存在当前浏览器中。':'当前浏览器无法保存，关闭后进度会丢失。')+'</p>'
  }
  function guide(){
    const list=[
      ['heads','抛出金色猫爪就是正面。连续拿到 <strong>9 次正面</strong> 即可通关。'],
      ['silver','月亮是反面，会打断连胜。每次抛掷都赚金币，当前正面 <strong>+'+Game.headPay(state)+'</strong>，反面 <strong>+'+Game.tailPay(state)+'</strong>。'],
      ['bag','从 2 连起，你可以<strong>收下奖金</strong>并从零重新计数，或继续抛。2 连奖 10，3 连奖 30，9 连自动领 360。中途断连只损失未领的奖金。'],
      ['shield','商店里可以买升级。装备护盾后，达到 3 连时或之后的首次反面会消耗护盾，保留连胜与奖金。']
    ];
    return list.map(([i,t])=>'<div class="rule">'+icon(i)+'<p>'+t+'</p></div>').join('')+'<p class="keys"><kbd>SPACE</kbd> 按住连抛　<kbd>E</kbd> 收下奖金</p><button class="primary" data-do="close">知道了</button>'
  }
  function history(){
    const h=state.history.slice().reverse();
    if(!h.length)return '<p>还没抛过硬币。试试点击猫爪金币！</p><button data-do="close" class="primary">开始抛掷</button>';
    return '<p class="legend">'+icon('coin')+'正面 '+h.filter(Boolean).length+icon('silver')+'反面 '+h.filter(v=>!v).length+'</p><div id="log">'+h.map(v=>icon(v?'coin':'silver')).join('')+'</div><p class="note">从左到右、从上到下，由新到旧显示最近 '+h.length+' 次。</p>'
  }
  function show(page){
    if(busy)return;
    if(page==='reset')resetFromMenu=which!=='settings';
    which=page;held=false;replay=false;$('toast').hidden=true;
    const [ic,title]=titles[page];
    $('dialogTitle').innerHTML=icon(ic)+title;
    const content=$('content');
    if(page==='stats')content.innerHTML=stats();
    if(page==='help')content.innerHTML=guide();
    if(page==='history')content.innerHTML=history();
    if(page==='settings')content.innerHTML=settings();
    if(page==='reset')content.innerHTML='<p>本次操作会清空金币、升级、抛掷记录和成就。确定从头开始吗？</p><div class="actions"><button class="small" data-do="cancelReset">取消</button><button class="small danger" data-do="erase">确认清空</button></div>';
    if(page==='finish'){
      content.innerHTML='<div class="finish">'+icon('trophy')+'<h2>九连正面！</h2><p>恭喜达成第 '+state.wins+' 次通关。<br>本轮奖金 <strong>+360</strong> 已自动入账。<br>累计抛掷 '+state.total+' 次，当前正面概率 '+Game.chance(state)+'%。</p><button class="primary" data-do="close">保留升级，再来一轮</button></div>';
      melody([523,659,784,1046,784,1046,1318],.12)
    }
    content.scrollTop=0;if(!dialog.open)dialog.showModal();
    if(activeBadge)placeBanner();
    if(page==='finish'){const rect=dialog.getBoundingClientRect();scatter(dialog,rect.width/2,100,true)}
  }
  function dismiss(){
    if(which==='finish'){Game.resume(state);save();display()}
    which='';dialog.close();
    if(activeBadge)placeBanner();
    if(returnAfterToss)enterMenu()
  }
  dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
  dialog.onclick=e=>{
    if(e.target===dialog)return dismiss();
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.toggle){
      const flag=b.dataset.toggle;state[flag]=!state[flag];save();display();unlock();music();
      if(flag==='sound'&&state.sound)melody([660,880]);
      b.setAttribute('aria-checked',String(state[flag]));b.textContent=state[flag]?'开':'关'
    }
    switch(b.dataset.do){
      case 'close':dismiss();break;
      case 'cancelReset':if(resetFromMenu)dismiss();else show('settings');break;
      case 'reset':show('reset');break;
      case 'erase':{
        const {sound,music,motion}=state;state={...Game.fresh(),sound,music,motion};
        seen.clear();clearBanner();save();display();dismiss();begin();notify('已开始新游戏');break
      }
    }
  };
  $('close').onclick=dismiss;
  $('settings').onclick=()=>show('settings');
  $('help').onclick=()=>show('help');
  $('score').onclick=$('totals').onclick=()=>show('stats');
  $('history').onclick=()=>show('history');
  let keyboardNav=false;
  document.addEventListener('pointerdown',()=>{keyboardNav=false},{passive:true});
  document.addEventListener('keydown',e=>{
    if(e.key==='Tab')keyboardNav=true;
    if(dialog.open||e.metaKey||e.ctrlKey||e.altKey)return;
    if(inMenu){
      if(e.key==='?'&&!e.repeat){show('help');return}
      if(e.code==='Space'||e.key==='Enter'){
        if(e.target.matches('button')&&e.target.id!=='startGame')return;
        e.preventDefault();if(!e.repeat)begin()
      }
      return
    }
    if(world.classList.contains('open')){
      if(e.key==='Escape')shop(false);return;
    }
    if(e.key==='Escape'){enterMenu();return}
    if(e.code==='Space'){
      if(keyboardNav&&e.target.matches('button:focus-visible')&&!['flip','coin'].includes(e.target.id)&&!held)return;
      e.preventDefault();if(e.repeat||held)return;
      held=true;press()
    }
    if(e.code==='KeyE'&&!e.repeat){e.preventDefault();cash()}
    if(e.key==='?'&&!e.repeat)show('help')
  });
  document.addEventListener('keyup',e=>{if(e.code==='Space')held=false});
  window.addEventListener('blur',()=>{held=false;replay=false});
  document.addEventListener('visibilitychange',()=>{held=false;replay=false;music();showNextBadge()});
  display();menuInfo();showNextBadge();
  if(!stored)notify('无法保存进度，本次仍可正常游玩',3200)
})();
