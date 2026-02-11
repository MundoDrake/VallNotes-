import { mkdir, rename, remove, writeTextFile, readTextFile, exists } from "@tauri-apps/plugin-fs";
import { join } from "@tauri-apps/api/path";
import type { Workspace, Note, PropertyValue } from "../types";
import { createEmptyNote } from "../types/notion";

import { readFolderConfig } from "./folderConfig";

// ============================================
// CRIAÇÃO
// ============================================

/**
 * Cria uma nova pasta no workspace
 * @param workspace Workspace onde criar
 * @param parentPath Caminho da pasta pai (null para raiz)
 * @param folderName Nome da nova pasta
 */
export async function createFolder(
  workspace: Workspace,
  parentPath: string | null,
  folderName: string
): Promise<string> {
  const targetDir = parentPath || workspace.path;
  const newFolderPath = await join(targetDir, folderName);

  // Verifica se já existe
  if (await exists(newFolderPath)) {
    throw new Error(`Pasta "${folderName}" já existe`);
  }

  // Cria pasta
  await mkdir(newFolderPath, { recursive: true });

  return newFolderPath;
}

/**
 * Cria uma nova nota no workspace
 * @param workspace Workspace onde criar
 * @param parentPath Caminho da pasta pai (null para raiz)
 * @param title Título da nota
 * @returns Caminho relativo da nota criada
 */
export async function createNote(
  workspace: Workspace,
  parentPath: string | null,
  title: string
): Promise<string> {
  const targetDir = parentPath || workspace.path;

  // Gera nome de arquivo seguro a partir do título
  const fileName = generateSafeFileName(title);
  let fullPath = await join(targetDir, `${fileName}.json`);

  // Se já existe, adiciona número
  let counter = 1;
  const baseName = fileName;
  while (await exists(fullPath)) {
    const numberedName = `${baseName} (${counter})`;
    fullPath = await join(targetDir, `${numberedName}.json`);
    counter++;
  }

  // Verifica se a pasta pai tem configuração (Database)
  let properties: PropertyValue[] | undefined;

  if (parentPath) {
    const folderConfig = await readFolderConfig(parentPath);
    if (folderConfig) {
      // Aplica propriedades padrão da configuração
      properties = folderConfig.properties.map(prop => {
        const value = prop.defaultValue || null;
        return {
          propertyId: prop.id,
          value,
        };
      });

    }
  }

  // Cria nota com propriedades (herança do Database)
  const note = createEmptyNote(title, properties);

  // Salva arquivo
  await writeTextFile(fullPath, JSON.stringify(note, null, 2));

  // Retorna caminho relativo
  const relativePath = fullPath.replace(workspace.path, "").replace(/^[/\\]/, "");
  return relativePath;
}

// ============================================
// RENAME
// ============================================

/**
 * Renomeia um arquivo ou pasta
 * @param workspace Workspace
 * @param oldPath Caminho atual
 * @param newName Novo nome
 */
export async function renameItem(
  workspace: Workspace,
  oldPath: string,
  newName: string
): Promise<string> {
  // Obtém diretório pai
  const lastSlash = oldPath.lastIndexOf("/");
  const lastBackslash = oldPath.lastIndexOf("\\");
  const lastSeparator = Math.max(lastSlash, lastBackslash);
  
  if (lastSeparator < 0) {
    throw new Error("Caminho inválido");
  }

  const parentDir = oldPath.slice(0, lastSeparator);
  const isFile = oldPath.endsWith(".json");
  
  // Se for arquivo, mantém extensão
  const finalName = isFile ? `${newName}.json` : newName;
  const newPath = await join(parentDir, finalName);

  // Verifica se destino já existe
  if (await exists(newPath)) {
    throw new Error(`"${newName}" já existe neste local`);
  }

  // Renomeia
  await rename(oldPath, newPath);

  // Se for nota, atualiza o título dentro do arquivo
  if (isFile && (await exists(newPath))) {
    try {
      const content = await readTextFile(newPath);
      const note = JSON.parse(content) as Note;
      note.title = newName;
      note.updatedAt = new Date().toISOString();
      await writeTextFile(newPath, JSON.stringify(note, null, 2));
    } catch (error) {
      console.warn("Não foi possível atualizar título no arquivo:", error);
    }
  }

  // Retorna caminho relativo
  return newPath.replace(workspace.path, "").replace(/^[/\\]/, "");
}

// ============================================
// DELETE
// ============================================

/**
 * Deleta um arquivo ou pasta
 * @param itemPath Caminho absoluto do item
 */
export async function deleteItem(itemPath: string): Promise<void> {
  if (!(await exists(itemPath))) {
    throw new Error("Item não encontrado");
  }

  await remove(itemPath, { recursive: true });
}

