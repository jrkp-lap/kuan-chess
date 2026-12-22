const C=require('./engine.js')(), assert=require('assert');
const perft=(s,d)=>d?C.legal(s).reduce((n,m)=>n+perft(C.apply(s,m),d-1),0):1;
assert.strictEqual(perft(C.start(),4),197281);
assert.strictEqual(perft(C.fromFEN('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1'),3),97862);
assert.strictEqual(perft(C.fromFEN('8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1'),4),43238);
assert.strictEqual(perft(C.fromFEN('rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8'),3),62379);
const r=C.think(C.fromFEN('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1'),[],1000);
assert.strictEqual(r.move.to,C.sq(3,7));
const g=C.think(C.start(),[],3000); console.log('ผ่านหมด | depth ใน 3 วิ:',g.depth,'nodes:',g.nodes);
