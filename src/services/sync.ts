import { listNotes, getFileStats } from "./fileSystem";
import {
  getCachedNotes,
  upsertNoteCache,
  removeNoteCache,
  setLastScanTime,
  getLastScanTime,
} from "./database";
import type { NoteId, NoteMeta } from "../types";

// ============================================
// TIPOS
// ============================================

export interface SyncResult {
  added: NoteMeta[];
  updated: NoteMeta[];
  removed: NoteId[];
  unchanged: number;
}

// ============================================
// SINCRONIZAÇÃO PRINCIPAL
// ============================================

/**
 * Sincroniza arquivos com cache
 * Compara arquivos do disco com cache do SQLite
 */
export async function syncNotes(vaultPath: string): Promise<SyncResult> {
  const result: SyncResult = {
    added: [],
    updated: [],
    removed: [],
    unchanged: 0,
  };

  // Obtém notas do cache
  const cachedNotes = await getCachedNotes();
  const cachedMap = new Map(cachedNotes.map((n) => [n.noteId, n]));

  // Escaneia diretório
  const diskNotes = await listNotes(vaultPath);
  const diskMap = new Map(diskNotes.map((n) => [n.id, n]));

  // Detecta adições e atualizações
  for (const diskNote of diskNotes) {
    const cached = cachedMap.get(diskNote.id);

    if (!cached) {
      // Nova nota
      result.added.push(diskNote);
      await upsertNoteCache(diskNote);
    } else if (cached.updatedAt !== diskNote.updatedAt) {
      // Nota modificada
      result.updated.push(diskNote);
      await upsertNoteCache(diskNote);
    } else {
      // Verifica se arquivo ainda existe
      const stats = await getFileStats(vaultPath, diskNote.id);
      if (stats && stats.exists) {
        result.unchanged++;
      } else {
        // Arquivo não existe mais
        result.removed.push(diskNote.id);
        await removeNoteCache(diskNote.id);
      }
    }
  }

  // Detecta remoções
  for (const cachedNote of cachedNotes) {
    if (!diskMap.has(cachedNote.noteId)) {
      result.removed.push(cachedNote.noteId);
      await removeNoteCache(cachedNote.noteId);
    }
  }

  // Atualiza timestamp do último scan
  await setLastScanTime(new Date());

  return result;
}

/**
 * Verifica se é necessário fazer sync
 * Baseado no tempo desde o último scan
 */
export async function shouldSync(maxAgeMs: number = 30000): Promise<boolean> {
  const lastScan = await getLastScanTime();
  if (!lastScan) return true;

  const now = new Date();
  const diff = now.getTime() - lastScan.getTime();
  return diff > maxAgeMs;
}

/**
 * Força sincronização completa
 * Ignora cache e re-escaneia tudo
 */
export async function forceSync(vaultPath: string): Promise<SyncResult> {
  // Limpa cache
  const cached = await getCachedNotes();
  for (const note of cached) {
    await removeNoteCache(note.noteId);
  }

  // Re-escaneia
  return syncNotes(vaultPath);
}

// ============================================
// UTILITÁRIOS
// ============================================

/**
 * Obtém notas sincronizadas (do cache)
 * Usar após syncNotes()
 */
export async function getSyncedNotes(): Promise<NoteMeta[]> {
  const cached = await getCachedNotes();
  return cached.map((c) => ({
    id: c.noteId,
    title: c.title,
    updatedAt: c.updatedAt,
    blockCount: c.blockCount,
    fileHash: c.fileHash,
    fileSize: c.fileSize,
  }));
}