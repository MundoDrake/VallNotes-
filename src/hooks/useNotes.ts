import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  readNote,
  writeNote,
  deleteNote,
  syncNotes,
  getSyncedNotes,
  getVaultPath,
  createEmptyNote,
} from "../services";
import type { Note, NoteId } from "../types";

// ============================================
// QUERY KEYS
// ============================================

const notesKeys = {
  all: ["notes"] as const,
  list: () => [...notesKeys.all, "list"] as const,
  detail: (id: NoteId) => [...notesKeys.all, "detail", id] as const,
};

// ============================================
// HOOK: LISTAR NOTAS
// ============================================

export function useNotes() {
  return useQuery({
    queryKey: notesKeys.list(),
    queryFn: async () => {
      const vaultPath = await getVaultPath();
      if (!vaultPath) throw new Error("No vault selected");

      // Sync arquivos com cache
      await syncNotes(vaultPath);

      // Retorna do cache
      return getSyncedNotes();
    },
    staleTime: 30000, // 30 segundos
  });
}

// ============================================
// HOOK: OBTER NOTA ESPECÍFICA
// ============================================

export function useNote(noteId: NoteId | null) {
  return useQuery({
    queryKey: notesKeys.detail(noteId || ""),
    queryFn: async () => {
      if (!noteId) return null;

      const vaultPath = await getVaultPath();
      if (!vaultPath) throw new Error("No vault selected");

      return readNote(vaultPath, noteId);
    },
    enabled: !!noteId,
    staleTime: 0, // Sempre verifica arquivo (fresh)
  });
}

// ============================================
// MUTATION: CRIAR NOTA
// ============================================

export function useCreateNote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (title: string) => {
      const vaultPath = await getVaultPath();
      if (!vaultPath) throw new Error("No vault selected");

      const note = createEmptyNote(title);
      await writeNote(vaultPath, note);

      return note;
    },
    onSuccess: (note) => {
      // Invalida lista de notas
      queryClient.invalidateQueries({ queryKey: notesKeys.list() });
      // Pre-popula cache da nova nota
      queryClient.setQueryData(notesKeys.detail(note.id), note);
    },
  });
}

// ============================================
// MUTATION: ATUALIZAR NOTA
// ============================================

export function useUpdateNote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (note: Note) => {
      const vaultPath = await getVaultPath();
      if (!vaultPath) throw new Error("No vault selected");

      await writeNote(vaultPath, note);
      return note;
    },
    onSuccess: (note) => {
      // Atualiza cache da nota
      queryClient.setQueryData(notesKeys.detail(note.id), note);
      // Invalida lista (para atualizar metadata)
      queryClient.invalidateQueries({ queryKey: notesKeys.list() });
    },
  });
}

// ============================================
// MUTATION: DELETAR NOTA
// ============================================

export function useDeleteNote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (noteId: NoteId) => {
      const vaultPath = await getVaultPath();
      if (!vaultPath) throw new Error("No vault selected");

      const success = await deleteNote(vaultPath, noteId);
      if (!success) throw new Error("Failed to delete note");

      return noteId;
    },
    onSuccess: (noteId) => {
      // Remove do cache
      queryClient.removeQueries({ queryKey: notesKeys.detail(noteId) });
      // Invalida lista
      queryClient.invalidateQueries({ queryKey: notesKeys.list() });
    },
  });
}

// ============================================
// MUTATION: FORÇAR SYNC
// ============================================

export function useForceSync() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const vaultPath = await getVaultPath();
      if (!vaultPath) throw new Error("No vault selected");

      return syncNotes(vaultPath);
    },
    onSuccess: () => {
      // Invalida toda a cache de notas
      queryClient.invalidateQueries({ queryKey: notesKeys.all });
    },
  });
}