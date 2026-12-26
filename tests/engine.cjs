const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const S = require('../engine.js');
const puzzles = vm.runInNewContext(fs.readFileSync('puzzles.js','utf8')+'\npuzzles');

// 独立复核，不调用游戏的候选数和同组索引。
function count(board) {
  const row = Array(9).fill(0), col = row.slice(), box = row.slice();
  const open = [];
  for(let i=0;i<81;i++) {
    const r=Math.floor(i/9), c=i%9, b=3*Math.floor(r/3)+Math.floor(c/3);
    if(!board[i]) {open.push([r,c,b]);continue;}
    const bit=1<<board[i];
    if((row[r]|col[c]|box[b]) & bit) return 0;
    row[r]|=bit; col[c]|=bit; box[b]|=bit;
  }
  function visit(k) {
    if(k===open.length) return 1;
    const [r,c,b]=open[k];
    let total=0, mask=1022 & ~(row[r]|col[c]|box[b]);
    while(mask && total<2) {
      const bit=mask & -mask;
      mask^=bit;
      row[r]^=bit;col[c]^=bit;box[b]^=bit;
      total+=visit(k+1);
      row[r]^=bit;col[c]^=bit;box[b]^=bit;
    }
    return total;
  }
  return visit(0);
}
assert.equal(new Set(puzzles.flat()).size,160);
assert(S.peers.every(p=>p.length===20));
for(const [level,bank] of puzzles.entries()){
  for(const entry of bank){
    const board=Array.from(entry,Number);
    assert.equal(count(board),1);
    const [sol]=S.solve(board);
    assert.equal(count(sol),1);
    let hidden=0;
    while(board.includes(0)){
      const step=S.step(board);
      if(!step) break;
      const {i,n,unit}=step;
      assert.equal(sol[i],n);
      if(unit!==undefined) hidden++;
      board[i]=n;
    }
    assert.equal(board.includes(0)?3:hidden===0?0:hidden<5?1:2,level);
  }
  for(let i=0;i<30;i++){
    const sample=S.puzzle(puzzles,level,i);
    assert.deepEqual(sample,S.puzzle(puzzles,level,i));
    assert.equal(count(sample.given),1);
    assert.equal(count(sample.answer),1);
    assert(sample.given.every((n,j)=>!n || n===sample.answer[j]));
  }
}
console.log('Verified 160 base puzzles and 120 seeded variants.');
