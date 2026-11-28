
(function () {
  "use strict";

  const DB_NAME = "nems-binary-storage";
  const DB_VERSION = 1;
  const STORE_NAME = "binary";

  let databasePromise;

  function openDatabase() {
    if (databasePromise) return databasePromise;

    databasePromise = new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        reject(new Error("IndexedDB is not supported by this browser."));
        return;
      }

      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;

        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: "key" });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        databasePromise = null;
        reject(request.error);
      };

      request.onblocked = () => {
        reject(new Error("NEMS binary storage is blocked by another connection."));
      };
    });

    return databasePromise;
  }

  async function transact(mode, operation) {
    const db = await openDatabase();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, mode);
      const store = transaction.objectStore(STORE_NAME);

      let result;

      try {
        result = operation(store);
      } catch (error) {
        reject(error);
        return;
      }

      transaction.oncomplete = () => resolve(result?.result);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  }

  const NEMSBinaryStore = {
    async put(key, file) {
      if (!key || !file) {
        throw new Error("A storage key and file are required.");
      }

      return transact("readwrite", store =>
        store.put({
          key: String(key),
          blob: file,
          name: file.name || "file",
          type: file.type || "application/octet-stream",
          size: file.size || 0,
          updatedAt: new Date().toISOString()
        })
      );
    },

    async get(key) {
      if (!key) return null;

      const db = await openDatabase();

      return new Promise((resolve, reject) => {
        const transaction = db.transaction(STORE_NAME, "readonly");
        const request = transaction.objectStore(STORE_NAME).get(String(key));

        request.onsuccess = () => resolve(request.result || null);
        request.onerror = () => reject(request.error);
      });
    },

    async delete(key) {
      if (!key) return;

      return transact("readwrite", store =>
        store.delete(String(key))
      );
    },

    async deleteMany(keys) {
      const uniqueKeys = [...new Set((keys || []).filter(Boolean).map(String))];

      if (!uniqueKeys.length) return;

      return transact("readwrite", store => {
        uniqueKeys.forEach(key => store.delete(key));
      });
    },

    async has(key) {
      return Boolean(await this.get(key));
    },

    async getBlob(key) {
      const record = await this.get(key);
      return record?.blob || null;
    },

    async getObjectURL(key) {
      const blob = await this.getBlob(key);
      return blob ? URL.createObjectURL(blob) : null;
    },

    async download(key, filename) {
      const record = await this.get(key);

      if (!record?.blob) {
        throw new Error("The requested file could not be found.");
      }

      const url = URL.createObjectURL(record.blob);
      const anchor = document.createElement("a");

      anchor.href = url;
      anchor.download = filename || record.name || "download";

      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();

      setTimeout(() => URL.revokeObjectURL(url), 1500);
    }
  };

  window.NEMSBinaryStore = NEMSBinaryStore;
})();
