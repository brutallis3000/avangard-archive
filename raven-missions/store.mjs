import {DatabaseSync} from 'node:sqlite';
import {newState} from './service.mjs';
export function openStore(file,settings){
  const db=new DatabaseSync(file);db.exec('PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS state (id INTEGER PRIMARY KEY CHECK(id=1), body TEXT NOT NULL);');
  const read=db.prepare('SELECT body FROM state WHERE id=1');
  const save=db.prepare('UPDATE state SET body=? WHERE id=1');
  db.prepare('INSERT OR IGNORE INTO state VALUES(1,?)').run(JSON.stringify(newState(settings)));
  function get(){return JSON.parse(read.get().body);}
  function mutate(fn){db.exec('BEGIN IMMEDIATE');try{const s=get();const result=fn(s);save.run(JSON.stringify(s));db.exec('COMMIT');return result;}catch(e){db.exec('ROLLBACK');throw e;}}
  return {get,mutate,close:()=>db.close()};
}
