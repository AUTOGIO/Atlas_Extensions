const DB = "tcc_fs_v1";
const STORE = "handles";
const KEY = "obsidian_vault_root";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onerror = () => reject(req.error ?? new Error("idb open"));
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
  });
}

export async function saveVaultHandle(handle: FileSystemDirectoryHandle): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("idb tx"));
    tx.objectStore(STORE).put(handle, KEY);
  });
  db.close();
}

export async function loadVaultHandle(): Promise<FileSystemDirectoryHandle | null> {
  const db = await openDb();
  const handle = await new Promise<FileSystemDirectoryHandle | undefined>((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    tx.onerror = () => reject(tx.error ?? new Error("idb read"));
    const rq = tx.objectStore(STORE).get(KEY);
    rq.onsuccess = () => resolve(rq.result as FileSystemDirectoryHandle | undefined);
    rq.onerror = () => reject(rq.error ?? new Error("idb get"));
  });
  db.close();
  return handle ?? null;
}

export async function clearVaultHandle(): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("idb clr"));
    tx.objectStore(STORE).delete(KEY);
  });
  db.close();
}

export async function writeSnapshotToVault(
  root: FileSystemDirectoryHandle,
  filename: string,
  body: string
): Promise<void> {
  const dir = await root.getDirectoryHandle("Atlas Snapshots", { create: true });
  const file = await dir.getFileHandle(filename, { create: true });
  const w = await file.createWritable();
  await w.write(body);
  await w.close();
}
