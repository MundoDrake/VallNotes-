import type { FilterGroup, FilterCondition } from '../types';
import type { Note } from '../types';

/**
 * Aplica filtros compostos em uma lista de notas
 * @param notes Lista de notas
 * @param filterGroup Grupo de filtros (AND/OR com condições)
 * @returns Notas filtradas
 */
export function applyFilters(notes: Note[], filterGroup?: FilterGroup): Note[] {
  if (!filterGroup || filterGroup.conditions.length === 0) {
    return notes;
  }

  return notes.filter(note => {
    const results = filterGroup.conditions.map(condition => 
      evaluateCondition(note, condition)
    );

    if (filterGroup.operator === 'AND') {
      return results.every(r => r);
    } else {
      return results.some(r => r);
    }
  });
}

/**
 * Avalia uma única condição de filtro
 */
function evaluateCondition(note: Note, condition: FilterCondition): boolean {
  const propertyValue = getPropertyValue(note, condition.property);
  
  switch (condition.operator) {
    case 'equals':
      return propertyValue == condition.value;
    
    case 'not_equals':
      return propertyValue != condition.value;
    
    case 'contains':
      if (Array.isArray(propertyValue)) {
        return propertyValue.includes(condition.value);
      }
      return String(propertyValue).toLowerCase().includes(String(condition.value).toLowerCase());
    
    case 'not_contains':
      if (Array.isArray(propertyValue)) {
        return !propertyValue.includes(condition.value);
      }
      return !String(propertyValue).toLowerCase().includes(String(condition.value).toLowerCase());
    
    case 'gt':
      return Number(propertyValue) > Number(condition.value);
    
    case 'gte':
      return Number(propertyValue) >= Number(condition.value);
    
    case 'lt':
      return Number(propertyValue) < Number(condition.value);
    
    case 'lte':
      return Number(propertyValue) <= Number(condition.value);
    
    case 'is_empty':
      return propertyValue === null || propertyValue === undefined || propertyValue === '' || 
             (Array.isArray(propertyValue) && propertyValue.length === 0);
    
    case 'is_not_empty':
      return propertyValue !== null && propertyValue !== undefined && propertyValue !== '' && 
             (!Array.isArray(propertyValue) || propertyValue.length > 0);
    
    default:
      return true;
  }
}

/**
 * Obtém o valor de uma propriedade de uma nota
 * Suporta tanto properties array quanto frontmatter direto
 */
function getPropertyValue(note: Note, propertyId: string): any {
  // Primeiro tenta no array de properties (formato legado/JSON)
  if (note.properties) {
    const prop = note.properties.find(p => p.propertyId === propertyId);
    if (prop) return prop.value;
  }
  
  // Se não achou, tenta acessar diretamente (formato frontmatter)
  const noteAny = note as any;
  if (noteAny[propertyId] !== undefined) {
    return noteAny[propertyId];
  }
  
  // Propriedades comuns do frontmatter
  const frontmatterMap: Record<string, string> = {
    'status': 'status',
    'priority': 'priority',
    'due_date': 'due',
    'assignee': 'assignee',
    'estimate': 'estimate',
    'labels': 'labels',
    'modules': 'modules',
    'cycle': 'cycle',
    'created': 'createdAt',
    'updated': 'updatedAt',
  };
  
  const frontmatterKey = frontmatterMap[propertyId] || propertyId;
  return noteAny[frontmatterKey];
}

/**
 * Ordena notas baseado em campo e direção
 */
export function sortNotes(notes: Note[], sortBy?: string, sortDirection: 'asc' | 'desc' = 'asc'): Note[] {
  if (!sortBy) return notes;

  return [...notes].sort((a, b) => {
    const valueA = getPropertyValue(a, sortBy);
    const valueB = getPropertyValue(b, sortBy);

    // Handle null/undefined
    if (valueA == null && valueB == null) return 0;
    if (valueA == null) return sortDirection === 'asc' ? -1 : 1;
    if (valueB == null) return sortDirection === 'asc' ? 1 : -1;

    // Compare
    let comparison = 0;
    if (typeof valueA === 'number' && typeof valueB === 'number') {
      comparison = valueA - valueB;
    } else if (typeof valueA === 'boolean' && typeof valueB === 'boolean') {
      comparison = valueA === valueB ? 0 : valueA ? 1 : -1;
    } else {
      comparison = String(valueA).localeCompare(String(valueB));
    }

    return sortDirection === 'asc' ? comparison : -comparison;
  });
}

/**
 * Agrupa notas por um campo específico
 */
export function groupNotes(notes: Note[], groupBy?: string): Map<string, Note[]> {
  if (!groupBy) {
    return new Map([['', notes]]);
  }

  const groups = new Map<string, Note[]>();
  
  notes.forEach(note => {
    const value = String(getPropertyValue(note, groupBy) || 'Sem grupo');
    if (!groups.has(value)) {
      groups.set(value, []);
    }
    groups.get(value)!.push(note);
  });

  return groups;
}
