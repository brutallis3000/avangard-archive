from pathlib import Path
p=Path(__file__).parent
s=(p.parent/'existing-summon-lab/rules.mjs').read_text()
def last(a,b):
 global s
 assert a in s,a
 i=s.rindex(a); s=s[:i]+b+s[i+len(a):]
def replace(a,b):
 global s
 assert s.count(a)==1,(a,s.count(a))
 s=s.replace(a,b)
last('const dead=ours.filter','const formation=duel.magic.formationTest||0, fn=formation?lane(ours,r).filter(v=>!isToken(v)).length:n, fq=formation?lane(theirs,r).filter(v=>!isToken(v)).length:q;\n const dead=ours.filter')
# Formation conditions only. Keep real counts for mass damage, swarm, row occupancy, numerical superiority.
last('if(i===194&&n===1)total+=patch017?3:2;', 'if(i===194&&fn===1)total+=patch017?3:2;')
last('case 5:if(theirs.includes(110))total+=3;else if(!classic&&n===1)total++;break;', 'case 5:if(theirs.includes(110))total+=3;else if(!classic&&fn===1)total++;break;')
last('case 123:total+=3*(n===1)+Number(ours.includes(19));break;', 'case 123:total+=3*(fn===1)+Number(ours.includes(19));break;')
last('case 124:total+=(balance53?2:3)*(q>0&&n<=2);break;', 'case 124:total+=(balance53?2:3)*(q>0&&fn<=2);break;')
last('case 127:total+=2*(n===2);break;', 'case 127:total+=2*(fn===2);break;')
last('case 131:total+=2*(q===1||q===2)+2*ours.includes(85);break;', 'case 131:total+=2*(fq===1||fq===2)+2*ours.includes(85);break;')
last('case 134:total+=q===1?3:patch613&&q===2?(patch019?2:1):0;break;', 'case 134:total+=fq===1?3:patch613&&fq===2?(patch019?2:1):0;break;')
last('case 162:total+=2*(n===2);break;', 'case 162:total+=2*(fn===2);break;')
last('case 164:total+=3*(theirs.some(v=>order.includes(v))||q===1);break;', 'case 164:total+=3*(theirs.some(v=>order.includes(v))||fq===1);break;')
last('case 157:total+=3*Number(ours.includes(77))+Number(n===1);break;', 'case 157:total+=3*Number(ours.includes(77))+Number(fn===1);break;')
last('case 11:case 17:case 19:case 36:case 62:case 68:case 93:if(n===1)', 'case 11:case 17:case 19:case 36:case 62:case 68:case 93:if(fn===1)')
last('case 12:case 39:case 96:if(n===2)', 'case 12:case 39:case 96:if(fn===2)')
last('case 21:if(q===1||(!classic&&n===1))','case 21:if(fq===1||(!classic&&fn===1))')
last('case 81:if(n===3)', 'case 81:if(fn===3)')
last('case 110:if(n===1)', 'case 110:if(fn===1)')
replace('case 105:if(n===1&&among(2,v=>lane(ours,row(v)).length===1))total+=4;break', 'case 105:if(fn===1&&(!formation||!isToken(i))&&among(2,v=>(!formation||!isToken(v))&&lane(ours,row(v)).filter(x=>!formation||!isToken(x)).length===1))total+=4;break')
replace('case 107:if(n===2)total+=r===1?4:2;break', '''case 107:
 if(!formation){if(n===2)total+=r===1?4:2}
 else if(!isToken(i)){
  if(formation===1){if(fn===2)total+=r===1?4:2}
  else if(r===1){if(among(1,v=>!isToken(v)&&row(v)===1))total+=4}
  else if(fn>=2&&among(2,v=>!isToken(v)&&row(v)===r))total+=2
 }
 break''')
replace('const enemies=B(1-side).filter(v=>pos(1-side,v)===pos(side,134))','const enemies=B(1-side).filter(v=>pos(1-side,v)===pos(side,134)&&(!duel.magic.formationTest||!isToken(v)))')
(p/'rules.mjs').write_text(s)
