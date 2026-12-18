from pathlib import Path
p=Path(__file__).parent
s=(p.parent/'formation-lab/rules.mjs').read_text()
def repl(a,b):
 global s
 assert a in s,a
 i=s.rindex(a);s=s[:i]+b+s[i+len(a):]
repl('power=(s,i,losses)=>strength(i,B(s),B(1-s),losses)','power=(s,i,losses,trace)=>strength(i,B(s),B(1-s),losses,trace)')
repl('function strength(i,ours,theirs,losses){','function strength(i,ours,theirs,losses,trace){')
repl(' for(const j of ours){if(j===i||changed.includes(j)||statusOf(ours,j).mute||divine(j)&&godSuppressed(ours))continue;const x=row(j);',''' const auraStart=total,auraMode=duel.magic.auraTest||0;
 // Only previously uncapped mass buffs are restricted by policies 1 and 2.
 // First eligible targets = board/play order; gods and source excluded.
 const massEligible=(source,eligible)=>{
   if(auraMode!==1&&auraMode!==2)return eligible(i);
   const xs=ours.filter(v=>v!==source&&!divine(v)&&eligible(v));
   if(auraMode===1)return xs.slice(0,3).includes(i);
   return !isToken(i)?xs.includes(i):xs.find(isToken)===i;
 };
 for(const j of ours){if(j===i||changed.includes(j)||statusOf(ours,j).mute||divine(j)&&godSuppressed(ours))continue;const x=row(j);''')
repl('case 1:case 87:case 99:if(power<=4)total+=1;break;','case 1:case 87:case 99:if(massEligible(j,v=>basePower[v]<=4))total+=1;break;')
repl('case 9:case 56:case 79:case 82:case 103:if(x===r)total+=1;break;','case 9:case 56:case 79:case 82:case 103:if(massEligible(j,v=>row(v)===x))total+=1;break;')
repl('case 10:if(power<=5&&(classic||x===r))total+=classic?2:1;break;','case 10:if(massEligible(j,v=>basePower[v]<=5&&(classic||row(v)===x)))total+=classic?2:1;break;')
repl('case 90:if(x!==r)total+=classic?2:1;break;','case 90:if(massEligible(j,v=>row(v)!==x))total+=classic?2:1;break;')
repl('case 100:if(building || i===2)total+=2;break;','case 100:if(massEligible(j,v=>[28,29,30,31,97,98,99,100,101,102,103].includes(v)||v===2))total+=2;break;')
repl(' const safe=(!patch613&&i===137)||rowProtected(ours,r);',''' if(auraMode===3&&isToken(i))total=auraStart+Math.min(2,total-auraStart);
 if(trace)trace.aura=total-auraStart;
 const safe=(!patch613&&i===137)||rowProtected(ours,r);''')
(p/'rules.mjs').write_text(s)
