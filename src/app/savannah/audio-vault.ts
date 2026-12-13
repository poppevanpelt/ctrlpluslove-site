// Completed audio segments and their transcription receipts share one durable store.
export type AudioSegment = { id: string; meetingId: string; at: number; audio: Blob; text?: string };
const DB = "savannah-audio-vault-v1";
function openVault(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => {
      const store = request.result.createObjectStore("segments", { keyPath: "id" });
      store.createIndex("meetingId", "meetingId");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("Audio storage is blocked"));
  });
}
async function run<T>(mode: IDBTransactionMode, operation: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openVault();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction("segments", mode);
      const request = operation(tx.objectStore("segments"));
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = tx.onerror = () => reject(tx.error || request.error || new Error("Audio storage failed"));
    });
  } finally { db.close(); }
}
export async function saveAudio(segment: AudioSegment) { await run("readwrite", store => store.put(segment)); }
export async function readAudio(meetingId: string): Promise<AudioSegment[]> {
  const rows = await run<AudioSegment[]>("readonly", store => store.index("meetingId").getAll(meetingId));
  return rows.sort((a,b) => a.at-b.at || a.id.localeCompare(b.id));
}
export async function checkAudioVault() { await run("readonly", store => store.count()); }
