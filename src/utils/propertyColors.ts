// Map de cores semânticas para Tailwind (estilo Linear)
export const semanticColors = {
  gray: {
    bg: 'bg-gray-100',
    text: 'text-gray-700',
    border: 'border-gray-200',
    hover: 'hover:bg-gray-200',
  },
  blue: {
    bg: 'bg-blue-100',
    text: 'text-blue-700',
    border: 'border-blue-200',
    hover: 'hover:bg-blue-200',
  },
  yellow: {
    bg: 'bg-yellow-100',
    text: 'text-yellow-700',
    border: 'border-yellow-200',
    hover: 'hover:bg-yellow-200',
  },
  green: {
    bg: 'bg-green-100',
    text: 'text-green-700',
    border: 'border-green-200',
    hover: 'hover:bg-green-200',
  },
  red: {
    bg: 'bg-red-100',
    text: 'text-red-700',
    border: 'border-red-200',
    hover: 'hover:bg-red-200',
  },
  purple: {
    bg: 'bg-purple-100',
    text: 'text-purple-700',
    border: 'border-purple-200',
    hover: 'hover:bg-purple-200',
  },
} as const;

export type SemanticColor = keyof typeof semanticColors;

export function getColorClasses(color: string | undefined) {
  return semanticColors[color as SemanticColor] || semanticColors.gray;
}

// Cores para o dark mode (se necessário no futuro)
export const semanticColorsDark = {
  gray: {
    bg: 'dark:bg-gray-800',
    text: 'dark:text-gray-300',
    border: 'dark:border-gray-700',
    hover: 'dark:hover:bg-gray-700',
  },
  blue: {
    bg: 'dark:bg-blue-900/30',
    text: 'dark:text-blue-300',
    border: 'dark:border-blue-800',
    hover: 'dark:hover:bg-blue-900/50',
  },
  yellow: {
    bg: 'dark:bg-yellow-900/30',
    text: 'dark:text-yellow-300',
    border: 'dark:border-yellow-800',
    hover: 'dark:hover:bg-yellow-900/50',
  },
  green: {
    bg: 'dark:bg-green-900/30',
    text: 'dark:text-green-300',
    border: 'dark:border-green-800',
    hover: 'dark:hover:bg-green-900/50',
  },
  red: {
    bg: 'dark:bg-red-900/30',
    text: 'dark:text-red-300',
    border: 'dark:border-red-800',
    hover: 'dark:hover:bg-red-900/50',
  },
  purple: {
    bg: 'dark:bg-purple-900/30',
    text: 'dark:text-purple-300',
    border: 'dark:border-purple-800',
    hover: 'dark:hover:bg-purple-900/50',
  },
} as const;
