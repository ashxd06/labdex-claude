"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { emptyProgress, parseProgress, STORAGE_KEY, type RepasoProgress } from "@/lib/repaso/progress";

/**
 * Progreso de Repaso guardado solo en este dispositivo (localStorage).
 * Se usa useSyncExternalStore para no provocar diferencias de hidratación y
 * para que varias pantallas abiertas se mantengan sincronizadas. Si el
 * navegador bloquea el almacenamiento, el progreso se conserva en memoria
 * durante la visita y la interfaz avisa de ello.
 */
const SERVER = "__server__";
const listeners = new Set<() => void>();
let memoryRaw: string | null = null;
let storageOk = true;

function emit() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function readRaw(): string {
  if (!storageOk) return memoryRaw ?? "";
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    storageOk = false;
    return memoryRaw ?? "";
  }
}

function writeRaw(raw: string) {
  memoryRaw = raw;
  if (storageOk) {
    try {
      window.localStorage.setItem(STORAGE_KEY, raw);
    } catch {
      storageOk = false;
    }
  }
  emit();
}

export function useRepasoProgress() {
  const raw = useSyncExternalStore(subscribe, readRaw, () => SERVER);
  const ok = useSyncExternalStore(subscribe, () => storageOk, () => true);
  const ready = raw !== SERVER;
  const { progress, corrupted } = useMemo(
    () => (ready && raw ? parseProgress(raw) : { progress: emptyProgress(), corrupted: false }),
    [raw, ready],
  );

  const update = useCallback((change: (current: RepasoProgress) => RepasoProgress) => {
    const current = parseProgress(readRaw() || null).progress;
    const next = change(current);
    if (next !== current) writeRaw(JSON.stringify(next));
  }, []);

  const reset = useCallback(() => writeRaw(JSON.stringify(emptyProgress())), []);

  return { progress, ready, corrupted, storageOk: ok, update, reset };
}
