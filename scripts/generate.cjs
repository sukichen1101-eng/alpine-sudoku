const fs = require('node:fs');
const {cells,random,shuffle,solve,step}=require('../engine.js');
const rng=random('Alpine bank 1');
const bank=[[],[],[],[]];

function grade(board) {
  const b=board.slice();
  let hidden=0;
  while(b.includes(0)){
    const s=step(b);
    if(!s) return 3;
    if(s.unit!==undefined) hidden++;
    b[s.i]=s.n;
  }
  return hidden===0 ? 0 : hidden<5 ? 1 : 2;
}
while(bank.some(list=>list.length<40)){
  const b=solve(Array(81).fill(0),1,rng)[0];
  const added=new Set();
  for(const i of shuffle(cells,rng)) {
    const prev=b[i]; b[i]=0;
    if(solve(b).length!==1){ b[i]=prev; continue; }
    const count=b.filter(Boolean).length;
    if(count>42) continue;
    const expected=count>=40?0:count>=34?1:count>=29?2:3;
    if(added.size || bank[expected].length===40) continue;
    if(grade(b)===expected) {
      bank[expected].push(b.join(''));
      added.add(expected);
      break;
    }
  }
}
fs.writeFileSync('puzzles.js','const puzzles = '+JSON.stringify(bank,null,2)+';\n');
console.log(bank.map(list=>list.length));
