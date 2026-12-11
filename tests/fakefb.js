// Firebase SIMULADO dentro del navegador de prueba. Habla con un "servidor" que corre en node (window.__srv),
// así dos celulares de prueba comparten la misma nube sin tocar el Firebase real del grupo.
(function () {
  const subs = {}; let subN = 0, authCbs = [], user = JSON.parse(localStorage.getItem('__fbUser') || 'null');
  const TS = ms => ({ __ms: ms, toMillis() { return this.__ms; } });
  const fix = o => {
    if (o && typeof o === 'object') {
      if (o.__ts != null) return TS(o.__ts);
      if (o.__bytes != null) { const b = o.__bytes; return { toUint8Array: () => Uint8Array.from(atob(b), c => c.charCodeAt(0)) }; }
      for (const k in o) o[k] = fix(o[k]);
    }
    return o;
  };
  const err = c => { const e = new Error(c); e.code = c; return e; };
  const call = async (op, a) => { const j = JSON.parse(await window.__srv(op, JSON.stringify(Object.assign({ user }, a)))); if (j.err) throw err(j.err); return j.res; };
  window.__fbDeliver = (id, changes) => {
    const s = subs[id]; if (!s) return;
    s.next({ docChanges: () => changes.map(c => ({ type: c.type, doc: { id: c.id, metadata: { hasPendingWrites: false }, data: () => fix(JSON.parse(JSON.stringify(c.data))) } })) });
  };
  const setUser = u => { user = u; localStorage.setItem('__fbUser', JSON.stringify(u)); authCbs.forEach(cb => cb(u)); };
  window.__fbFake = {
    initializeApp: () => ({}), getAuth: () => ({}), getFirestore: () => ({}), getRedirectResult: async () => null,
    onAuthStateChanged: (a, cb) => { authCbs.push(cb); setTimeout(() => cb(user), 0); return () => {}; },
    GoogleAuthProvider: class { setCustomParameters() {} },
    signInWithPopup: async () => { setUser(window.__fbNextUser); return { user }; },
    signInWithRedirect: async () => {}, signOut: async () => setUser(null),
    doc: (db, ...p) => ({ path: p.join('/') }), collection: (db, ...p) => ({ path: p.join('/') }),
    where: (f, op, v) => ({ f, op, v }),
    query: (c, w) => ({ path: c.path, min: w.v && w.v.__ms, w: { f: w.f, op: w.op, v: w.v && w.v.__ms != null ? w.v.__ms : w.v } }),
    Timestamp: { fromMillis: TS }, serverTimestamp: () => ({ __server: 1 }),
    Bytes: { fromUint8Array: u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return { __bytes: btoa(s) }; } },
    onSnapshot: (q, next, onErr) => { const id = ++subN; subs[id] = { next, onErr }; call('sub', { id, path: q.path, min: q.min }).catch(e => onErr(e)); return () => { delete subs[id]; call('unsub', { id }).catch(() => {}); }; },
    getDoc: async r => { const d = await call('get', { path: r.path }); return { exists: () => !!d, data: () => fix(d) }; },
    setDoc: async (r, d) => call('set', { writes: [[r.path, d]] }),
    deleteDoc: async r => call('del', { path: r.path }),
    getDocs: async c => { const l = await call('list', { path: c.path, w: c.w }); return { docs: l.map(([id, d]) => ({ id, data: () => fix(d) })) }; },
    writeBatch: () => { const w = []; return { set: (r, d) => w.push([r.path, d]), commit: () => call('set', { writes: w }) }; }
  };
})();
