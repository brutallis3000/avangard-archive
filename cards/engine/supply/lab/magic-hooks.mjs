// All interventions are in a worker-local copy. Turn, swap and scoring code
// shared with the lab. Only seat with id 1 can have spells in this experiment.
export function instrument(src){
 function swap(from,to){
   if(!src.includes(from))throw Error(from)
   src=src.replace(from,to)
 }
 swap('if(k===\'pass\')g.pass[side]=true',`
 const z=arc(g)
 const lead=()=>z.score(side)-z.score(opp)
 const initial=lead(), passed=g.pass[opp]
 if(k==='pass'&&g.turn===1&&h.length){
   const only=h.every(isSpell)
   const noLegal=only&&h.every(i=>!z.options(side,i).length)
   const behind=initial<=0
   g.audit.passes.push([Number(only),Number(noLegal),Number(behind),h.length])
 }
 if(k==='pass')g.pass[side]=true`)
 swap('if(!h.length)g.pass[side]=true',`
 if(g.turn===1){
   const result=arc(g)
   const gain=result.score(side)-result.score(opp)-initial
   g.audit.events.push([i,gain,Number(passed)])
   const r=g.rounds.length
   if(isSpell(i)){
     g.castNumber=(g.castNumber||0)+1
     if(g.method==='tempo' && !passed && h.length && !g.audit.extra[r]){
       g.audit.extra[r]=true;g.again=true
     }
     if(g.stocks[side].length && (g.method==='always'||g.method==='second'&&g.castNumber===2||g.method==='once'&&!g.audit.draws.length||g.method==='round'&&!g.audit.draws.includes(r))){
       const stock=g.stocks[side]
       h.push(stock.splice(g.bonusRnd(stock.length),1)[0])
       g.audit.draws.push(r)
     }
   }
 }
 if(!h.length)g.pass[side]=true`)
 swap('}else g.turn=g.pass[0]?', '}else if(g.again)g.again=false;else g.turn=g.pass[0]?')
 return src
}
