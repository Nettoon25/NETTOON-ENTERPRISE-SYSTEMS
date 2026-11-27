/* NEMS local binary storage — IndexedDB-backed blobs for profile images and repository files. */
(function () {
  const DB_NAME = 'nems-binary-storage-v1';
  const STORE = 'blobs';
  let dbPromise;

  function open() {
    if (!('indexedDB' in window)) return Promise.reject(new Error('IndexedDB is not available in this browser.'));
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains(STORE)) database.createObjectStore(STORE, { keyPath: 'key' });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => { dbPromise = null; reject(request.error || new Error('Unable to open local binary storage.')); };
      request.onblocked = () => reject(new Error('Local binary storage is blocked by another open tab. Close other NEMS tabs and retry.'));
    });
    return dbPromise;
  }

  function transaction(mode, operation) {
    return open().then(database => new Promise((resolve, reject) => {
      const tx = database.transaction(STORE, mode);
      const store = tx.objectStore(STORE);
      let result;
      try { result = operation(store); } catch (error) { reject(error); return; }
      tx.oncomplete = () => resolve(result && typeof result === 'object' && 'result' in result ? result.result : result);
      tx.onerror = () => reject(tx.error || new Error('Local binary storage transaction failed.'));
      tx.onabort = () => reject(tx.error || new Error('Local binary storage transaction was aborted.'));
    }));
  }

  window.NEMSBinaryStore = {
    put(key, blob) {
      if (!(blob instanceof Blob)) return Promise.reject(new TypeError('Binary storage accepts a File or Blob.'));
      return transaction('readwrite', store => store.put({ key: String(key), blob, type: blob.type || 'application/octet-stream', size: blob.size, updatedAt: new Date().toISOString() }));
    },
    get(key) {
      return transaction('readonly', store => store.get(String(key))).then(record => record || null);
    },
    delete(key) {
      return transaction('readwrite', store => store.delete(String(key)));
    }
  };
})();
