(function(root){'use strict';
 function shuffle(list){const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
 function allocate(game){if(game.deck.length<game.players.length)throw Error('Not enough cards');game.assignments=game.players.map(()=>({id:game.deck.shift(),questions:0,outcome:null}));game.turn=(game.round-1)%game.players.length;game.phase='ready';game.deadline=null;game.undo=null;}
 function create(names,category,rounds,cards){const pool=cards.filter(c=>category==='mix'||c.category===category);const game={version:1,players:names.map(name=>({name})),category,rounds,round:1,turn:0,phase:'ready',deadline:null,deck:shuffle(pool.map(c=>c.id)),assignments:[],records:[],undo:null};allocate(game);return game;}
 function snapshot(game){const copy=JSON.parse(JSON.stringify({...game,undo:null}));copy.phase='ready';copy.deadline=null;return copy;}
 function act(game,type){
  if(!game||game.phase!=='card'||!['question','guessed','passed','replace'].includes(type))return false;
  const a=game.assignments[game.turn];if(a.outcome)return false;if(type==='replace'&&!game.deck.length)return false;
  game.undo=snapshot(game);
  if(type==='replace'){a.id=game.deck.shift();a.questions=0;game.phase='ready';game.deadline=null;return true;}
  if(type!=='passed')a.questions++;
  if(type==='guessed'||type==='passed'){a.outcome=type;game.records.push({round:game.round,player:game.turn,id:a.id,questions:a.questions,outcome:type});}
  if(game.assignments.every(a=>a.outcome)){game.phase=game.round===game.rounds?'final':'round-result';game.deadline=null;return true;}
  for(let k=1;k<=game.players.length;k++){const next=(game.turn+k)%game.players.length;if(!game.assignments[next].outcome){game.turn=next;break;}}
  game.phase='ready';game.deadline=null;return true;
 }
 function stats(game,p){const solved=game.records.filter(r=>r.player===p&&r.outcome==='guessed');return {points:solved.length,questions:solved.reduce((s,r)=>s+r.questions,0)};}
 function leaders(game){const all=game.players.map((_,p)=>stats(game,p)),best=Math.max(...all.map(s=>s.points)),fewest=Math.min(...all.filter(s=>s.points===best).map(s=>s.questions));return all.map((s,p)=>({...s,p})).filter(s=>s.points===best&&s.questions===fewest).map(s=>s.p);}
 function validate(g,cards,checkUndo=true){
  if(!g||g.version!==1||!Array.isArray(g.players)||![2,3].includes(g.players.length)||!['mix',...new Set(cards.map(c=>c.category))].includes(g.category)||![1,3,5].includes(g.rounds)||!Number.isInteger(g.round)||g.round<1||g.round>g.rounds||!Number.isInteger(g.turn)||g.turn<0||g.turn>=g.players.length||!['ready','countdown','card','round-result','final'].includes(g.phase))return false;
  if(g.players.some(p=>!p||typeof p.name!=='string'||!p.name.trim()||p.name.length>24)||new Set(g.players.map(p=>p.name.toLocaleLowerCase())).size!==g.players.length)return false;
  const validIds=new Set(cards.filter(c=>g.category==='mix'||c.category===g.category).map(c=>c.id));
  if(!Array.isArray(g.deck)||g.deck.length>cards.length||new Set(g.deck).size!==g.deck.length||g.deck.some(id=>!validIds.has(id))||!Array.isArray(g.assignments)||g.assignments.length!==g.players.length||new Set(g.assignments.map(a=>a?.id)).size!==g.players.length)return false;
  if(g.assignments.some(a=>!a||!validIds.has(a.id)||g.deck.includes(a.id)||!Number.isInteger(a.questions)||a.questions<0||a.questions>10000||![null,'guessed','passed'].includes(a.outcome)))return false;
  if(!Array.isArray(g.records)||g.records.length>g.players.length*g.rounds||new Set(g.records.map(r=>r?.id)).size!==g.records.length)return false;
  if(g.records.some(r=>!r||!validIds.has(r.id)||g.deck.includes(r.id)||!Number.isInteger(r.round)||r.round<1||r.round>g.round||!Number.isInteger(r.player)||r.player<0||r.player>=g.players.length||!Number.isInteger(r.questions)||r.questions<0||r.questions>10000||!['guessed','passed'].includes(r.outcome)||(r.outcome==='guessed'&&r.questions<1)))return false;
  for(let round=1;round<g.round;round++)if(new Set(g.records.filter(r=>r.round===round).map(r=>r.player)).size!==g.players.length)return false;
  for(let p=0;p<g.players.length;p++){const a=g.assignments[p],records=g.records.filter(r=>r.round===g.round&&r.player===p);if(records.length!==(a.outcome?1:0))return false;if(a.outcome&&(records[0].id!==a.id||records[0].questions!==a.questions||records[0].outcome!==a.outcome))return false;}
  const finished=g.assignments.every(a=>a.outcome);
  if(g.phase==='final'?(!finished||g.round!==g.rounds):g.phase==='round-result'?(!finished||g.round>=g.rounds):(finished||g.assignments[g.turn].outcome!==null))return false;
  if(g.phase==='countdown'?(!Number.isFinite(g.deadline)||g.deadline<=0):g.deadline!==null)return false;
  if(checkUndo&&g.undo!==null){if(!g.undo||g.undo.undo!==null||!validate(g.undo,cards,false)||g.undo.phase!=='ready')return false;}
  return true;
 }
 const api={shuffle,allocate,create,act,stats,leaders,validate};root.ForeheadGame=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
