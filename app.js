'use strict';
const $ = id => document.getElementById(id);
const icons = {
  calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-12 5 2 2 4-4"/>',
  trophy:'<path d="M7 3h10v6a5 5 0 0 1-10 0zM7 5H3q0 7 5 7m9-7h4q0 7-5 7m-4 2v4m-4 3h8l-1-3H9z"/>',
  settings:'<path d="m10 2-.7 2.4-2 1.2-2.5-.5-2 3.6 1.7 1.9v2.8l-1.7 1.9 2 3.6 2.5-.5 2 1.2L10 22h4l.7-2.4 2-1.2 2.5.5 2-3.6-1.7-1.9v-2.8l1.7-1.9-2-3.6-2.5.5-2-1.2L14 2Z"/><circle cx="12" cy="12" r="3.4"/>',
  sound:'<path d="M3 9h4l5-5v16l-5-5H3zm13-1q4 4 0 8m3-11q6 7 0 14"/>',
  mute:'<path d="M3 9h4l5-5v16l-5-5H3zm13 1 5 5m0-5-5 5"/>',
  mountain:'<path d="m2 19 8-15 5 9 3-5 5 11zM7 10l2 1 2-2 3 2"/>',
  timer:'<circle cx="12" cy="14" r="8"/><path d="M10 2h4m-2 8v4l2 1m4-7 2-2"/>',
  down:'<path d="m6 9 6 6 6-6"/>',
  pause:'<rect x="5" y="4" width="5" height="16" rx="1.4"/><rect x="14" y="4" width="5" height="16" rx="1.4"/>',
  undo:'<path d="m9 4-6 6 6 6m-5-6h10q7 0 7 9"/>',
  erase:'<path d="m3 12 9-9q1.5-1.5 3 0l6 6q1 1 0 2l-10 10H9l-6-6q-1.5-1.5 0-3zm4-4 9 8m-5 5h10"/>',
  pencil:'<path d="m3 21 1-6L16 3q1-1 2 0l3 3q1 1 0 2L9 20zm11-16 5 5m-15 5 5 5m5 1h7"/>',
  bulb:'<path d="M9 17h6q0-2 2-4a7 7 0 1 0-10 0q2 2 2 4zm1 3h4m-3 2h2"/>',
  plus:'<path d="M12 4v16M4 12h16"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  check:'<path d="m4 13 5 5L20 6"/>',
  star:'<path d="m12 2 3 6.5 7 1-5 5 1 7-6-3.5-6 3.5 1-7-5-5 7-1z"/>',
  flag:'<path d="M5 22V4q4-3 8 0t7 0v10q-3 3-7 0t-8 0"/>',
  play:'<path d="M6 3v18l14-9z"/>',
  save:'<path d="M12 2v14m-5-5 5 5 5-5M4 16v5h16v-5"/>'
};
const icon = name => '<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[name]+'</svg>';
document.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon));
const levels = ['简单','中等','困难','专家'];
const {cells, digits, peers, groups} = Sudoku;
const pad2 = n => String(n).padStart(2,'0');
function dateKey(d=new Date()) {
  return [d.getFullYear(),pad2(d.getMonth()+1),pad2(d.getDate())].join('-');
}
const format = ms => pad2(Math.floor(ms/60000))+':'+pad2(Math.floor(ms/1000)%60);
const storageKey = 'alpine.sudoku.1';
let saveTimer, warned=false, noticeTimer;
function notify(msg) {
  clearTimeout(noticeTimer);
  $('toast').textContent=msg;
  $('toast').classList.add('show');
  noticeTimer=setTimeout(()=>$('toast').classList.remove('show'),2300);
}
function create(level,day=null) {
  const puzzle=Sudoku.puzzle(puzzles,level,day || Math.random());
  return {...puzzle,level,day,board:puzzle.given.slice(),notes:Array(81).fill(0),
    cursor:cells.find(i=>!puzzle.given[i] && i>=30 && i<=50) ?? puzzle.given.indexOf(0),
    time:0,errors:0,hints:0,history:[],started:false,won:false};
}
function load() {
  try {
    const saved=JSON.parse(localStorage.getItem(storageKey));
    if(saved?.free && saved[saved.mode]?.board?.length===81) return saved;
  } catch {}
  return {free:create(0),mode:'free',sound:true,highlight:true,clean:true,records:[],best:[null,null,null,null],total:0,streak:0,badges:[]};
}
const state=load();
let g=state[state.mode], pencil=false, lastTick=performance.now(), audio;
const modal=$('modal');
function persist() {
  clearTimeout(saveTimer);
  try {localStorage.setItem(storageKey,JSON.stringify(state));}
  catch { if(!warned) notify('浏览器存储不可用，本次进度无法保存'); warned=true; }
}
function tick() {
  const now=performance.now();
  if(g.started && !modal.open && !g.won && !document.hidden) g.time+=now-lastTick;
  lastTick=now;
  $('timer').textContent=format(g.time);
}
setInterval(tick,250);

