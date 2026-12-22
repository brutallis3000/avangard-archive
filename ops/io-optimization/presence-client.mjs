// Candidate adapter for the actual deployed client. No automatic startup or project selection.
// Supply the existing GrimoireBridge.gameClient for enrolled accounts. Guests use a separate
// secondary-project client configured with persistSession:false and autoRefreshToken:false.
export function createPresence({submit, read, session, mode, visible = () => !document.hidden,
  interval = 40000, schedule = setTimeout, cancel = clearTimeout, publish = () => {}}) {
  if (!Number.isFinite(interval) || interval < 30000 || interval > 60000) throw Error('invalid heartbeat interval');
  let timer, running = false, epoch = 0, pending = null, rerun = false;
  function scheduleNext() {
    if (!running || !visible()) return;
    if (timer !== undefined) cancel(timer);
    timer = schedule(() => {timer = undefined; void tick()}, interval);
  }
  function tick() {
    if (!running || !visible()) return Promise.resolve();
    if (pending) {rerun=true;return pending;}
    if (timer !== undefined) {cancel(timer);timer=undefined;}
    const gen=epoch;
    pending=(async()=>{
      try {
        const s=await session();
        if (!running || gen!==epoch || !visible()) return;
        const m=mode();
        if (!['online','pve','raven','pvp','leave'].includes(m)) throw Error('invalid mode');
        const result=s?.user?.id&&!s.user.is_anonymous ? await submit(s,m) : await read();
        if (running&&gen===epoch&&visible()) publish(result);
      } catch {
        // Leave the last successful counts visible; do not retry in a tight loop.
      }
    })().finally(()=>{
      pending=null;
      if(running&&rerun&&visible()){rerun=false;void tick();}
      else {rerun=false;scheduleNext();}
    });
    return pending;
  }
  function start(){if(!running){running=true;epoch++;void tick();}}
  function stop(){running=false;epoch++;rerun=false;if(timer!==undefined)cancel(timer);timer=undefined;}
  function change(){epoch++;if(running&&visible())return tick();}
  function visibility(){if(!visible()){epoch++;if(timer!==undefined)cancel(timer);timer=undefined;rerun=false;}else if(running)void tick();}
  return {start, stop, change, visibility, tick};
}
