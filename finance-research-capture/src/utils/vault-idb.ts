const DB_NAME = "frc_fs_handles_v1";
const STORE_NAME = "handles";
const KEY = "obsidian_linked_root";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onerror = () => reject(req.error ?? new Error("idb-open"));
    req.onupgradeneeded = () => req.result.createObjectStore(STORE_NAME);
    req.onsuccess = () => resolve(req.result);
  });
}

export async function saveVaultHandle(handle: FileSystemDirectoryHandle): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("idb-tx"));
    tx.objectStore(STORE_NAME).put(handle, KEY);
  });
  db.close();
}

export async function loadVaultHandle(): Promise<FileSystemDirectoryHandle | null> {
  const db = await openDb();
  const handle = await new Promise<FileSystemDirectoryHandle | undefined>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    tx.onerror = () => reject(tx.error ?? new Error("idb-read"));
    const rq = tx.objectStore(STORE_NAME).get(KEY);
    rq.onsuccess = () => resolve(rq.result as FileSystemDirectoryHandle | undefined);
    rq.onerror = () => reject(rq.error ?? new Error("idb-get"));
  });
  db.close();
  return handle ?? null;
}

export async function clearVaultHandle(): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("idb-del"));
    tx.objectStore(STORE_NAME).delete(KEY);
  });
  db.close();
}

export async function writeMarkdownToVault(
  root: FileSystemDirectoryHandle,
  subfolder: string,
  filename: string,
  body: string
): Promise<void> {
  const clean = subfolder.replace(/^\//, "").replace(/\/$/, "");
  let dirHandle = root;
  for (const chunk of clean.split("/").filter(Boolean)) {
    dirHandle = await dirHandle.getDirectoryHandle(chunk, { create: true });
  }
  const fh = await dirHandle.getFileHandle(filename, { create: true });
  const w = await fh.createWritable();
  await w.write(body);
  await w.close();
}
