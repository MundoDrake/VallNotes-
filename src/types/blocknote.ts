// Re-exportar tipos do BlockNote para consistência
export type { BlockNoteEditor } from "@blocknote/core";

// Tipos específicos do nosso uso
export type EditorBlock = any; // Simplificado para evitar problemas de tipo

// Configuração do editor
export interface EditorConfig {
  initialContent?: any[];
  onChange?: (blocks: any[]) => void;
  editable?: boolean;
}
