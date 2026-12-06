/* Consent is checked both when an action begins and before any metadata leaves the page. */
(() => {
  const noop = { mark(){}, value(){}, finish(){return ''}, payload(){return {}} };
  let flowKey, flowId, flowOwner;
  function begin(kind, draftKey) {
    try {
      const owner = window.diaryMetrics?.diagnosticOwner();
      if (!owner || !window.DIARY_API_BASE) return noop;
      if (!flowId || owner !== flowOwner || flowKey !== draftKey || draftKey == null) {
        flowKey = draftKey;
        flowOwner = owner;
        flowId = crypto.randomUUID();
      }
      const meta = { visitor_id:owner, flow_id:flowId, trace_id:crypto.randomUUID() };
      const marks = {}, start = performance.now();
      let closed = false;
      const elapsed = () => Math.min(600000, Math.round(performance.now()-start));
      const allowed = () => {
        try { return window.diaryMetrics.diagnosticOwner() === owner; } catch { return false; }
      };
      function report(outcome) {
        if (!allowed()) return '';
        try {
          void fetch(window.DIARY_API_BASE+'/metrics/trace', {
            method:'POST', headers:{'Content-Type':'application/json'}, keepalive:true,
            body:JSON.stringify({meta,kind,outcome,elapsed:elapsed(),marks})
          }).catch(()=>{});
        } catch {}
        return ' 排查编号 '+meta.trace_id;
      }
      // Capture a slow or interrupted action even if no terminal response arrives.
      const slow = setTimeout(()=>{if (!closed) report('pending')},15000);
      const leave = () => finish('left');
      window.addEventListener('pagehide',leave);
      function finish(outcome) {
        if (closed) return '';
        closed=true;
        clearTimeout(slow);
        window.removeEventListener('pagehide',leave);
        return report(outcome);
      }
      return {
        mark(name){if (!closed && !(name in marks)) marks[name]=elapsed()},
        value(name,value){if (!closed && Number.isInteger(value) && value>=0 && value<=600000) marks[name]=value},
        payload(){return allowed()?{_diag:meta}:{}},
        finish
      };
    } catch { return noop; }
  }
  window.beginDiaryTrace = begin;
})();
