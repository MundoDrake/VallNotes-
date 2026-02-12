import { z } from "zod";
import type { Block } from "@blocknote/core";

// ============================================
// TIPOS PRIMITIVOS
// ============================================

export type NoteId = string;
export type BlockId = string;

// ============================================
// TIPOS DE PROPRIEDADES (PLANE-STYLE)
// ============================================

export type PropertyType = 'select' | 'multi_select' | 'date';

export interface PropertyOption {
  value: string;
  label: string;
  color?: string;        // 'blue', 'red', 'green', 'yellow', 'gray', 'purple'
  icon?: string;         // nome do ícone Lucide
}

export interface PropertyDefinition {
  id: string;
  name: string;
  type: PropertyType;
  options?: PropertyOption[];  // para select/multi_select
  defaultValue?: string | string[];
}

export interface FolderConfig {
  properties: PropertyDefinition[];
  version?: string;
  viewSettings?: {
    defaultView?: 'table' | 'kanban';
    collapsedColumns?: string[];
    sortBy?: string;
    sortDirection?: 'asc' | 'desc';
  };
}

export interface PropertyValue {
  propertyId: string;
  value: string | string[] | number | boolean | null;
}

// ============================================
// SCHEMA ZOD - VALIDAÇÃO RUNTIME
// ============================================

export const NoteIdSchema = z.string().uuid();

export const NoteMetaSchema = z.object({
  id: NoteIdSchema,
  title: z.string().min(1).max(200),
  updatedAt: z.string().datetime(),
  blockCount: z.number().int().min(0),
  fileHash: z.string().optional(), // Para sync futuro
  fileSize: z.number().int().optional(), // Para detectar mudanças
});

export const PropertyValueSchema = z.object({
  propertyId: z.string(),
  value: z.union([z.string(), z.array(z.string()), z.number(), z.boolean(), z.null()]),
});

export const NoteSchema = z.object({
  id: NoteIdSchema,
  title: z.string().min(1).max(200),
  blocks: z.array(z.any()), // Block[] do BlockNote - validado separadamente
  properties: z.array(PropertyValueSchema).optional(), // NOVO: propriedades opcionais
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  version: z.literal("1.0"),
});

// ============================================
// INTERFACES TYPESCRIPT
// ============================================

export interface NoteMeta {
  id: NoteId;
  title: string;
  updatedAt: string; // ISO 8601
  blockCount: number;
  fileHash?: string;
  fileSize?: number;
}

export interface Note {
  id: NoteId;
  title: string;
  blocks: Block[]; // Formato nativo do BlockNote
  properties?: PropertyValue[]; // NOVO: metadados da nota (opcional)
  createdAt: string; // ISO 8601
  updatedAt: string; // ISO 8601
  version: "1.0";
}

// ============================================
// TIPOS PARA SQLITE CACHE
// ============================================

export interface NotesCache {
  notes: NoteMeta[];
  lastScan: string; // ISO 8601
}

export interface CacheEntry {
  noteId: NoteId;
  title: string;
  updatedAt: string;
  blockCount: number;
  fileHash?: string;
  fileSize?: number;
}

// ============================================
// ESTADO DA UI (ZUSTAND)
// ============================================

export interface UIState {
  // Seleção
  selectedNoteId: NoteId | null;

  // Sidebar
  sidebarOpen: boolean;
  sidebarWidth: number;

  // Tema
  theme: "light" | "dark" | "system";

  // Estados de UI
  isCreating: boolean;
  isDeleting: boolean;
  isEditorFocused: boolean;
  searchQuery: string;

  // Ações
  selectNote: (id: NoteId | null) => void;
  toggleSidebar: () => void;
  setSidebarWidth: (width: number) => void;
  setTheme: (theme: "light" | "dark" | "system") => void;
  setIsCreating: (value: boolean) => void;
  setIsDeleting: (value: boolean) => void;
  setIsEditorFocused: (value: boolean) => void;
  setSearchQuery: (query: string) => void;
}

// ============================================
// CONFIGURAÇÕES DO VAULT
// ============================================

export interface VaultConfig {
  path: string;
  createdAt: string;
  lastOpened: string;
}

export interface AppSettings {
  vaultPath: string | null;
  theme: "light" | "dark" | "system";
  sidebarWidth: number;
  lastSelectedNoteId: NoteId | null;
}

// ============================================
// FUNÇÕES DE VALIDAÇÃO
// ============================================

export function validateNote(data: unknown): Note | null {
  try {
    const parsed = NoteSchema.parse(data);
    // Validação adicional dos blocks (se necessário)
    return parsed as Note;
  } catch (error) {
    console.error("Invalid note data:", error);
    return null;
  }
}

export function validateNoteMeta(data: unknown): NoteMeta | null {
  try {
    return NoteMetaSchema.parse(data);
  } catch (error) {
    console.error("Invalid note meta:", error);
    return null;
  }
}

// ============================================
// HELPERS
// ============================================

export function createEmptyNote(title: string, properties?: PropertyValue[]): Note {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    title,
    blocks: [
      {
        id: crypto.randomUUID(),
        type: "paragraph",
        props: {
          backgroundColor: "default",
          textColor: "default",
          textAlignment: "left",
        },
        content: [],
      } as any,
    ],
    properties,
    createdAt: now,
    updatedAt: now,
    version: "1.0",
  };
}

export function createNoteMeta(note: Note): NoteMeta {
  return {
    id: note.id,
    title: note.title,
    updatedAt: note.updatedAt,
    blockCount: note.blocks.length,
  };
}

export function updateNote(note: Note, updates: Partial<Note>): Note {
  return {
    ...note,
    ...updates,
    updatedAt: new Date().toISOString(),
  };
}