setInterval(()=>{if(!document.hidden && !g.won && g.started && !modal.open) persist();},10000);
// 其他标签页存档后采用新进度，避免后台页面覆盖已完成的棋局。
window.addEventListener('storage',e=>{
  if(e.key!==storageKey || !e.newValue) return;
  const updated=JSON.parse(e.newValue);
  if(!updated?.free || !updated[updated.mode]?.board) return;
  clearTimeout(saveTimer);
  Object.assign(state,updated);
  g=state[state.mode];pencil=false;
  closeDialog();render(false);
});

document.addEventListener('visibilitychange',()=>{lastTick=performance.now();persist();});
window.addEventListener('pagehide',persist);
function chime(notes) {
  if(!state.sound) return;
  try {
    audio ??= new AudioContext();
    if(audio.state==='suspended') audio.resume();
    notes.forEach((hz,i)=>{
      const wave=audio.createOscillator(), volume=audio.createGain();
      const t=audio.currentTime+i*.11;
      wave.frequency.value=hz;
      volume.gain.setValueAtTime(0,t);
      volume.gain.linearRampToValueAtTime(.073,t+.012);
      volume.gain.exponentialRampToValueAtTime(.0001,t+.55);
      wave.connect(volume).connect(audio.destination);
      wave.start(t);wave.stop(t+.6);
    });
  }catch {}
}
const tiles=cells.map(i=>{
  const b=document.createElement('button');
  b.className='cell';
  b.onclick=()=>select(i);
  $('board').append(b);
  return b;
});
const keys=digits.map(n=>{
  const b=document.createElement('button');
  b.onclick=()=>enter(n);
  $('pad').append(b);
  return b;
});
const coord = i => '第'+(Math.floor(i/9)+1)+'行第'+(i%9+1)+'列';
const correct = i => g.board[i]===g.answer[i];
function render(save=true) {
  const sel=g.cursor, num=g.board[sel];
  for(const i of cells) {
    const b=tiles[i], n=g.board[i];
    const cls=['cell'];
    if(n && !g.given[i]) cls.push(correct(i)?'mine':'wrong');
    if(i===sel) cls.push('selected');
    else if(state.highlight && num && n===num) cls.push('same');
    else if(state.highlight && peers[sel].includes(i)) cls.push('peer');
    b.className=cls.join(' ');
    const notes=digits.map(d=>g.notes[i] & (1<<d) ? d : '');
    const html=n ? '<span>'+n+'</span>' : g.notes[i] ? '<span class="notes">'+notes.map(d=>'<span>'+d+'</span>').join('')+'</span>' : '';
    if(b.innerHTML!==html) b.innerHTML=html;
    b.tabIndex=i===sel ? 0 : -1;
    b.setAttribute('aria-pressed',i===sel);
    b.setAttribute('aria-label',coord(i)+' '+(g.given[i]?'题目 ':'')+(n || (g.notes[i]?'笔记 '+notes.filter(Boolean).join(' '):'空格'))+(n&&!correct(i)?' 错误':''));
  }
  digits.forEach(n=>{
    const count=9-cells.filter(i=>g.board[i]===n && correct(i)).length;
    const b=keys[n-1];
    b.innerHTML=n+'<small>'+(count||'✓')+'</small>';
    b.className=(count?'':'done')+(num===n?' active':'');
    b.setAttribute('aria-label',n+'，剩余 '+count+' 格');
  });
  const empty=g.given.filter(n=>!n).length, done=empty-cells.filter(i=>!correct(i)).length;
  $('progressCount').textContent=done+' / '+empty;
  $('fill').style.width=100*done/empty+'%';
  $('note').setAttribute('aria-pressed',pencil);
  $('undo').disabled=!g.history.length || g.won;
  $('erase').disabled=!!g.given[sel] || !(num||g.notes[sel]) || g.won;
  $('level').classList.toggle('daily',!!g.day);
  $('level').innerHTML=icon(g.day?'calendar':'mountain')+(g.day?'每日 · ':'')+levels[g.level]+icon('down');
  $('progressLabel').textContent=g.day ? g.day.slice(5).replace('-',' 月 ')+' 日' : '解题进度';
  $('sound').innerHTML=icon(state.sound?'sound':'mute');
  $('sound').title=state.sound?'关闭音效':'开启音效';
  $('sound').setAttribute('aria-pressed',state.sound);
  $('timer').textContent=format(g.time);
  $('new').innerHTML=g.day ? '返回普通局' : icon('plus')+'新游戏';
  $('pause').innerHTML=icon(g.won?'trophy':'pause');
  $('pause').title=g.won?'查看成绩':'暂停 (空格)';
  $('pause').setAttribute('aria-label',g.won?'查看成绩':'暂停');
  if(save) saveTimer=setTimeout(persist,100);
}
function select(i) {
  if(g.won) return showWin(g.won);
  tick();g.started=true;g.cursor=i;render();
}
function changeMode(mode) {
  state.mode=mode;g=state[mode];pencil=false;
  closeDialog();render();persist();
  if(g.won) showWin(g.won);
}
function snapshot() {
  g.history.push({board:g.board.slice(),notes:g.notes.slice(),cursor:g.cursor});
  if(g.history.length>180) g.history.shift();
}
function undo() {
  if(g.won || !g.history.length) return;
  Object.assign(g,g.history.pop());render();chime([370]);
}
function enter(n,fromHint=false) {
  if(g.won) return showWin(g.won);
  const i=g.cursor;
  if(g.given[i]) return notify('这是题目给出的数字，请选择空格');
  tick();g.started=true;
  if(pencil && n && !fromHint) {
    if(g.board[i]) return notify('先擦除数字，再做笔记');
    snapshot();g.notes[i]^=1<<n;render();chime([620]);return;
  }
  if(g.board[i]===n && !g.notes[i]) return;
  snapshot();
  g.board[i]=n;g.notes[i]=0;
  if(n && !correct(i)) g.errors++;
  if(correct(i) && state.clean) peers[i].forEach(j=>g.notes[j]&=~(1<<n));
  render();
  if(!n) return chime([350]);
  tiles[i].classList.add('pop');
  if(!correct(i)) return chime([210,160]);
  const complete=groups.filter(unit=>unit.includes(i)&&unit.every(correct)).flat();
  if(cells.every(correct)) return finish();
  if(complete.length){
    for(const j of new Set(complete)){
      tiles[j].style.animationDelay=Math.abs(i%9-j%9)*.03+'s';
      tiles[j].classList.add('sweep');
    }
    chime([523,659,784]);
  }else chime([523]);
}
function hint() {
  if(g.won) return showWin(g.won);
  const error=cells.find(i=>g.board[i]&&!correct(i));
  if(error!==undefined){select(error);return notify(coord(error)+'有误，先检查这里');}
  const s=Sudoku.step(g.board,g.cursor);
  const i=s?.i ?? (!g.board[g.cursor]?g.cursor:g.board.indexOf(0));
  const n=g.answer[i];
  const unit=s?.unit;
  const why=!s?'这一步需要更深的推理。对照唯一解，这一格应填 '+n+'。'
    :unit===undefined?'排除同行、同列和同宫已有的数字，只剩下 '+n+'。'
    :'在这一'+(unit<9?'行':unit<18?'列':'宫')+'里，其他空格都不能填 '+n+'，只有这格可以。';
  select(i);g.hints++;persist();
  dialog('解题提示','<p class="focusline">'+coord(i)+'　→　'+n+'</p><p>'+why+'</p>',
    [['自己填',closeDialog],['填入 '+n,()=>{closeDialog();enter(n,true);}]]);
}
function closeDialog(){
  if(modal.open) modal.close();
  document.body.classList.remove('paused');
  lastTick=performance.now();
}
modal.oncancel=e=>{e.preventDefault();closeDialog();};
modal.onclick=e=>{
  const r=modal.getBoundingClientRect();
  if(e.target===modal && (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)) closeDialog();
};
function dialog(title,body,actions=[],kind=''){
  tick();
  modal.className=kind;
  modal.innerHTML='<button id="close" aria-label="关闭">'+icon('close')+'</button><h2 id="modalTitle">'+title+'</h2>'+body+'<div class="actions"></div>';
  $('close').onclick=closeDialog;
  actions.forEach(([label,fn],i)=>{
    const b=document.createElement('button');
    b.className=i===actions.length-1?'primary':'secondary';
    b.innerHTML=label;b.onclick=fn;
    modal.querySelector('.actions').append(b);
  });
  if(!modal.open) modal.showModal();
  modal.scrollTop=0;
  modal.querySelector('.primary, .choice')?.focus({preventScroll:true});
}
function pause(){
  if(g.won) return showWin(g.won);
  document.body.classList.add('paused');
  dialog('休息一会儿','<p class="focusline">'+levels[g.level]+' · '+format(g.time)+'</p><p>已暂停计时，回来再继续。</p>',[[icon('play')+'继续游戏',closeDialog]],'center');
}
function choose(){
  const free=state.free;
  const titles=['练习逐格排除','寻找唯一位置','多步推理','进阶挑战'];
  dialog('新游戏','<p>'+(free.started&&!free.won?'选择难度将替换当前普通局。':'选择这次的挑战难度。')+'</p>'+
    levels.map((level,i)=>'<button class="choice row" data-level="'+i+'"><span>'+icon('mountain')+level+'</span><small>'+titles[i]+'　›</small></button>').join('')+
    (g.day?'<button class="choice row" id="resumeFree">返回普通局 <small>'+levels[free.level]+' · '+format(free.time)+'</small></button>':''));
  modal.querySelectorAll('[data-level]').forEach((b,i)=>b.onclick=()=>{
    const start=()=>{state.free=create(i);changeMode('free');};
    if(free.started&&!free.won)
      dialog('开始'+levels[i]+'难度？','<p>原来那盘已用时 '+format(free.time)+'。开启新游戏会清除这盘的进度。</p>',[['取消',closeDialog],['开始新局',start]]);
    else start();
  });
  if($('resumeFree')) $('resumeFree').onclick=()=>changeMode('free');
}
function daily(){
  const day=dateKey(), existing=state.daily?.day===day;
  const level=[1,0,1,2,1,2,3][new Date().getDay()];
  const current=existing?state.daily:null;
  dialog('每日挑战','<div class="scene"></div><p class="focusline">'+day+'　·　'+levels[current?.level??level]+'</p><p>'+
    (current?.won?'今天的挑战已完成。明天再来湖边碰面。':'每天一道，普通局进度单独保留。')+'</p>',
    [[g.day?'返回普通局':'稍后再来',g.day?()=>changeMode('free'):closeDialog],
    [current?.won?'查看成绩':existing?'继续挑战':'开始挑战',()=>{
      if(!existing) state.daily=create(level,day);
      changeMode('daily');
    }]],'center');
}
function settings(){
  dialog('设置与玩法',
    [['highlight','高亮同行、同列、同宫和相同数字'],['clean','填对后清除相关笔记'],['sound','游戏音效']].map(([key,label])=>
      '<label class="row">'+label+'<input type="checkbox" data-key="'+key+'" '+(state[key]?'checked':'')+'></label>').join('')+
    '<h3>怎么玩</h3><p>每行、每列和每个 3 × 3 宫都要填入 1–9，数字不能重复。点选空格，再选数字。数字键上的小字是还差几格。</p><p>打开笔记可以标候选数，再点一次取消。红色表示填错，可直接改写。查看解题提示会计入提示次数，撤销不清除失误记录。</p><p>方向键移动，1–9 填数，N 笔记，H 提示，退格擦除，Ctrl / ⌘ + Z 撤销，空格暂停。</p>',[['知道了',closeDialog]]);
  modal.querySelectorAll('input').forEach(b=>b.onchange=()=>{state[b.dataset.key]=b.checked;render();persist();});
}
const awards=[
  ['flag','初登山野','完成第一局',()=>true],
  ['star','一笔不差','零失误通关',()=>!g.errors],
  ['bulb','独立解题','无提示通关',()=>!g.hints],
  ['calendar','今日足迹','完成每日挑战',()=>!!g.day],
  ['timer','疾行如风','五分钟内无提示',()=>g.time<=300000&&!g.hints],
  ['mountain','攀上高峰','攻克困难或专家',()=>g.level>=2],
  ['trophy','登峰造极','无提示完成专家',()=>g.level===3&&!g.hints],
  ['flag','三日同行','连续三天通关',()=>state.streak>=3],
  ['trophy','十全十美','累计完成十局',()=>state.total>=10]
];
function stats(items) {
  return '<div class="stats">'+items.map(([n,label])=>'<div><b>'+n+'</b><small>'+label+'</small></div>').join('')+'</div>';
}
function finish(){
  const day=dateKey(), prev=state.records[0]?.date;
  if(prev!==day) state.streak=Date.parse(day)-Date.parse(prev)===86400000?state.streak+1:1;
  state.total++;
  const best=state.best[g.level];
  const record={date:day,day:g.day,level:g.level,time:g.time,hints:g.hints,errors:g.errors,id:state.total,
    personal:best!==null && g.time<best,earned:[],stars:1+Number(!g.errors)+Number(!g.hints)};
  if(best===null || record.personal) state.best[g.level]=g.time;
  awards.forEach((award,i)=>{
    if(!state.badges.includes(i)&&award[3]()){state.badges.push(i);record.earned.push(i);}
  });
  g.won=record;g.history=[];state.records.unshift(record);
  state.records.length=Math.min(50,state.records.length);
  persist();render();
  tiles.forEach((b,i)=>{
    b.style.animationDelay=(Math.floor(i/9)+i%9)*.031+'s';b.classList.add('sweep');
  });
  chime([392,523,659,784,1046,1318]);
  const completed=g;
  setTimeout(()=>{if(g===completed&&!modal.open) showWin(record,true);},940);
}
function showWin(r,celebrate=false,fromAlbum=false) {
  const stars=Array.from({length:3},(_,i)=>'<span class="'+(i<r.stars?'lit':'')+'">'+icon('star')+'</span>').join('');
  const title=r.stars===3?'完美通关！':r.personal?'刷新纪录！':'挑战成功！';
  dialog(title,
    '<div class="scene"><div class="stars">'+stars+'</div></div><p class="caption">'+(r.day?'每日挑战 · '+r.day:r.date)+'　/　'+levels[r.level]+'　/　No. '+pad2(r.id)+'</p>'+
    stats([[format(r.time),'用时'],[r.errors,'失误'],[r.hints,'提示']])+
    (r.personal?'<b class="record">本难度最快纪录已刷新</b>':'')+
    (r.earned.length?'<h3>新解锁的成就</h3><div class="badges">'+r.earned.map(i=>'<span>'+icon(awards[i][0])+awards[i][1]+'</span>').join('')+'</div>':'')+
    '<p class="small">通关获得一星，零失误和无提示各加一星。</p>',
    [[icon('save')+'存纪念卡',()=>download(r)],[fromAlbum?'回成就册':g.day?'返回普通局':'再来一局',fromAlbum?album:g.day?()=>changeMode('free'):choose]],'center win');
  if(celebrate) for(let i=0;i<42;i++){
    const bit=document.createElement('i');
    bit.className='confetti';
    bit.style.cssText='left:'+Math.random()*100+'%;background:'+['#ffca4a','#e67845','#248d77','#ffe591'][i%4]+';animation-delay:'+Math.random()*.55+'s';
    modal.append(bit);
  }
}
function album(){
  const last=state.records[0]?.date;
  const streak=Date.parse(dateKey())-Date.parse(last)>86400000?0:state.streak;
  dialog('成就册',stats([[state.total,'累计通关'],[streak,'连续天数'],[state.badges.length+' / 9','已获成就']])+
    '<div class="collection">'+awards.map(([symbol,name,desc],i)=>'<div class="'+(state.badges.includes(i)?'unlocked':'locked')+'"><div>'+icon(symbol)+'</div><b>'+name+'</b><small>'+desc+'</small></div>').join('')+'</div>'+
    '<h3>最快纪录</h3>'+stats(levels.map((name,i)=>[state.best[i]===null?'—':format(state.best[i]),name]))+
    '<h3>通关纪念卡</h3>'+(state.records.length?state.records.map((r,i)=>'<button class="row choice" data-record="'+i+'"><span>'+icon('star')+r.stars+'　'+(r.day?'每日 · ':'')+levels[r.level]+'</span><small>'+r.date+'　'+format(r.time)+' ›</small></button>').join(''):'<p>完成第一局，就能收到一张湖畔纪念卡。</p>')+
    '<p class="small">成绩保存在本浏览器，可回看最近 50 张卡片。</p>');
  modal.querySelectorAll('[data-record]').forEach((b,i)=>b.onclick=()=>showWin(state.records[i],false,true));
}
async function download(r){
  const canvas=document.createElement('canvas');
  canvas.width=1100;canvas.height=1100;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#fffaf0';ctx.fillRect(0,0,1100,1100);
  const img=new Image();img.src='assets/lake.webp';
  await img.decode();
  if(location.protocol!=='file:') ctx.drawImage(img,32,32,1036,648);
  else {
    ctx.fillStyle='#1b5d4e';ctx.fillRect(32,32,1036,648);
    ctx.fillStyle='#ffcf63';ctx.beginPath();ctx.arc(680,260,125,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#fdf5dc';ctx.fill(new Path2D('M32 650 L390 160 L685 530 L820 360 L1068 650Z'));
  }
  function print(text,y,size,color='#154c40'){
    ctx.font='600 '+size+'px Outfit, "Microsoft YaHei", sans-serif';
    ctx.textAlign='center';ctx.fillStyle=color;ctx.fillText(text,550,y);
  }
  print('★ '.repeat(r.stars).trim(),767,66,'#cf7b16');
  print((r.day?'每日挑战 · ':'')+levels[r.level]+'  /  '+format(r.time)+'  /  '+r.errors+' 失误  /  '+r.hints+' 提示',860,45);
  print('山野数独    ALPINE SUDOKU     ·     '+r.date+'     ·     No. '+pad2(r.id),1010,28);
  const a=document.createElement('a');
  a.href=canvas.toDataURL('image/png');a.download='Alpine-'+r.date+'-'+r.id+'.png';a.click();
}

$('daily').onclick=daily;
$('album').onclick=album;
$('settings').onclick=settings;
$('sound').onclick=()=>{state.sound=!state.sound;render();chime([523,784]);};
$('level').onclick=choose;
$('new').onclick=()=>g.day?changeMode('free'):choose();
$('pause').onclick=()=>g.won?showWin(g.won):pause();
$('undo').onclick=undo;
$('note').onclick=()=>{pencil=!pencil;render();};
$('erase').onclick=()=>enter(0);
$('hint').onclick=hint;
document.addEventListener('keydown',e=>{
  if(modal.open || e.altKey) return;
  const k=e.key.toLowerCase();
  if(e.ctrlKey || e.metaKey) {
    if(k==='z'){e.preventDefault();undo();}
    return;
  }
  const i=g.cursor;
  const moves={arrowleft:i%9?i-1:i,arrowright:i%9<8?i+1:i,arrowup:i>=9?i-9:i,arrowdown:i<72?i+9:i};
  if(k in moves){select(moves[k]);if(!g.won)tiles[g.cursor].focus({preventScroll:true});}
  else if(/^[1-9]$/.test(k)) enter(Number(k));
  else if(['backspace','delete','0'].includes(k)) enter(0);
  else if(k==='n') $('note').click();
  else if(k==='h') hint();
  else if(k===' ' && (e.target===document.body || e.target.classList.contains('cell'))) $('pause').click();
  else return;
  e.preventDefault();
});
render();persist();
