import { useCallback, useState } from 'react';
import type { DesignProject } from '../types/design';

const MAX_HISTORY = 50;

export function useEditorHistory(initialProject: DesignProject) {
  const [present, setPresent] = useState<DesignProject>(initialProject);
  const [past, setPast] = useState<DesignProject[]>([]);
  const [future, setFuture] = useState<DesignProject[]>([]);

  const loadProject = useCallback((project: DesignProject) => {
    setPresent(project);
    setPast([]);
    setFuture([]);
  }, []);

  const commitChange = useCallback(
    (updater: DesignProject | ((prev: DesignProject) => DesignProject)) => {
      setPresent((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), prev]);
        setFuture([]);
        return next;
      });
    },
    []
  );

  const previewChange = useCallback(
    (updater: DesignProject | ((prev: DesignProject) => DesignProject)) => {
      setPresent((prev) => (typeof updater === 'function' ? updater(prev) : updater));
    },
    []
  );

  const commitFromSnapshot = useCallback((snapshotBeforeGesture: DesignProject) => {
    setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), snapshotBeforeGesture]);
    setFuture([]);
  }, []);

  const undo = useCallback(() => {
    setPast((p) => {
      if (p.length === 0) return p;
      const previous = p[p.length - 1];
      setPresent((curr) => {
        setFuture((f) => [curr, ...f.slice(0, MAX_HISTORY - 1)]);
        return previous;
      });
      return p.slice(0, -1);
    });
  }, []);

  const redo = useCallback(() => {
    setFuture((f) => {
      if (f.length === 0) return f;
      const next = f[0];
      setPresent((curr) => {
        setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), curr]);
        return next;
      });
      return f.slice(1);
    });
  }, []);

  return {
    project: present,
    canUndo: past.length > 0,
    canRedo: future.length > 0,
    loadProject,
    commitChange,
    previewChange,
    commitFromSnapshot,
    undo,
    redo,
  };
}
