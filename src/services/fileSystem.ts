import {
  readTextFile,
  writeTextFile,
  readDir,
  mkdir,
  remove,
  exists,
} from "@tauri-apps/plugin-fs";
import { join } from "@tauri-apps/api/path";
import type { Note, NoteId, NoteMeta } from "../types";
import { validateNote, createNoteMeta } from "../types";

// ============================================
// CONFIGURAÇÕES
// ============================================

const DATA_DIR = "data";
const NOTES_EXTENSION = ".json";

// ============================================
// FUNÇÕES PÚBLICAS
// ============================================

/**
 * Inicializa a estrutura de diretórios do vault
 * Cria: data/ e .notion-md/
 */
export async function initializeVault(vaultPath: string): Promise<void> {
  const dataPath = await join(vaultPath, DATA_DIR);
  const notionMdPath = await join(vaultPath, ".notion-md");

  // Cria diretório data/ se não existir
  if (!(await exists(dataPath))) {
    await mkdir(dataPath, { recursive: true });
  }

  // Cria diretório .notion-md/ se não existir
  if (!(await exists(notionMdPath))) {
    await mkdir(notionMdPath, { recursive: true });
  }
}

/**
 * Lê uma nota do arquivo JSON
 */
export async function readNote(
  vaultPath: string,
  noteId: NoteId
): Promise<Note | null> {
  try {
    const filePath = await getNoteFilePath(vaultPath, noteId);
    
    if (!(await exists(filePath))) {
      return null;
    }

    const content = await readTextFile(filePath);
    const data = JSON.parse(content);
    
    // Validação com Zod
    return validateNote(data);
  } catch (error) {
    console.error(`Error reading note ${noteId}:`, error);
    return null;
  }
}

/**
 * Escreve uma nota no arquivo JSON
 */
export async function writeNote(
  vaultPath: string,
  note: Note
): Promise<void> {
  try {
    const filePath = await getNoteFilePath(vaultPath, note.id);
    const content = JSON.stringify(note, null, 2);
    
    await writeTextFile(filePath, content);
  } catch (error) {
    console.error(`Error writing note ${note.id}:`, error);
    throw error;
  }
}

/**
 * Deleta uma nota (remove arquivo)
 */
export async function deleteNote(
  vaultPath: string,
  noteId: NoteId
): Promise<boolean> {
  try {
    const filePath = await getNoteFilePath(vaultPath, noteId);
    
    if (!(await exists(filePath))) {
      return false;
    }

    await remove(filePath);
    return true;
  } catch (error) {
    console.error(`Error deleting note ${noteId}:`, error);
    return false;
  }
}

/**
 * Lista todas as notas (retorna metadados)
 * Faz scan do diretório data/
 */
export async function listNotes(vaultPath: string): Promise<NoteMeta[]> {
  try {
    const dataPath = await join(vaultPath, DATA_DIR);
    
    if (!(await exists(dataPath))) {
      return [];
    }

    const entries = await readDir(dataPath);
    const notes: NoteMeta[] = [];

    for (const entry of entries) {
      // Verifica se é arquivo .json
      if (entry.isFile && entry.name.endsWith(NOTES_EXTENSION)) {
        const noteId = entry.name.replace(NOTES_EXTENSION, "");
        const note = await readNote(vaultPath, noteId);
        
        if (note) {
          notes.push(createNoteMeta(note));
        }
      }
    }

    // Ordena por data de atualização (mais recente primeiro)
    return notes.sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  } catch (error) {
    console.error("Error listing notes:", error);
    return [];
  }
}

/**
 * Verifica se uma nota existe
 */
export async function noteExists(
  vaultPath: string,
  noteId: NoteId
): Promise<boolean> {
  const filePath = await getNoteFilePath(vaultPath, noteId);
  return exists(filePath);
}

/**
 * Obtém estatísticas do arquivo (simplificado para Tauri v2)
 * Apenas verifica existência
 */
export async function getFileStats(
  vaultPath: string,
  noteId: NoteId
): Promise<{ exists: boolean } | null> {
  try {
    const filePath = await getNoteFilePath(vaultPath, noteId);
    const fileExists = await exists(filePath);
    return { exists: fileExists };
  } catch (error) {
    console.error(`Error getting file stats for ${noteId}:`, error);
    return null;
  }
}

// ============================================
// FUNÇÕES PRIVADAS
// ============================================

async function getNoteFilePath(
  vaultPath: string,
  noteId: NoteId
): Promise<string> {
  const fileName = `${noteId}${NOTES_EXTENSION}`;
  return await join(vaultPath, DATA_DIR, fileName);
}