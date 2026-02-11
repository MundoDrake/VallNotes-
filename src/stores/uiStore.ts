import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { NoteId } from "../types";

// ============================================
// INTERFACE DO ESTADO
// ============================================

interface UIState {
  // Seleção
  selectedNoteId: NoteId | null;
  selectNote: (id: NoteId | null) => void;

  // Sidebar
  sidebarOpen: boolean;
  sidebarWidth: number;
  toggleSidebar: () => void;
  setSidebarWidth: (width: number) => void;

  // Tema
  theme: "light" | "dark" | "system";
  setTheme: (theme: "light" | "dark" | "system") => void;

  // Estados de UI
  isCreating: boolean;
  setIsCreating: (value: boolean) => void;

  isDeleting: boolean;
  setIsDeleting: (value: boolean) => void;

  isEditorFocused: boolean;
  setIsEditorFocused: (value: boolean) => void;

  searchQuery: string;
  setSearchQuery: (query: string) => void;
}

// ============================================
// STORE COM PERSISTÊNCIA
// ============================================

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      // Valores iniciais
      selectedNoteId: null,
      sidebarOpen: true,
      sidebarWidth: 280,
      theme: "system",
      isCreating: false,
      isDeleting: false,
      isEditorFocused: false,
      searchQuery: "",

      // Ações
      selectNote: (id) => set({ selectedNoteId: id }),

      toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),

      setSidebarWidth: (width) => set({ sidebarWidth: width }),

      setTheme: (theme) => set({ theme }),

      setIsCreating: (value) => set({ isCreating: value }),

      setIsDeleting: (value) => set({ isDeleting: value }),

      setIsEditorFocused: (value) => set({ isEditorFocused: value }),

      setSearchQuery: (query) => set({ searchQuery: query }),
    }),
    {
      name: "notionmd-ui-storage",
      partialize: (state) => ({
        sidebarOpen: state.sidebarOpen,
        sidebarWidth: state.sidebarWidth,
        theme: state.theme,
        selectedNoteId: state.selectedNoteId,
      }),
    }
  )
);

// ============================================
// SELECTORS (OPCIONAL - PERFORMANCE)
// ============================================

export const selectSelectedNoteId = (state: UIState) => state.selectedNoteId;
export const selectSidebarOpen = (state: UIState) => state.sidebarOpen;
export const selectTheme = (state: UIState) => state.theme;