import { readTextFile, writeTextFile } from '@tauri-apps/plugin-fs';
import YAML from 'js-yaml';
import type { VallNotesProperty } from '../types';

/**
 * Interface para o frontmatter de uma nota
 */
export interface NoteFrontmatter {
  title?: string;
  status?: string;
  priority?: string;
  assignee?: string;
  due?: string;
  created?: string;
  updated?: string;
  tags?: string[];
  [key: string]: any; // Propriedades customizadas
}

/**
 * Parseia o conteúdo de um arquivo .md e extrai frontmatter + conteúdo
 */
export function parseNoteContent(content: string): {
  frontmatter: NoteFrontmatter;
  body: string;
} {
  const frontmatterRegex = /^---\s*\n([\s\S]*?)\n---\s*\n?([\s\S]*)$/;
  const match = content.match(frontmatterRegex);
  
  if (match) {
    try {
      const frontmatter = YAML.load(match[1]) as NoteFrontmatter;
      const body = match[2].trimStart();
      return { frontmatter: frontmatter || {}, body };
    } catch (error) {
      console.error('[frontmatter] Erro ao parsear YAML:', error);
      return { frontmatter: {}, body: content };
    }
  }
  
  // Sem frontmatter
  return { frontmatter: {}, body: content };
}

/**
 * Converte frontmatter + body em conteúdo de arquivo .md
 */
export function stringifyNoteContent(
  frontmatter: NoteFrontmatter,
  body: string
): string {
  // Remove propriedades vazias ou undefined
  const cleanedFrontmatter = Object.entries(frontmatter).reduce((acc, [key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      acc[key] = value;
    }
    return acc;
  }, {} as NoteFrontmatter);
  
  // Se não há frontmatter, retorna apenas o body
  if (Object.keys(cleanedFrontmatter).length === 0) {
    return body;
  }
  
  const yaml = YAML.dump(cleanedFrontmatter, {
    indent: 2,
    lineWidth: -1, // Não quebra linhas
    noRefs: true,
    sortKeys: false, // Mantém ordem das chaves
  });
  
  return `---\n${yaml}---\n\n${body}`;
}

/**
 * Lê um arquivo .md e retorna frontmatter + conteúdo
 */
export async function readNoteWithFrontmatter(
  filePath: string
): Promise<{ frontmatter: NoteFrontmatter; body: string }> {
  try {
    const content = await readTextFile(filePath);
    return parseNoteContent(content);
  } catch (error) {
    console.error('[frontmatter] Erro ao ler arquivo:', error);
    throw error;
  }
}

/**
 * Escreve um arquivo .md com frontmatter + conteúdo
 */
export async function writeNoteWithFrontmatter(
  filePath: string,
  frontmatter: NoteFrontmatter,
  body: string
): Promise<void> {
  try {
    const content = stringifyNoteContent(frontmatter, body);
    await writeTextFile(filePath, content);
  } catch (error) {
    console.error('[frontmatter] Erro ao escrever arquivo:', error);
    throw error;
  }
}

/**
 * Cria frontmatter padrão baseado nas propriedades definidas no VallNotesConfig
 */
export function createDefaultFrontmatter(
  title: string,
  properties: VallNotesProperty[] = []
): NoteFrontmatter {
  const frontmatter: NoteFrontmatter = {
    title,
    created: new Date().toISOString().split('T')[0], // YYYY-MM-DD
    updated: new Date().toISOString().split('T')[0],
  };
  
  // Adiciona propriedades com valores default
  properties.forEach(prop => {
    if (prop.defaultValue !== undefined) {
      frontmatter[prop.id] = prop.defaultValue;
    }
  });
  
  return frontmatter;
}

/**
 * Atualiza uma propriedade específica no frontmatter
 */
export function updateFrontmatterProperty(
  frontmatter: NoteFrontmatter,
  propertyId: string,
  value: any
): NoteFrontmatter {
  return {
    ...frontmatter,
    [propertyId]: value,
    updated: new Date().toISOString().split('T')[0],
  };
}

/**
 * Extrai propriedades relevantes do frontmatter para exibição na tabela
 */
export function extractPropertiesForDisplay(
  frontmatter: NoteFrontmatter,
  propertyIds: string[]
): Record<string, any> {
  const result: Record<string, any> = {};
  
  propertyIds.forEach(id => {
    result[id] = frontmatter[id] ?? null;
  });
  
  return result;
}

/**
 * Verifica se uma nota tem frontmatter
 */
export function hasFrontmatter(content: string): boolean {
  return /^---\s*\n/.test(content);
}

/**
 * Converte propriedades do formato VallNotes para frontmatter
 */
export function vallNotesPropertiesToFrontmatter(
  properties: Array<{ propertyId: string; value: any }>
): NoteFrontmatter {
  const frontmatter: NoteFrontmatter = {};
  
  properties.forEach(prop => {
    frontmatter[prop.propertyId] = prop.value;
  });
  
  return frontmatter;
}

/**
 * Converte frontmatter para formato de propriedades do VallNotes
 */
export function frontmatterToVallNotesProperties(
  frontmatter: NoteFrontmatter
): Array<{ propertyId: string; value: any }> {
  return Object.entries(frontmatter)
    .filter(([key]) => !['title', 'created', 'updated'].includes(key))
    .map(([propertyId, value]) => ({
      propertyId,
      value,
    }));
}
