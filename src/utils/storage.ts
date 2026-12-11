import { DEFAULT_SETTINGS } from '../data/presets';
import type { DesignProject, StudioSettings } from '../types/design';

const DB_NAME = 'designlab_studio_db';
const DB_VERSION = 1;
const STORE_PROJECTS = 'projects';
const STORE_DRAFTS = 'drafts';
const SETTINGS_KEY = 'designlab_settings_v1';
const FALLBACK_PROJECTS_KEY = 'designlab_projects_fallback_v1';
const FALLBACK_DRAFT_KEY = 'designlab_draft_fallback_v1';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB mavjud emas'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
        db.createObjectStore(STORE_PROJECTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_DRAFTS)) {
        db.createObjectStore(STORE_DRAFTS, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadAllProjects(): Promise<DesignProject[]> {
  try {
    const db = await openDb();
    return await new Promise<DesignProject[]>((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECTS, 'readonly');
      const store = tx.objectStore(STORE_PROJECTS);
      const req = store.getAll();
      req.onsuccess = () => {
        const list = (req.result as DesignProject[]) || [];
        resolve(list.sort((a, b) => b.updatedAt - a.updatedAt));
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      const raw = localStorage.getItem(FALLBACK_PROJECTS_KEY);
      return raw ? (JSON.parse(raw) as DesignProject[]) : [];
    } catch {
      return [];
    }
  }
}

export async function saveProjectToStorage(project: DesignProject): Promise<void> {
  const updated: DesignProject = { ...project, updatedAt: Date.now() };
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECTS, 'readwrite');
      tx.objectStore(STORE_PROJECTS).put(updated);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    try {
      const current = await loadAllProjects();
      const filtered = current.filter((p) => p.id !== updated.id);
      localStorage.setItem(FALLBACK_PROJECTS_KEY, JSON.stringify([updated, ...filtered].slice(0, 20)));
    } catch {
      // Ignore storage quota overflow gracefully
    }
  }
}

export async function deleteProjectFromStorage(id: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECTS, 'readwrite');
      tx.objectStore(STORE_PROJECTS).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    try {
      const current = await loadAllProjects();
      localStorage.setItem(
        FALLBACK_PROJECTS_KEY,
        JSON.stringify(current.filter((p) => p.id !== id))
      );
    } catch {
      // Ignore
    }
  }
}

export async function saveAutoDraft(project: DesignProject): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_DRAFTS, 'readwrite');
      tx.objectStore(STORE_DRAFTS).put({ key: 'active_draft', project, savedAt: Date.now() });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    try {
      localStorage.setItem(FALLBACK_DRAFT_KEY, JSON.stringify({ project, savedAt: Date.now() }));
    } catch {
      // Ignore quota errors
    }
  }
}

export async function loadAutoDraft(): Promise<{ project: DesignProject; savedAt: number } | null> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_DRAFTS, 'readonly');
      const req = tx.objectStore(STORE_DRAFTS).get('active_draft');
      req.onsuccess = () => {
        const res = req.result as { project: DesignProject; savedAt: number } | undefined;
        resolve(res ?? null);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      const raw = localStorage.getItem(FALLBACK_DRAFT_KEY);
      return raw ? (JSON.parse(raw) as { project: DesignProject; savedAt: number }) : null;
    } catch {
      return null;
    }
  }
}

export async function clearAutoDraft(): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_DRAFTS, 'readwrite');
      tx.objectStore(STORE_DRAFTS).delete('active_draft');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    try {
      localStorage.removeItem(FALLBACK_DRAFT_KEY);
    } catch {
      // Ignore
    }
  }
}

export function loadSettings(): StudioSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<StudioSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: StudioSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore
  }
}
