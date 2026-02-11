import { useState } from "react";
import { Plus, Search, FileText, ChevronRight, Clock } from "lucide-react";
import { useNotes, useCreateNote } from "../../hooks/useNotes";
import { useUIStore } from "../../stores/uiStore";
import type { NoteMeta } from "../../types";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";

export function Sidebar() {
  // Query hooks
  const { data: notes = [], isLoading } = useNotes();
  const createNote = useCreateNote();

  // UI state
  const { selectedNoteId, selectNote, isCreating, setIsCreating } = useUIStore();

  // Local state
  const [searchQuery, setSearchQuery] = useState("");

  // Filtra notas
  const filteredNotes = notes.filter((note) =>
    note.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Últimas 5 notas
  const recentNotes = notes.slice(0, 5);

  // Handler: Criar nota
  const handleCreateNote = async () => {
    setIsCreating(true);
    try {
      const title = `Nova Nota ${notes.length + 1}`;
      const note = await createNote.mutateAsync(title);
      selectNote(note.id);
    } finally {
      setIsCreating(false);
    }
  };

  // Handler: Selecionar nota
  const handleNoteClick = (noteId: string) => {
    if (selectedNoteId === noteId) return;
    selectNote(noteId);
  };

  return (
    <aside className="w-80 bg-gray-50 dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col">
      {/* Botão Nova Nota */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <button
          onClick={handleCreateNote}
          disabled={isCreating || createNote.isPending}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 
                     bg-blue-600 hover:bg-blue-700 text-white rounded-lg
                     transition-colors font-medium text-sm
                     disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Plus className="w-4 h-4" />
          {isCreating || createNote.isPending ? "Criando..." : "Nova Nota"}
        </button>
      </div>

      {/* Busca */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar notas..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-white dark:bg-gray-700 
                       border border-gray-200 dark:border-gray-600 rounded-lg
                       text-sm placeholder-gray-400
                       focus:outline-none focus:ring-2 focus:ring-blue-500
                       dark:text-white"
          />
        </div>
      </div>

      {/* Lista de notas */}
      <div className="flex-1 overflow-y-auto">
        {searchQuery ? (
          <div className="p-2">
            <h3 className="px-3 py-2 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">
              Resultados da Busca
            </h3>
            <NoteList
              notes={filteredNotes}
              selectedNoteId={selectedNoteId}
              onNoteClick={handleNoteClick}
            />
          </div>
        ) : (
          <>
            <div className="p-2">
              <h3 className="px-3 py-2 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase flex items-center gap-2">
                <Clock className="w-3 h-3" />
                Recentes
              </h3>
              <NoteList
                notes={recentNotes}
                selectedNoteId={selectedNoteId}
                onNoteClick={handleNoteClick}
              />
            </div>

            <div className="p-2 border-t border-gray-200 dark:border-gray-700">
              <h3 className="px-3 py-2 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase flex items-center gap-2">
                <FileText className="w-3 h-3" />
                Todas as Notas
              </h3>
              <NoteList
                notes={notes}
                selectedNoteId={selectedNoteId}
                onNoteClick={handleNoteClick}
              />
            </div>
          </>
        )}
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="p-4 text-center text-sm text-gray-500">
          Carregando...
        </div>
      )}
    </aside>
  );
}

// ============================================
// SUB-COMPONENTE: LISTA DE NOTAS
// ============================================

interface NoteListProps {
  notes: NoteMeta[];
  selectedNoteId: string | null;
  onNoteClick: (noteId: string) => void;
}

function NoteList({ notes, selectedNoteId, onNoteClick }: NoteListProps) {
  if (notes.length === 0) {
    return (
      <div className="px-3 py-4 text-sm text-gray-400 text-center">
        Nenhuma nota encontrada
      </div>
    );
  }

  return (
    <div className="space-y-1">
      {notes.map((note) => (
        <button
          key={note.id}
          onClick={() => onNoteClick(note.id)}
          className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors
                      ${
                        selectedNoteId === note.id
                          ? "bg-blue-100 dark:bg-blue-900/30 text-blue-900 dark:text-blue-100"
                          : "hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300"
                      }`}
        >
          <div className="flex items-center gap-2">
            <ChevronRight
              className={`w-3 h-3 transition-transform ${
                selectedNoteId === note.id ? "rotate-90" : ""
              }`}
            />
            <span className="flex-1 truncate font-medium">{note.title}</span>
          </div>
          <div className="ml-5 text-xs text-gray-400 mt-1">
            {formatDistanceToNow(new Date(note.updatedAt), {
              addSuffix: true,
              locale: ptBR,
            })}
          </div>
        </button>
      ))}
    </div>
  );
}
