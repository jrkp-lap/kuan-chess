const C=ChessCore(), $=id=>document.getElementById(id);
const SHAPE={
  p:'<circle cx="50" cy="34" r="17"/><path d="M36 50h28l10 34H26z"/>',
  r:'<path d="M27 16h11v9h7v-9h10v9h7v-9h11v24l-7 7 4 37H30l4-37-7-7z"/>',
  n:'<path d="M28 84c0-22 6-28 16-36l-18 8-8-12 26-22 4-12 9 10c20 6 24 30 18 64z"/>',
  b:'<circle cx="50" cy="14" r="6"/><path d="M50 20c30 18 20 40 8 46l12 18H30l12-18c-12-6-22-28 8-46z"/>',
  q:'<path d="M18 28l18 18 14-32 14 32 18-18-12 56H30z"/>',
  k:'<path d="M45 6h10v8h9v10h-9v10c34-8 34 22 15 32l4 18H26l4-18C11 56 11 26 45 34V24h-9V14h9z"/>'
};
// หน้ากวน: คิ้วเฉียง ตาเหล่ ยิ้มเบี้ยว
function art(p){
  const w=C.color(p)==='w', t=p.toLowerCase(), y=t==='n'?36:t==='p'?33:56, ink=w?'#111':'#ffe600';
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="${w?'#fff':'#222'}" stroke="${w?'#111':'#ff3d81'}" stroke-width="4" stroke-linejoin="round">${SHAPE[t]}<rect x="20" y="83" width="60" height="11" rx="4"/></g>
  <g stroke="${ink}" stroke-width="3" fill="none" stroke-linecap="round"><path d="M38 ${y-7}l9 3M62 ${y-9}l-9 4M43 ${y+9}q9 4 16-4"/></g><g fill="${ink}"><circle cx="44" cy="${y}" r="2.6"/><circle cx="58" cy="${y}" r="2.6"/></g></svg>`;
}
const NAME={p:'เบี้ย',n:'ม้า',b:'บิชอป',r:'เรือ',q:'ควีน',k:'คิง'};
const LINES={
  start:['มาดิ รออยู่','อุ่นเครื่องหน่อยนะ เดี๋ยวร้องไห้','เดินมาเลย ผมให้ฟรีตาแรก'],
  think:['ขอคิดแป๊บ จะเอาให้เจ็บ','หึ ตาแบบนี้ต้องคิดด้วยเหรอ','รอก่อน กำลังเลือกวิธีแกง'],
  move:['อะ เดินให้ดู','ตาคุณ อย่าทำพังอีกล่ะ','ดูไว้ นี่เรียกว่าการเดินหมาก','กดดันมะ?','ง่ายจัง'],
  take:['ขอบใจสำหรับ{x} 😘','{x}ของใครหว่า อ๋อ ของคุณเมื่อกี้','กิน{x}แล้วนะ ไม่ต้องทอนก็ได้','วาง{x}ไว้ตรงนั้น นึกว่าแจก'],
  lose:['เฮ้ย! ได้ไง ฟลุ๊คชัด ๆ','อันนั้นผมให้ เดี๋ยวดูตาต่อไป','กิน{x}ผมเหรอ จำไว้นะ'],
  check:['รุก! วิ่งสิครับ วิ่ง','รุกจ้า คิงสั่นหมดแล้ว'],
  win:['รุกจน! กลับไปฝึกมาใหม่นะ 🤣','จบ ง่ายกว่าปอกกล้วย'],
  lost:['...เน็ตแลค ไม่นับ','โอเค ครั้งนี้ยอม แต่ห้ามเอาไปโม้'],
  draw:['เสมอ? เก่งสุดได้แค่นี้แหละ'],
  undo:['ขอเดินใหม่อีกแล้ว? อ่อนนน','ได้ ๆ เห็นแก่ความน่าสงสาร'],
  bad:['ตรงนั้นเดินไม่ได้ อ่านกติกาบ้าง','มั่วแล้ว ๆ','จิ้มอะไรของคุณ']
};
const pick=(k,x='')=>LINES[k][Math.random()*LINES[k].length|0].replaceAll('{x}',x);
function say(k,face,x){ $('say').textContent=pick(k,x); $('face').textContent=face; }

let s, hist, past, sel=null, last=null, flipped=false, muted=false, worker=null, busy=false, over=false, pending=[];
const vsBot=()=>$('mode').value==='bot';
const botTurn=()=>vsBot()&&s.turn!==$('side').value;

function beep(f,d=.09){
  if(muted)return;
  try{ beep.a??=new AudioContext(); const o=beep.a.createOscillator(),g=beep.a.createGain();
    o.type='square';o.frequency.value=f;g.gain.value=.04;o.connect(g).connect(beep.a.destination);o.start();o.stop(beep.a.currentTime+d);}catch(e){}
}
function stopBot(){ if(worker){worker.terminate();worker=null;} busy=false; }
function newGame(){
  stopBot(); s=C.start(); hist=[C.key(s)]; past=[]; sel=last=null; over=false;
  flipped=vsBot()&&$('side').value==='b';
  $('log').innerHTML=''; $('promo').hidden=true;
  document.querySelectorAll('.botonly').forEach(e=>e.hidden=!vsBot());
  $('bot').hidden=!vsBot();
  say('start','😏'); render(); botGo();
}
function render(){
  const b=$('board'); b.innerHTML='';
  const moves=sel?C.legal(s).filter(m=>m.from===sel):[];
  const checked=C.inCheck(s,s.turn)?s.b.indexOf(s.turn==='w'?'K':'k'):-1;
  for(let n=0;n<64;n++){
    const v=flipped?63-n:n, f=v%8, r=7-(v>>3), i=C.sq(f,r), p=s.b[i], el=document.createElement('button');
    el.className=[(f+r)%2?'':'dark',last&&(i===last.from||i===last.to)?'last':'',i===sel?'sel':'',i===checked?'check':'',moves.some(m=>m.to===i)?'hint':''].join(' ').trim();
    el.dataset.sq='abcdefgh'[f]+(r+1);
    el.setAttribute('aria-label',el.dataset.sq+(p?' '+NAME[p.toLowerCase()]+(C.color(p)==='w'?'ขาว':'ดำ'):''));
    if(p)el.innerHTML=art(p);
    el.onclick=()=>click(i);
    b.appendChild(el);
  }
  const st=C.status(s,hist), who=s.turn==='w'?'ขาว':'ดำ', other=s.turn==='w'?'ดำ':'ขาว';
  over=st!=='play';
  $('status').textContent={
    play:`ตา${who}${checked>=0?' — โดนรุกอยู่ หนีดิ!':botTurn()?' — บอทกำลังวางแผนแกงคุณ':' — คิดนานจังนะ'}`,
    mate:`รุกจน! ${other}ชนะ ${who}ไปนั่งร้องไห้`,
    stalemate:'อับ! เสมอ เก่งแต่ปาก', fifty:'50 ตาไม่มีอะไรเกิดขึ้น เสมอ น่าเบื่อมาก',
    repeat:'เดินซ้ำ 3 รอบ เสมอ วนอยู่นั่น', material:'หมากไม่พอรุกจน เสมอ แยกย้าย'
  }[st];
}
function click(i){
  if(over||busy||botTurn()||!$('promo').hidden)return;
  const p=s.b[i];
  if(sel){
    const ms=C.legal(s).filter(m=>m.from===sel&&m.to===i);
    if(ms.length>1)return askPromo(ms);
    if(ms.length)return play(ms[0]);
    if(!(p&&C.color(p)===s.turn)){ if(vsBot())say('bad','🙄'); beep(90,.2); }
  }
  sel=p&&C.color(p)===s.turn&&sel!==i?i:null; render();
}
function askPromo(ms){
  const box=$('promo'), d=box.querySelector('div'); d.innerHTML=''; box.hidden=false;
  for(const m of ms){
    const el=document.createElement('button'); el.setAttribute('aria-label',NAME[m.promo]);
    el.innerHTML=art(s.turn==='w'?m.promo.toUpperCase():m.promo);
    el.onclick=()=>{box.hidden=true;play(m);}; d.appendChild(el);
  }
}
function play(m){
  const byBot=botTurn();
  past.push({s,last}); s=C.apply(s,m); hist.push(C.key(s)); last=m; sel=null;
  const name=i=>'abcdefgh'[i%10-1]+(10-Math.floor(i/10));
  const li=document.createElement('li'); li.textContent=name(m.from)+(m.cap?'×':'-')+name(m.to)+(m.promo?'='+m.promo.toUpperCase():''); $('log').appendChild(li);
  $('log').scrollTop=1e9;
  render(); beep(m.cap?180:520);
  if(vsBot()){
    const st=C.status(s,hist), x=m.cap?NAME[m.cap.toLowerCase()]:'';
    if(st==='mate') byBot?say('win','🤣'):say('lost','😤');
    else if(st!=='play') say('draw','😒');
    else if(byBot) C.inCheck(s,s.turn)?say('check','😈'):m.cap?say('take','😘',x):say('move','😏');
    else if(m.cap) say('lose','😠',x);
  }
  botGo();
}
function botGo(){
  if(over||!botTurn())return;
  busy=true; if(!last)say('think','🤔'); else $('face').textContent='🤔';
  const ms=+$('level').value;
  const done=r=>{ busy=false; if(r)play(r.move); };
  const fallback=()=>{ stopBot(); busy=true; pending.push(setTimeout(()=>done(C.think(s,hist,Math.min(ms,1500))),50)); };
  pending.forEach(clearTimeout); pending=[];
  try{
    const src=ChessCore.toString()+';const C=ChessCore();onmessage=e=>postMessage(C.think(...e.data))';
    worker??=new Worker(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));
    worker.onmessage=e=>{ pending.push(setTimeout(()=>done(e.data),350)); };
    worker.onerror=fallback;
    worker.postMessage([s,hist,ms]);
  }catch(e){ fallback(); }
}
$('new').onclick=()=>{pending.forEach(clearTimeout);newGame();};
$('mode').onchange=$('side').onchange=$('new').onclick;
$('undo').onclick=()=>{
  if(!past.length)return;
  pending.forEach(clearTimeout); stopBot(); $('promo').hidden=true;
  let prev;
  do{ prev=past.pop(); hist.pop(); $('log').lastChild.remove(); s=prev.s; last=prev.last; }while(vsBot()&&botTurn()&&past.length);
  sel=null; over=false; if(vsBot())say('undo','🥱'); render(); botGo();
};
$('flip').onclick=()=>{flipped=!flipped;render();};
$('mute').onclick=e=>{muted=!muted;e.target.textContent='เสียง: '+(muted?'ปิด':'เปิด');};
// ปุ่มเริ่มใหม่หนีเมาส์ 3 ที แล้วค่อยยอม
let dodges=0;
$('new').onpointerenter=e=>{
  if(e.pointerType!=='mouse'||!past.length)return;
  if(dodges<3){dodges++;e.target.style.transform=`translate(${dodges%2?90:20}px,${dodges*8}px) rotate(${dodges*9}deg)`;}
  else{e.target.style.transform='';dodges=0;}
};
newGame();
