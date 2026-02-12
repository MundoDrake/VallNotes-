// ============================================
// EditorWrapper - Conectado ao SQLite via useContent
// ============================================

import { useEffect, useCallback, useRef, useState, useMemo } from "react";
import { useCreateBlockNote, SuggestionMenuController, getDefaultReactSlashMenuItems } from "@blocknote/react";
import { BlockNoteSchema, defaultBlockSpecs } from "@blocknote/core";
import { filterSuggestionItems } from "@blocknote/core/extensions";
import { BlockNoteView } from "@blocknote/mantine";
import "@blocknote/mantine/style.css";
import { useContent, useSaveContent } from "../../hooks";
import { useDebounce } from "../../hooks/useDebounce";
import { Loader2, Check, AlertCircle } from "lucide-react";
import type { ItemId } from "../../types";

// Schema customizado
const schema = BlockNoteSchema.create({
  blockSpecs: defaultBlockSpecs,
});

interface EditorWrapperProps {
  itemId: ItemId;
  onTitleChange?: (title: string) => void;
}

export function EditorWrapper({ itemId, onTitleChange }: EditorWrapperProps) {
  // Hooks de dados
  const { data: content, isLoading, error } = useContent(itemId);
  const saveMutation = useSaveContent();
  
  // Estado local
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [localContent, setLocalContent] = useState<unknown>(null);
  const [isReady, setIsReady] = useState(false);
  
  // Refs
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Criar editor apenas quando conteúdo estiver pronto
  const editor = useCreateBlockNote({
    schema,
    initialContent: localContent as any || [
      {
        id: crypto.randomUUID(),
        type: "paragraph",
        props: {},
        content: [],
      },
    ],
  });

  // Atualizar conteúdo local quando carregar do DB
  useEffect(() => {
    if (content && !localContent) {
      setLocalContent(content);
      setIsReady(true);
      
      // Se editor existe, substituir conteúdo
      if (editor) {
        editor.replaceBlocks(editor.document, content as any);
      }
    }
  }, [content, editor]);

  // Debounced save
  const debouncedSave = useDebounce(
    useCallback(async (contentToSave: unknown) => {
      if (!itemId || !contentToSave) return;
      
      setSaveStatus('saving');
      
      try {
        await saveMutation.mutateAsync({ itemId, content: contentToSave });
        setSaveStatus('saved');
        
        // Reset para 'idle' após 2 segundos
        setTimeout(() => {
          setSaveStatus(prev => prev === 'saved' ? 'idle' : prev);
        }, 2000);
      } catch (err) {
        console.error('Failed to save content:', err);
        setSaveStatus('error');
      }
    }, [itemId, saveMutation]),
    800 // 800ms debounce
  );

  // Handler de mudança
  const handleChange = useCallback(() => {
    if (!editor) return;
    
    const currentContent = editor.document;
    setLocalContent(currentContent);
    debouncedSave(currentContent);
  }, [editor, debouncedSave]);

  // Extrair título do primeiro heading (se existir)
  useEffect(() => {
    if (editor && onTitleChange) {
      const firstBlock = editor.document[0];
      if (firstBlock?.type === 'heading') {
        const text = firstBlock.content?.map((c: any) => c.text).join('') || '';
        if (text) onTitleChange(text);
      }
    }
  }, [editor?.document, onTitleChange]);

  // Slash menu items
  const slashMenuItems = useMemo(() => {
    if (!editor) return [];
    return getDefaultReactSlashMenuItems(editor);
  }, [editor]);

  // Cleanup
  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, []);

  // Loading state
  if (isLoading || !isReady) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        <p className="text-gray-500 text-sm">Carregando conteúdo...</p>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <AlertCircle className="w-12 h-12 text-red-500" />
        <p className="text-red-600 font-medium">Erro ao carregar conteúdo</p>
        <p className="text-gray-500 text-sm max-w-md text-center">
          {error instanceof Error ? error.message : 'Erro desconhecido'}
        </p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Editor */}
      <div className="flex-1 overflow-y-auto">
        <BlockNoteView
          editor={editor}
          onChange={handleChange}
          className="min-h-[400px] py-4"
          theme={document.documentElement.classList.contains("dark") ? "dark" : "light"}
          slashMenu={false}
        >
          <SuggestionMenuController
            triggerCharacter="/"
            getItems={async (query: string) =>
              filterSuggestionItems(slashMenuItems, query)
            }
          />
        </BlockNoteView>
      </div>

      {/* Status bar */}
      <div className="px-4 py-2 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          {saveStatus === 'saving' && (
            <>
              <Loader2 className="w-3 h-3 animate-spin text-blue-600" />
              <span className="text-blue-600">Salvando...</span>
            </>
          )}
          {saveStatus === 'saved' && (
            <>
              <Check className="w-3 h-3 text-green-600" />
              <span className="text-green-600">Salvo</span>
            </>
          )}
          {saveStatus === 'error' && (
            <>
              <AlertCircle className="w-3 h-3 text-red-600" />
              <span className="text-red-600">Erro ao salvar</span>
            </>
          )}
          {saveStatus === 'idle' && (
            <span className="text-gray-400">Pronto para editar</span>
          )}
        </div>
        
        <div className="text-gray-400">
          {editor?.document?.length || 0} blocos
        </div>
      </div>
    </div>
  );
}
