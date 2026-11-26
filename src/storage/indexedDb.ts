import type { EditorDocument, SavedProjectMeta } from '../types/editor';
import { renderDocumentToCanvas } from '../engine/renderer';
import { loadImage } from '../engine/imageCache';

const DB_NAME = 'chromalayer_studio_db';
const DB_VERSION = 1;
const STORE_NAME = 'projects';

interface StoredRecord {
  id: string;
  meta: SavedProjectMeta;
  document: EditorDocument;
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function renderThumbnail(doc: EditorDocument): Promise<string> {
  await Promise.all(
    doc.layers
      .filter((l) => l.type === 'image')
      .map((l) => loadImage(l.src).catch(() => null))
  );
  const maxDim = 240;
  const scale = Math.min(1, maxDim / Math.max(doc.width, doc.height));
  const canvas = document.createElement('canvas');
  renderDocumentToCanvas(doc, canvas, { scale });
  return canvas.toDataURL('image/jpeg', 0.75);
}

export async function saveProjectToDB(
  doc: EditorDocument
): Promise<SavedProjectMeta> {
  const thumbnail = await renderThumbnail(doc);
  const updatedAt = Date.now();
  const meta: SavedProjectMeta = {
    id: doc.id,
    name: doc.name,
    width: doc.width,
    height: doc.height,
    thumbnail,
    updatedAt,
    layerCount: doc.layers.length,
  };
  const record: StoredRecord = {
    id: doc.id,
    meta,
    document: { ...doc, updatedAt },
  };

  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve(meta);
    tx.onerror = () => reject(tx.error);
  });
}

export async function listProjectsFromDB(): Promise<SavedProjectMeta[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).getAll();
    req.onsuccess = () => {
      const records = (req.result as StoredRecord[]) ?? [];
      const metas = records
        .map((r) => r.meta)
        .sort((a, b) => b.updatedAt - a.updatedAt);
      resolve(metas);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function loadProjectFromDB(
  id: string
): Promise<EditorDocument | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(id);
    req.onsuccess = () => {
      const record = req.result as StoredRecord | undefined;
      resolve(record ? record.document : null);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function deleteProjectFromDB(id: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
