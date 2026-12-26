const Sudoku = (() => {
  const digits = [1,2,3,4,5,6,7,8,9];
  const cells = Array.from({length:81}, (_, i) => i);
  const groups = [
    ...digits.map(n => cells.filter(i => Math.floor(i/9) === n-1)),
    ...digits.map(n => cells.filter(i => i%9 === n-1)),
    ...digits.map(n => cells.filter(i => Math.floor(i/27)*3 + Math.floor(i%9/3) === n-1))
  ];
  const peers = cells.map(i => [...new Set(groups.filter(g=>g.includes(i)).flat())].filter(j=>j!==i));
  // 固定种子保证每日题在各设备上相同。
  function random(seed) {
    let s = 2166136261;
    for (const ch of String(seed)) s = Math.imul(s ^ ch.charCodeAt(0), 16777619);
    return () => {
      s = (Math.imul(1664525,s) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  function shuffle(list, rng) {
    const a = list.slice();
    for(let i=a.length-1; i>0; i--){
      const j = Math.floor(rng()*(i+1));
      [a[i],a[j]]=[a[j],a[i]];
    }
    return a;
  }
  function choices(board, i) {
    let used = 0;
    for(const j of peers[i]) used |= 1 << board[j];
    return digits.filter(n=>!(used & (1 << n)));
  }
  // 从候选最少的格子开始搜索，找到第二个解即可判定不唯一。
  function solve(input, limit=2, rng=null) {
    const board = input.slice(), answers = [];
    if(cells.some(i=>board[i] && peers[i].some(j=>board[j]===board[i]))) return [];
    function search() {
      let index=-1, options;
      for(const i of cells) {
        if(board[i]) continue;
        const possible = choices(board,i);
        if(!possible.length) return;
        if(!options || possible.length < options.length) {
          index=i; options=possible;
          if(options.length===1) break;
        }
      }
      if(index<0) { answers.push(board.slice()); return; }
      for(const n of rng ? shuffle(options,rng) : options) {
        board[index]=n;
        search();
        board[index]=0;
        if(answers.length>=limit) return;
      }
    }
    search();
    return answers;
  }
  function step(board, preferred=-1) {
    const c = cells.map(i=>board[i] ? [] : choices(board,i));
    const order = preferred<0 ? cells : [preferred,...cells.filter(i=>i!==preferred)];
    for(const i of order) if(c[i].length===1) return {i,n:c[i][0]};
    for(const i of order) for(const n of c[i]) {
      const unit = groups.findIndex(g=>g.includes(i) && !g.some(j=>j!==i && c[j].includes(n)));
      if(unit>=0) return {i,n,unit};
    }
    return null;
  }
  // 只对整宫带、带内行列和数字做等价置换，保留题目的唯一解。
  function puzzle(bank, level, seed) {
    const rng = random(seed);
    const pick = bank[level][Math.floor(rng()*bank[level].length)];
    const trio = () => shuffle([0,1,2],rng);
    const axis = () => trio().flatMap(b=>trio().map(x=>3*b+x));
    const rows=axis(), cols=axis(), map=[0,...shuffle(digits,rng)], flip=rng()<0.5;
    const given = rows.flatMap(r=>cols.map(c=>map[pick[flip ? c*9+r : r*9+c]]));
    return {given,answer:solve(given,1)[0]};
  }
  return {digits,cells,groups,peers,random,shuffle,solve,step,puzzle};
})();
if(typeof module!=='undefined') module.exports=Sudoku;
