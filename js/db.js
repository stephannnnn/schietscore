// Kleine IndexedDB-wrapper. Alles blijft lokaal op de telefoon.
const DBNAME = 'schijfscan', VERSION = 1;
let dbp;

function open() {
  if (dbp) return dbp;
  dbp = new Promise((res, rej) => {
    const r = indexedDB.open(DBNAME, VERSION);
    r.onupgradeneeded = () => {
      const d = r.result;
      d.createObjectStore('folders', { keyPath: 'id' });
      const c = d.createObjectStore('cards', { keyPath: 'id' });
      c.createIndex('folder', 'folderId');
      d.createObjectStore('photos');
      d.createObjectStore('kv');
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return dbp;
}

async function tx(store, mode, fn) {
  const d = await open();
  return new Promise((res, rej) => {
    const t = d.transaction(store, mode), s = t.objectStore(store);
    let out;
    const r = fn(s);
    if (r) r.onsuccess = () => { out = r.result; };
    t.oncomplete = () => res(out);
    t.onerror = () => rej(t.error);
  });
}

export const db = {
  all: store => tx(store, 'readonly', s => s.getAll()),
  get: (store, key) => tx(store, 'readonly', s => s.get(key)),
  put: (store, val, key) => tx(store, 'readwrite', s => key === undefined ? s.put(val) : s.put(val, key)),
  del: (store, key) => tx(store, 'readwrite', s => s.delete(key)),
  clear: store => tx(store, 'readwrite', s => s.clear()),
  byFolder: id => tx('cards', 'readonly', s => s.index('folder').getAll(id)),
};

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
