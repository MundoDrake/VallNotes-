// ============================================
// Centralized Type Exports
// ============================================

// Core types (Single Source of Truth v3.0)
export * from './item';

// Legacy types (serão gradualmente deprecados)
export * from './notion';
export * from './workspace';
export * from './blocknote';

// Re-export Block para compatibilidade
export type { Block } from '@blocknote/core';

// ============================================
// Type Resolution (para resolver conflitos)
// ============================================

// Property types: item.ts tem prioridade (mais completo)
export type { 
  PropertyType, 
  PropertyOption, 
  PropertyDefinition, 
  PropertyValue 
} from './item';

// Workspace: item.ts tem prioridade
export type { Workspace } from './item';

// FolderConfig: item.ts tem prioridade
export type { FolderConfig } from './item';
