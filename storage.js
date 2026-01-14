/* storage.js
 * IndexedDB wrapper for logs storage.
 * - No external dependencies
 * - Handles demo data on first run
 */

(() => {
  const DB_NAME = 'couple_conflict_log';
  const DB_VERSION = 1;
  const STORE_NAME = 'logs';

  const openDB = () =>
    new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          store.createIndex('date', 'date', { unique: false });
          store.createIndex('createdAt', 'createdAt', { unique: false });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });

  const withStore = async (mode, callback) => {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, mode);
      const store = tx.objectStore(STORE_NAME);
      const request = callback(store);
      tx.oncomplete = () => resolve(request?.result);
      tx.onerror = () => reject(tx.error);
    });
  };

  const getAllLogs = async () => {
    const logs = await withStore('readonly', (store) => store.getAll());
    return (logs || []).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  };

  const getLog = (id) => withStore('readonly', (store) => store.get(id));

  const saveLog = (log) => withStore('readwrite', (store) => store.put(log));

  const deleteLog = (id) => withStore('readwrite', (store) => store.delete(id));

  const clearLogs = () => withStore('readwrite', (store) => store.clear());

  const countLogs = () => withStore('readonly', (store) => store.count());

  const initDemoIfEmpty = async () => {
    const count = await countLogs();
    if (count > 0) return;
    const now = new Date();
    const iso = now.toISOString();
    const demoLog = {
      id: `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
        now.getDate(),
      ).padStart(2, '0')}-${String(now.getHours()).padStart(2, '0')}${String(
        now.getMinutes(),
      ).padStart(2, '0')}`,
      createdAt: iso,
      updatedAt: iso,
      date: iso.slice(0, 10),
      timeStart: iso.slice(11, 16),
      timeEnd: '',
      place: '自宅',
      attendees: ['wife', 'me', 'child'],
      trigger: '家事分担',
      preContext: '寝かしつけ後の家事分担の相談中。',
      partnerSpeech: '「今は疲れているから、後で話そう。」',
      partnerActionObserved: ['無口', 'ため息'],
      mySpeech: '「明日の段取りだけ決めたい。」',
      myProposal: '「明日は交代制でやろう。」',
      conflictPivot: '今やるか明日やるかで口論になった。',
      escalationTimeline: ['無口', '言い争い', '退避'],
      result: '一時中断',
      childImpact: 'なし',
      evidence: {
        line: false,
        screenshot: false,
        audio: false,
        photo: false,
        otherText: '',
      },
      notes: '深夜のため会話は短め。',
    };
    await saveLog(demoLog);
  };

  window.storageAPI = {
    getAllLogs,
    getLog,
    saveLog,
    deleteLog,
    clearLogs,
    countLogs,
    initDemoIfEmpty,
  };
})();
