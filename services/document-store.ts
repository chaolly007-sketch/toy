import { openDB, type IDBPDatabase } from "idb";
import type { RegDocument } from "@/types/regdoc";

const DB_NAME = "regdoc";
const DB_VERSION = 1;
const WORKING_STORE = "working";
const ARCHIVE_STORE = "archive";
const WORKING_KEY = "current";

// Not cached at module scope: the browser dedupes same-name/version opens
// internally, and per-call opening keeps this store test-isolable (each test
// can swap globalThis.indexedDB without a stale cached connection).
function getDb(): Promise<IDBPDatabase> {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(WORKING_STORE)) {
        db.createObjectStore(WORKING_STORE);
      }
      if (!db.objectStoreNames.contains(ARCHIVE_STORE)) {
        db.createObjectStore(ARCHIVE_STORE, { keyPath: "id" });
      }
    },
  });
}

export async function saveWorkingDocument(doc: RegDocument): Promise<void> {
  const db = await getDb();
  await db.put(WORKING_STORE, doc, WORKING_KEY);
}

export async function loadWorkingDocument(): Promise<RegDocument | null> {
  const db = await getDb();
  const doc = await db.get(WORKING_STORE, WORKING_KEY);
  return doc ?? null;
}

export async function clearWorkingDocument(): Promise<void> {
  const db = await getDb();
  await db.delete(WORKING_STORE, WORKING_KEY);
}

export async function saveApprovedDocument(doc: RegDocument): Promise<void> {
  const db = await getDb();
  await db.put(ARCHIVE_STORE, doc);
}

export async function listApprovedDocuments(): Promise<RegDocument[]> {
  const db = await getDb();
  return db.getAll(ARCHIVE_STORE);
}

export async function deleteApprovedDocument(id: string): Promise<void> {
  const db = await getDb();
  await db.delete(ARCHIVE_STORE, id);
}
