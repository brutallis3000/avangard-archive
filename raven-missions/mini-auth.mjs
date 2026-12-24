const encoder=new TextEncoder();
const hmac=async(key,data)=>{const k=await crypto.subtle.importKey('raw',typeof key==='string'?encoder.encode(key):key,{name:'HMAC',hash:'SHA-256'},false,['sign']);return new Uint8Array(await crypto.subtle.sign('HMAC',k,encoder.encode(data)));};
const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
export function timingEqual(a,b){if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let n=0;for(let i=0;i<a.length;i++)n|=a.charCodeAt(i)^b.charCodeAt(i);return n===0;}
export async function validateInitData(raw,token,now=Date.now()){
 if(typeof raw!=='string'||raw.length<20||raw.length>16_000||!token)return null;
 const p=new URLSearchParams(raw);const keys=[...p.keys()];if(new Set(keys).size!==keys.length)return null;
 const hash=p.get('hash')??'';if(!/^[a-f0-9]{64}$/i.test(hash))return null;p.delete('hash');
 const check=[...p.entries()].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([k,v])=>`${k}=${v}`).join('\n');
 const secret=await hmac('WebAppData',token),computed=hex(await hmac(secret,check));if(!timingEqual(hash.toLowerCase(),computed))return null;
 const at=Number(p.get('auth_date'))*1000;if(!Number.isSafeInteger(at)||at<now-60*60*1000||at>now+60_000)return null;
 try{const u=JSON.parse(p.get('user')??'null');if(!u||!Number.isSafeInteger(u.id)||u.id<=0||u.is_bot)return null;return {id:u.id,name:String(u.first_name??'').slice(0,100)};}catch{return null;}
}
