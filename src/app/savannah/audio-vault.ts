// Completed audio segments and their transcription receipts share one durable store.
export type AudioSegment = { id: string; meetingId: string; at: number; audio: Blob; text?: string };
const DB = "savannah-audio-vault-v1";
const STORAGE_TIMEOUT_MS = 8000;
function openVault(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => {
      const store = request.result.createObjectStore("segments", { keyPath: "id" });
      store.createIndex("meetingId", "meetingId");
    };
    let settled = false;
    const finish = (error?: unknown) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (error) reject(error); else resolve(request.result);
    };
    const timer = setTimeout(() => finish(new Error("Audio storage open timed out")), STORAGE_TIMEOUT_MS);
    request.onsuccess = () => { if (settled) request.result.close(); else finish(); };
    request.onerror = () => finish(request.error || new Error("Audio storage open failed"));
    request.onblocked = () => finish(new Error("Audio storage is blocked"));
  });
}
async function run<T>(mode: IDBTransactionMode, operation: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openVault();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction("segments", mode);
      const request = operation(tx.objectStore("segments"));
      const timer = setTimeout(() => {
        try { tx.abort(); } catch { /* transaction may already have ended */ }
        reject(new Error("Audio storage transaction timed out"));
      }, STORAGE_TIMEOUT_MS);
      tx.oncomplete = () => { clearTimeout(timer); resolve(request.result); };
      tx.onabort = tx.onerror = () => { clearTimeout(timer); reject(tx.error || request.error || new Error("Audio storage failed")); };
    });
  } finally { db.close(); }
}
export async function saveAudio(segment: AudioSegment) { await run("readwrite", store => store.put(segment)); }
export async function readAudio(meetingId: string): Promise<AudioSegment[]> {
  const rows = await run<AudioSegment[]>("readonly", store => store.index("meetingId").getAll(meetingId));
  return rows.sort((a,b) => a.at-b.at || a.id.localeCompare(b.id));
}
export async function checkAudioVault() { await run("readonly", store => store.count()); }