// ============================================
// LEITURA/ESCRITA DE NOTAS
// ============================================

/**
 * Lê uma nota pelo caminho relativo
 * @param workspace Workspace
 * @param relativePath Caminho relativo (ex: "pasta/nota.json")
 */
export async function readNoteByPath(
  workspace: Workspace,
  relativePath: string
): Promise<Note | null> {
  const fullPath = await join(workspace.path, relativePath);
  
  if (!(await exists(fullPath))) {
    return null;
  }

  try {
    const content = await readTextFile(fullPath);
    return JSON.parse(content) as Note;
  } catch (error) {
    console.error(`Erro ao ler nota ${relativePath}:`, error);
    return null;
  }
}

/**
 * Escreve uma nota pelo caminho relativo e atualiza o cache
 * @param workspace Workspace
 * @param relativePath Caminho relativo
 * @param note Objeto da nota
 */
export async function writeNoteByPath(
  workspace: Workspace,
  relativePath: string,
  note: Note
): Promise<void> {
  const fullPath = await join(workspace.path, relativePath);
  
  // Salva o arquivo
  await writeTextFile(fullPath, JSON.stringify(note, null, 2));
}

// ============================================
// UTILITÁRIOS
// ============================================

/**
 * Gera um nome de arquivo seguro a partir de um título
 * Remove caracteres inválidos e limita tamanho
 */
function generateSafeFileName(title: string): string {
  // Remove caracteres inválidos para nomes de arquivo
  const invalidChars = /[<>:"/\\|?*]/g;
  let safeName = title.replace(invalidChars, "_").trim();
  
  // Limita tamanho
  if (safeName.length > 100) {
    safeName = safeName.slice(0, 100);
  }
  
  // Se ficou vazio, usa "Nota"
  if (!safeName) {
    safeName = "Nota";
  }
  
  return safeName;
}

/**
 * Verifica se um arquivo/pasta existe no workspace
 * @param workspace Workspace
 * @param relativePath Caminho relativo
 */
export async function itemExists(workspace: Workspace, relativePath: string): Promise<boolean> {
  const fullPath = await join(workspace.path, relativePath);
  return exists(fullPath);
}

/**
 * Obtém o caminho absoluto a partir do relativo
 */
export async function getAbsolutePath(
  workspace: Workspace,
  relativePath: string
): Promise<string> {
  return join(workspace.path, relativePath);
}

// ============================================
// OPERAÇÕES DE PROPRIEDADES
// ============================================

/**
 * Atualiza uma propriedade específica de uma nota
 * @param workspace Workspace
 * @param relativePath Caminho relativo da nota
 * @param propertyId ID da propriedade
 * @param value Novo valor
 */
export async function updateNoteProperty(
  workspace: Workspace,
  relativePath: string,
  propertyId: string,
  value: string | string[] | null
): Promise<Note> {
  const note = await readNoteByPath(workspace, relativePath);
  if (!note) {
    throw new Error(`Nota não encontrada: ${relativePath}`);
  }

  // Atualiza ou adiciona a propriedade
  const properties = note.properties || [];
  const existingIndex = properties.findIndex((p) => p.propertyId === propertyId);

  if (existingIndex >= 0) {
    properties[existingIndex] = { propertyId, value };
  } else {
    properties.push({ propertyId, value });
  }

  // Cria nota atualizada
  const updatedNote: Note = {
    ...note,
    properties,
    updatedAt: new Date().toISOString(),
  };

  // Salva no disco (isso também atualiza o cache SQLite)
  await writeNoteByPath(workspace, relativePath, updatedNote);

  return updatedNote;
}

/**
 * Lê múltiplas notas de uma pasta
 * @param workspace Workspace
 * @param folderRelativePath Caminho relativo da pasta
 */
export async function readNotesInFolder(
  workspace: Workspace,
  folderRelativePath: string
): Promise<Array<{ note: Note; relativePath: string }>> {
  const { readDir } = await import('@tauri-apps/plugin-fs');
  const { join } = await import('@tauri-apps/api/path');

  const folderPath = await join(workspace.path, folderRelativePath);
  const entries = await readDir(folderPath);
  const notes: Array<{ note: Note; relativePath: string }> = [];

  for (const entry of entries) {
    if (entry.isFile && entry.name.endsWith('.json')) {
      const relativePath = folderRelativePath
        ? `${folderRelativePath}/${entry.name}`
        : entry.name;
      const note = await readNoteByPath(workspace, relativePath);
      if (note) {
        notes.push({ note, relativePath });
      }
    }
  }

  return notes;
}
