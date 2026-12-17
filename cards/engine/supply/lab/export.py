from analysis import *
p=Path(sys.argv[1])
fit=json.loads((p/'fit.json').read_text())
with open(base/'proposed.mjs','w') as f:
 print('// Candidate only. First-pass prices remain available for reproducing the control.',file=f)
 print('export const revised = Object.freeze({',file=f)
 for i in ids:
  value=fit[str(i)]
  assert value['old']==prices[i]
  print(f"  {i}: {value['new']}, // {names[i]}",file=f)
 print('})',file=f)
if (p/'evidence.json').exists():
 (base/'evidence.json').write_bytes((p/'evidence.json').read_bytes())
