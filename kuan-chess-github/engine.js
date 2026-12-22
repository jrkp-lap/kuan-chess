/* กติกาหมากรุก + บอท (ใช้ได้ทั้งในหน้าเว็บ, Web Worker และ Node) */
function ChessCore(){
  const N=[-21,-19,-12,-8,8,12,19,21], B=[-11,-9,9,11], R=[-10,-1,1,10], K=B.concat(R);
  const VAL={p:100,n:320,b:330,r:500,q:900,k:0};
  const sq=(f,r)=>21+f+(7-r)*10;           // f,r = 0..7 (a1 = 0,0)
  const color=p=>p===p.toUpperCase()?'w':'b';

  function fromFEN(fen){
    const [pl,turn,cas,ep,half]=fen.split(' ');
    const b=Array(120).fill(null);
    for(let r=0;r<8;r++)for(let f=0;f<8;f++)b[21+f+r*10]='';
    pl.split('/').forEach((row,r)=>{let f=0;for(const c of row){if(/\d/.test(c))f+=+c;else b[21+f++ + r*10]=c;}});
    return {b,turn,cas:cas==='-'?'':cas,ep:ep==='-'?0:sq(ep.charCodeAt(0)-97,+ep[1]-1),half:+half||0};
  }
  const start=()=>fromFEN('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');

  function attacked(s,i,by){
    const b=s.b, w=by==='w', is=(p,t)=>p===(w?t.toUpperCase():t);
    for(const d of w?[9,11]:[-9,-11]) if(is(b[i+d],'p'))return true;
    for(const d of N) if(is(b[i+d],'n'))return true;
    for(const d of K) if(is(b[i+d],'k'))return true;
    for(const [dirs,t] of [[B,'b'],[R,'r']]) for(const d of dirs){
      let j=i+d; while(b[j]==='')j+=d;
      if(b[j]&&(is(b[j],t)||is(b[j],'q')))return true;
    }
    return false;
  }
  const inCheck=(s,c)=>attacked(s,s.b.indexOf(c==='w'?'K':'k'),c==='w'?'b':'w');

  function pseudo(s,capsOnly){
    const b=s.b, us=s.turn, them=us==='w'?'b':'w', out=[];
    const add=(from,to,extra)=>out.push({from,to,piece:b[from],cap:b[to]||'',...extra});
    for(let i=21;i<99;i++){
      const p=b[i]; if(!p||color(p)!==us)continue;
      const t=p.toLowerCase();
      if(t==='p'){
        const d=us==='w'?-10:10, row=Math.floor(i/10), last=us==='w'?row===3:row===8, home=us==='w'?row===8:row===3;
        const push=(to,extra)=>{ if(last) for(const pr of 'qrbn') add(i,to,{...extra,promo:pr}); else add(i,to,extra); };
        if(b[i+d]===''&&(!capsOnly||last)){ push(i+d); if(home&&b[i+2*d]==='') add(i,i+2*d,{dbl:true}); }
        for(const x of [d-1,d+1]){
          const to=i+x;
          if(b[to]&&color(b[to])===them)push(to);
          else if(to===s.ep&&b[to]==='') add(i,to,{epCap:true,cap:them==='w'?'P':'p'});
        }
        continue;
      }
      const dirs=t==='n'?N:t==='b'?B:t==='r'?R:K, slide='brq'.includes(t);
      for(const d of dirs){
        let j=i+d;
        while(b[j]!==null){
          if(b[j]===''){ if(!capsOnly)add(i,j); }
          else { if(color(b[j])===them)add(i,j); break; }
          if(!slide)break; j+=d;
        }
      }
      if(t==='k'&&!capsOnly){
        const h=us==='w'?sq(4,0):sq(4,7);
        if(i!==h||attacked(s,h,them))continue;
        const rk=us==='w'?'R':'r';
        if(s.cas.includes(us==='w'?'K':'k')&&b[h+3]===rk&&b[h+1]===''&&b[h+2]===''&&!attacked(s,h+1,them)) add(i,h+2,{castle:'k'});
        if(s.cas.includes(us==='w'?'Q':'q')&&b[h-4]===rk&&b[h-1]===''&&b[h-2]===''&&b[h-3]===''&&!attacked(s,h-1,them)) add(i,h-2,{castle:'q'});
      }
    }
    return out;
  }

  function apply(s,m){
    const b=s.b.slice(), us=s.turn;
    b[m.to]=m.promo?(us==='w'?m.promo.toUpperCase():m.promo):m.piece; b[m.from]='';
    if(m.epCap) b[m.to+(us==='w'?10:-10)]='';
    if(m.castle==='k'){b[m.to-1]=b[m.to+1];b[m.to+1]='';}
    if(m.castle==='q'){b[m.to+1]=b[m.to-2];b[m.to-2]='';}
    let cas=s.cas;
    if(cas){
      const lost={[sq(4,0)]:'KQ',[sq(4,7)]:'kq',[sq(7,0)]:'K',[sq(0,0)]:'Q',[sq(7,7)]:'k',[sq(0,7)]:'q'};
      for(const x of [m.from,m.to]) for(const c of lost[x]||'') cas=cas.replace(c,'');
    }
    return {b,turn:us==='w'?'b':'w',cas,ep:m.dbl?(m.from+m.to)/2:0,
      half:(m.cap||m.piece.toLowerCase()==='p')?0:s.half+1};
  }
  const legal=(s,capsOnly)=>pseudo(s,capsOnly).filter(m=>!inCheck(apply(s,m),s.turn));
  const key=s=>{
    const ep=s.ep&&legal(s).some(m=>m.epCap)?s.ep:0;
    return s.b.map(x=>x===null?'':x||'.').join('')+s.turn+s.cas+ep;
  };

  function status(s,history){
    if(!legal(s).length) return inCheck(s,s.turn)?'mate':'stalemate';
    if(s.half>=100)return 'fifty';
    const k=key(s); if(history&&history.filter(x=>x===k).length>=3)return 'repeat';
    const rest=s.b.filter(p=>p&&p.toLowerCase()!=='k').map(p=>p.toLowerCase());
    if(!rest.length||(rest.length===1&&'nb'.includes(rest[0])))return 'material';
    return 'play';
  }

  /* ---------- บอท ---------- */
  function evaluate(s){
    let score=0, mat=0, bw=0, bb=0; const pawns={w:Array(10).fill(0),b:Array(10).fill(0)}, list=[];
    for(let i=21;i<99;i++){const p=s.b[i]; if(!p)continue; list.push(i); const t=p.toLowerCase(), c=color(p);
      if(t!=='p')mat+=VAL[t]; else pawns[c][i%10]++; if(t==='b')c==='w'?bw++:bb++;}
    const end=mat<2600;
    for(const i of list){
      const p=s.b[i], t=p.toLowerCase(), c=color(p), f=i%10-1;
      let r=9-Math.floor(i/10); if(c==='b')r=7-r;          // อันดับจากฝั่งตัวเอง
      const center=6-(Math.abs(f-3.5)+Math.abs(r-3.5));
      let v=VAL[t];
      if(t==='p'){ v+=r*r*(end?4:1.5)+((f===3||f===4)&&r>=3?15:0); if(pawns[c][f+1]>1)v-=12; if(!pawns[c][f]&&!pawns[c][f+2])v-=14; }
      else if(t==='n') v+=center*9-20-(r===0?12:0);
      else if(t==='b') v+=center*5-(r===0?12:0);
      else if(t==='r') v+=(pawns[c][f+1]?0:18)+(r===6?20:0);
      else if(t==='q') v+=center*2;
      else v+= end?center*10:(-r*14+(r===0&&(f<3||f>5)?30:0));
      score+=c==='w'?v:-v;
    }
    if(bw>1)score+=30; if(bb>1)score-=30;
    return s.turn==='w'?score:-score;
  }

  function think(s,history,ms){
    const deadline=Date.now()+ms, MATE=100000, STOP={}, seen=new Set(history);
    let nodes=0; const killers=[];
    const order=(list,ply,best)=>list.map(m=>[
      best&&m.from===best.from&&m.to===best.to&&m.promo===best.promo?1e6:
      m.cap?1e4+VAL[m.cap.toLowerCase()]*10-VAL[m.piece.toLowerCase()]:
      m.promo?9000:(killers[ply]===m.from*200+m.to?5000:0),m]).sort((a,b)=>b[0]-a[0]).map(x=>x[1]);
    function quiet(st,a,beta,ply){
      if((++nodes&1023)===0&&Date.now()>deadline)throw STOP;
      const stand=evaluate(st);
      if(stand>=beta||ply>40)return stand;
      if(stand>a)a=stand;
      for(const m of order(pseudo(st,true),ply)){
        const n=apply(st,m); if(inCheck(n,st.turn))continue;
        const v=-quiet(n,-beta,-a,ply+1);
        if(v>=beta)return v; if(v>a)a=v;
      }
      return a;
    }
    function search(st,depth,a,beta,ply){
      const check=inCheck(st,st.turn); if(check&&ply<30)depth++;
      if(depth<=0)return quiet(st,a,beta,ply);
      if((++nodes&1023)===0&&Date.now()>deadline)throw STOP;
      if(st.half>=100)return 0;
      let any=false;
      for(const m of order(pseudo(st),ply)){
        const n=apply(st,m); if(inCheck(n,st.turn))continue; any=true;
        const v=n.half>=4&&seen.has(key(n))?0:-search(n,depth-1,-beta,-a,ply+1);
        if(v>=beta){ if(!m.cap)killers[ply]=m.from*200+m.to; return v; }
        if(v>a)a=v;
      }
      return any?a:(check?-MATE+ply:0);
    }
    const root=legal(s); if(!root.length)return null;
    let best=order(root,0)[0], score=0, depth=0;
    try{
      for(let d=1;d<=30;d++){
        let a=-Infinity, cur=null;
        for(const m of order(root,0,best)){
          const n=apply(s,m);
          const v=n.half>=4&&seen.has(key(n))?0:-search(n,d-1,-Infinity,-a,1);
          if(v>a){a=v;cur=m; if(d>1){best=m;score=v;}}
        }
        best=cur;score=a;depth=d;
        if(Math.abs(a)>MATE-100||Date.now()>deadline-ms*0.5)break;
      }
    }catch(e){ if(e!==STOP)throw e; }
    return {move:best,score,depth,nodes};
  }
  return {fromFEN,start,legal,apply,inCheck,status,key,think,color,sq};
}
if(typeof module!=='undefined')module.exports=ChessCore;
