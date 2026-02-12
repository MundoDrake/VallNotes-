import { useEffect, useCallback, useRef, useState, useMemo } from "react";
import { useCreateBlockNote, SuggestionMenuController, getDefaultReactSlashMenuItems } from "@blocknote/react";
import { BlockNoteSchema, defaultBlockSpecs } from "@blocknote/core";
import { filterSuggestionItems } from "@blocknote/core/extensions";
import { BlockNoteView } from "@blocknote/mantine";
import "@blocknote/mantine/style.css";
import { useUIStore } from "../../stores/uiStore";
import { useWorkspaceStore } from "../../stores/workspaceStore";
import { readNoteByPath, writeNoteByPath } from "../../services/workspaceFs";
import { readFolderConfig, createDefaultFolderConfig } from "../../services/folderConfig";
import { PropertiesHeader } from "../properties";
import type { Note, FolderConfig, PropertyValue } from "../../types";
import { join } from "@tauri-apps/api/path";

// Schema customizado
const schema = BlockNoteSchema.create({
  blockSpecs: defaultBlockSpecs,
});

interface BlockEditorProps {
  workspaceId: string;
  relativePath: string;
}

export function BlockEditor({ workspaceId, relativePath }: BlockEditorProps) {
  // Store state
  const workspaces = useWorkspaceStore((state) => state.workspaces);
  const workspace = workspaces.find((w) => w.id === workspaceId);

  // Local state
  const [note, setNote] = useState<Note | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [folderConfig, setFolderConfig] = useState<FolderConfig | null>(null);
  const [isLoadingConfig, setIsLoadingConfig] = useState(true);

  // UI state
  const setIsEditorFocused = useUIStore((state) => state.setIsEditorFocused);

  // Ref para debounce
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Carregar nota
  useEffect(() => {
    async function loadNote() {
      if (!workspace) return;

      setIsLoading(true);
      setSaveError(null);

      try {
        const loadedNote = await readNoteByPath(workspace, relativePath);
        if (loadedNote) {
          setNote(loadedNote);
        } else {
          setNote(null);
        }
      } catch (error) {
        console.error("Erro ao carregar nota:", error);
        setSaveError("Erro ao carregar nota");
      } finally {
        setIsLoading(false);
      }
    }

    loadNote();
    loadNote();
  }, [workspace, relativePath]);

  // Debugging logs
  useEffect(() => {
    if (workspace) {
      console.log("[BlockEditor] Workspace:", workspace.path);
      console.log("[BlockEditor] Relative Path:", relativePath);
    }
  }, [workspace, relativePath]);

  // Carregar folderConfig quando nota mudar
  useEffect(() => {
    async function loadFolderConfig() {
      if (!workspace || !relativePath) {
        setIsLoadingConfig(false);
        return;
      }

      setIsLoadingConfig(true);
      try {
        // Extrair pasta pai do relativePath
        const pathParts = relativePath.split('/');
        pathParts.pop(); // remove nome do arquivo
        const parentPath = pathParts.join('/');

        const folderPath = parentPath
          ? await join(workspace.path, parentPath)
          : workspace.path;

        const config = await readFolderConfig(folderPath);
        setFolderConfig(config);
      } catch (error) {
        console.error('Erro ao carregar folder config:', error);
        setFolderConfig(null);
      } finally {
        setIsLoadingConfig(false);
      }
    }

    loadFolderConfig();
  }, [workspace, relativePath]);

  // Handler para criar config padrão
  const handleCreateConfig = async () => {
    if (!workspace || !relativePath) return;

    const pathParts = relativePath.split('/');
    pathParts.pop();
    const parentPath = pathParts.join('/');
    const folderPath = parentPath
      ? await join(workspace.path, parentPath)
      : workspace.path;

    const config = await createDefaultFolderConfig(folderPath);
    setFolderConfig(config);
  };

  // Handler para atualizar propriedades
  const handlePropertiesChange = (properties: PropertyValue[]) => {
    if (!note) return;

    const updatedNote: Note = {
      ...note,
      properties,
      updatedAt: new Date().toISOString(),
    };

    setNote(updatedNote);
    debouncedSave(updatedNote);
  };

  // Criar editor BlockNote
  const editor = useCreateBlockNote({
    schema,
    initialContent: note?.blocks || [
      {
        id: crypto.randomUUID(),
        type: "paragraph",
        props: {},
        content: [],
      },
    ],
  });

  // Slash menu items memoizados - só criar quando editor estiver pronto
  const slashMenuItems = useMemo(() => {
    if (!editor) return [];
    return getDefaultReactSlashMenuItems(editor);
  }, [editor]);

  // Atualizar conteúdo quando a nota muda
  useEffect(() => {
    if (note && editor) {
      editor.replaceBlocks(editor.document, note.blocks);
    }
  }, [note?.id]); // Só quando ID muda

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, []);

  // Função de salvamento
  const saveNote = useCallback(
    async (updatedNote: Note) => {
      if (!workspace) return;

      setIsSaving(true);
      setSaveError(null);

      try {
        await writeNoteByPath(workspace, relativePath, updatedNote);
        setNote(updatedNote);
      } catch (error) {
        console.error("Erro ao salvar nota:", error);
        setSaveError("Erro ao salvar");
      } finally {
        setIsSaving(false);
      }
    },
    [workspace, relativePath]
  );

  // Debounced save function
  const debouncedSave = useCallback(
    (updatedNote: Note) => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
      saveTimeoutRef.current = setTimeout(() => {
        saveNote(updatedNote);
      }, 1000);
    },
    [saveNote]
  );

  // Handler de mudança
  const handleChange = useCallback(() => {
    if (!note || !editor || !workspace) return;

    const updatedNote: Note = {
      ...note,
      blocks: editor.document,
      updatedAt: new Date().toISOString(),
    };

    // Atualiza estado local imediatamente (UI otimista)
    setNote(updatedNote);

    // Salva com debounce
    debouncedSave(updatedNote);
  }, [note, editor, workspace, debouncedSave]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!note || !workspace) {
    return (
      <div className="flex items-center justify-center h-full text-gray-400">
        <div className="text-center">
          <p className="text-lg mb-2">Nota não encontrada</p>
          <p className="text-sm">O arquivo pode ter sido movido ou deletado</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Título da nota */}
      <div className="px-8 pt-8 pb-2">
        <input
          type="text"
          value={note.title}
          readOnly
          className="w-full text-4xl font-bold text-gray-900 dark:text-white 
                     bg-transparent border-none outline-none
                     placeholder-gray-400"
          placeholder="Título da nota"
        />
        <p className="text-sm text-gray-400 mt-2">
          {workspace.name} / {relativePath}
        </p>
      </div>

      {/* Header de Propriedades */}
      {!isLoadingConfig && (
        <PropertiesHeader
          note={note}
          folderConfig={folderConfig}
          onChange={handlePropertiesChange}
          onCreateConfig={handleCreateConfig}
        />
      )}

      {/* Editor */}
      <div className="flex-1 overflow-y-auto px-8 pb-8">
        <BlockNoteView
          editor={editor}
          onChange={handleChange}
          onFocus={() => setIsEditorFocused(true)}
          onBlur={() => setIsEditorFocused(false)}
          className="min-h-[300px]"
          theme={document.documentElement.classList.contains("dark") ? "dark" : "light"}
          slashMenu={false}
        >
          {/* Slash Menu Controller */}
          <SuggestionMenuController
            triggerCharacter="/"
            getItems={async (query: string) =>
              filterSuggestionItems(slashMenuItems, query)
            }
          />
        </BlockNoteView>
      </div>

      {/* Status de salvamento */}
      <div className="px-8 py-2 text-xs text-gray-400 border-t border-gray-200 dark:border-gray-700 flex justify-between">
        <span>
          {isSaving ? "Salvando..." : saveError ? `Erro: ${saveError}` : "Todas as alterações salvas"}
        </span>
        <span>{new Date(note.updatedAt).toLocaleString()}</span>
      </div>
    </div>
  );
}
