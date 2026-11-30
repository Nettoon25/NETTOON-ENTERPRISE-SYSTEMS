
/* NEMS Binary Storage — IndexedDB file persistence. */
(function () {
  "use strict";

  const DB_NAME = "nems-binary-storage";
  const DB_VERSION = 1;
  const STORE_NAME = "binary";

  let databasePromise = null;

  function openDatabase() {
    if (databasePromise) return databasePromise;

    databasePromise = new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        databasePromise = null;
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

      request.onsuccess = () => {
        const db = request.result;

        db.onversionchange = () => {
          db.close();
          databasePromise = null;
        };

        resolve(db);
      };

      request.onerror = () => {
        databasePromise = null;
        reject(request.error || new Error("Unable to open NEMS binary storage."));
      };

      request.onblocked = () => {
        databasePromise = null;
        reject(new Error(
          "NEMS binary storage is blocked by another database connection. Close other NEMS tabs and try again."
        ));
      };
    });

    return databasePromise;
  }

  function transact(mode, operation) {
    return openDatabase().then(db => new Promise((resolve, reject) => {
      let transaction;
      let result;

      try {
        transaction = db.transaction(STORE_NAME, mode);
        const store = transaction.objectStore(STORE_NAME);
        result = operation(store);
      } catch (error) {
        reject(error);
        return;
      }

      transaction.oncomplete = () => {
        if (result && typeof result === "object" && "result" in result) {
          resolve(result.result);
          return;
        }

        if (Array.isArray(result)) {
          resolve(result.map(item =>
            item && typeof item === "object" && "result" in item
              ? item.result
              : undefined
          ));
          return;
        }

        resolve(result);
      };

      transaction.onerror = () => {
        reject(transaction.error || new Error("Binary storage transaction failed."));
      };

      transaction.onabort = () => {
        reject(transaction.error || new Error("Binary storage transaction was aborted."));
      };
    }));
  }

  async function get(key) {
    if (!key) return null;

    const db = await openDatabase();

    return new Promise((resolve, reject) => {
      let transaction;
      let request;

      try {
        transaction = db.transaction(STORE_NAME, "readonly");
        request = transaction.objectStore(STORE_NAME).get(String(key));
      } catch (error) {
        reject(error);
        return;
      }

      transaction.oncomplete = () => resolve(request.result || null);

      transaction.onerror = () => {
        reject(transaction.error || new Error("Unable to retrieve the stored file."));
      };

      transaction.onabort = () => {
        reject(transaction.error || new Error("File retrieval was aborted."));
      };
    });
  }

  const NEMSBinaryStore = {
    async put(key, file) {
      if (!key || !file) {
        throw new Error("A storage key and file are required.");
      }

      if (!(file instanceof Blob)) {
        throw new Error("The supplied file must be a valid Blob or File.");
      }

      const record = {
        key: String(key),
        blob: file,
        name: file.name || "file",
        type: file.type || "application/octet-stream",
        size: file.size || 0,
        updatedAt: new Date().toISOString()
      };

      await transact("readwrite", store => store.put(record));

      return record;
    },

    async get(key) {
      return get(key);
    },

    async delete(key) {
      if (!key) return false;

      await transact("readwrite", store => store.delete(String(key)));

      return true;
    },

    async deleteMany(keys) {
      const uniqueKeys = [
        ...new Set((keys || []).filter(Boolean).map(String))
      ];

      if (!uniqueKeys.length) return true;

      await transact("readwrite", store =>
        uniqueKeys.map(key => store.delete(key))
      );

      return true;
    },

    async has(key) {
      return Boolean(await get(key));
    },

    async getBlob(key) {
      const record = await get(key);
      return record?.blob || null;
    },

    async getObjectURL(key) {
      const blob = await this.getBlob(key);

      return blob ? URL.createObjectURL(blob) : null;
    },

    async download(key, filename) {
      const record = await get(key);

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

      window.setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 1500);

      return true;
    }
  };

  window.NEMSBinaryStore = NEMSBinaryStore;

})();
