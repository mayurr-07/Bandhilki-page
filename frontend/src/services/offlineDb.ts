export interface OfflineAttendee {
  id: string;
  name: string;
  qrToken: string;
  status: string;
  updatedAt: string;
}

export interface OfflineScan {
  userId: string;
  attendeeName: string;
  qrToken: string;
  scanTime: string; // ISO string
  scannerUserId: string;
  scannerName: string;
  syncStatus: "pending" | "synced";
  syncedAt?: string; // ISO string
}

export interface SyncMeta {
  key: "current";
  lastDownloadTime: string | null;
  lastSyncTime: string | null;
  attendeeCount: number;
  syncVersion: number;
}

const DB_NAME = "BandhilkiOfflineDB";
const DB_VERSION = 1;

export function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("attendees")) {
        const store = db.createObjectStore("attendees", { keyPath: "id" });
        store.createIndex("qrToken", "qrToken", { unique: true });
      }
      if (!db.objectStoreNames.contains("offlineScans")) {
        db.createObjectStore("offlineScans", { keyPath: "qrToken" });
      }
      if (!db.objectStoreNames.contains("syncMeta")) {
        db.createObjectStore("syncMeta", { keyPath: "key" });
      }
    };
  });
}

export async function saveAttendees(attendees: OfflineAttendee[]): Promise<void> {
  const db = await openDB();
  return new Promise<void>((resolve, reject) => {
    const transaction = db.transaction("attendees", "readwrite");
    const store = transaction.objectStore("attendees");
    
    store.clear();

    for (const attendee of attendees) {
      if (attendee.id && attendee.qrToken) {
        store.put(attendee);
      }
    }

    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });
}

export async function getAttendeeByToken(token: string): Promise<OfflineAttendee | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("attendees", "readonly");
    const store = transaction.objectStore("attendees");
    const index = store.index("qrToken");
    const request = index.get(token);

    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
}

export async function getAttendeesCount(): Promise<number> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("attendees", "readonly");
    const store = transaction.objectStore("attendees");
    const request = store.count();

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export interface AttendeeStats {
  selected: number;
  present: number;
  total: number;
}

export async function getAttendeeStats(): Promise<AttendeeStats> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("attendees", "readonly");
    const store = transaction.objectStore("attendees");
    const request = store.getAll();

    request.onsuccess = () => {
      const attendees = (request.result || []) as OfflineAttendee[];
      let selected = 0;
      let present = 0;
      for (const att of attendees) {
        if (att.status === "selected") {
          selected++;
        } else if (att.status === "present") {
          present++;
        }
      }
      resolve({
        selected,
        present,
        total: attendees.length,
      });
    };
    request.onerror = () => reject(request.error);
  });
}


export async function saveOfflineScan(scan: OfflineScan): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("offlineScans", "readwrite");
    const store = transaction.objectStore("offlineScans");
    const request = store.put(scan);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function getOfflineScanByToken(token: string): Promise<OfflineScan | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("offlineScans", "readonly");
    const store = transaction.objectStore("offlineScans");
    const request = store.get(token);

    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
}

export async function getAllOfflineScans(): Promise<OfflineScan[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("offlineScans", "readonly");
    const store = transaction.objectStore("offlineScans");
    const request = store.getAll();

    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
}

export async function getPendingScans(): Promise<OfflineScan[]> {
  const scans = await getAllOfflineScans();
  return scans.filter((s) => s.syncStatus === "pending");
}

export async function markScansAsSynced(tokens: string[]): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("offlineScans", "readwrite");
    const store = transaction.objectStore("offlineScans");

    const promises = tokens.map((token) => {
      return new Promise<void>((res, rej) => {
        const getReq = store.get(token);
        getReq.onsuccess = () => {
          const scan = getReq.result;
          if (scan) {
            scan.syncStatus = "synced";
            scan.syncedAt = new Date().toISOString();
            const putReq = store.put(scan);
            putReq.onsuccess = () => res();
            putReq.onerror = () => rej(putReq.error);
          } else {
            res();
          }
        };
        getReq.onerror = () => rej(getReq.error);
      });
    });

    Promise.all(promises).then(() => resolve()).catch(reject);
  });
}

export async function getSyncMeta(): Promise<SyncMeta | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("syncMeta", "readonly");
    const store = transaction.objectStore("syncMeta");
    const request = store.get("current");

    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
}

export async function updateSyncMeta(meta: Partial<SyncMeta>): Promise<void> {
  const current = await getSyncMeta() || {
    key: "current" as const,
    lastDownloadTime: null,
    lastSyncTime: null,
    attendeeCount: 0,
    syncVersion: 1,
  };

  const updated: SyncMeta = {
    ...current,
    ...meta,
    key: "current",
  };

  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("syncMeta", "readwrite");
    const store = transaction.objectStore("syncMeta");
    const request = store.put(updated);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function saveSingleAttendee(attendee: OfflineAttendee): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("attendees", "readwrite");
    const store = transaction.objectStore("attendees");
    const request = store.put(attendee);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

