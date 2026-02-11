import { useEffect, useCallback, useRef, useState } from "react";
import { FileText, ArrowLeft, Star, Link2 } from "lucide-react";
import { usePage, useUpdatePage, usePageBacklinks } from "../../hooks/useQueries";
import { useAppStore } from "../../stores/appStore";
import type { Page } from "../../types/models";
import { BlockNoteEditor } from "@blocknote/core";
import { useCreateBlockNote } from "@blocknote/react";
import { BlockNoteView } from "@blocknote/mantine";
import "@blocknote/mantine/style.css";

interface PageEditorProps {
  pageId: string;
}

export function PageEditor({ pageId }: PageEditorProps) {
  const { data: page, isLoading } = usePage(pageId);
  const { data: backlinks = [] } = usePageBacklinks(pageId);
  const updatePage = useUpdatePage();
  const setActivePageId = useAppStore((s) => s.setActivePageId);

  const [title, setTitle] = useState("");
  const [icon, setIcon] = useState<string | null>(null);
  const [showIconPicker, setShowIconPicker] = useState(false);
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pageRef = useRef<Page | null>(null);
  const initializedRef = useRef<string | null>(null);

  // Common emoji set for the icon picker
  const emojiOptions = [
    "📄", "📝", "📋", "📌", "📎", "📁", "📂", "📚",
    "📖", "📓", "📒", "📕", "📗", "📘", "📙", "🗒️",
    "🔖", "🏷️", "💡", "🎯", "🚀", "⭐", "🔥", "💎",
    "🛠️", "⚙️", "🧩", "🎨", "🔬", "📊", "📈", "🗂️",
  ];

  // Sync local state when page loads or changes
  useEffect(() => {
    if (page) {
      pageRef.current = page;
      setTitle(page.title);
      setIcon(page.icon);
    }
  }, [page]);

  // Parse initial content for BlockNote
  const initialContent = (() => {
    if (page?.contentJson) {
      try {
        const parsed = JSON.parse(page.contentJson);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      } catch {
        // fall through to default
      }
    }
    return undefined;
  })();

  // Create BlockNote editor
  const editor = useCreateBlockNote({
    initialContent,
  });

  // Replace editor content when switching between pages
  useEffect(() => {
    if (!editor || !page) return;
    if (initializedRef.current === page.id) return;
    initializedRef.current = page.id;

    if (page.contentJson) {
      try {
        const parsed = JSON.parse(page.contentJson);
        if (Array.isArray(parsed) && parsed.length > 0) {
          editor.replaceBlocks(editor.document, parsed);
          return;
        }
      } catch {
        // fall through
      }
    }
  }, [editor, page]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, []);

  // Debounced save helper
  const debouncedSave = useCallback(
    (updatedPage: Page) => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
      saveTimeoutRef.current = setTimeout(() => {
        updatePage.mutate(updatedPage);
      }, 1500);
    },
    [updatePage]
  );

  // Handle title changes
  const handleTitleChange = useCallback(
    (newTitle: string) => {
      setTitle(newTitle);
      if (!pageRef.current) return;
      const updated: Page = { ...pageRef.current, title: newTitle };
      pageRef.current = updated;
      debouncedSave(updated);
    },
    [debouncedSave]
  );

  // Handle icon selection
  const handleIconSelect = useCallback(
    (emoji: string) => {
      setIcon(emoji);
      setShowIconPicker(false);
      if (!pageRef.current) return;
      const updated: Page = { ...pageRef.current, icon: emoji };
      pageRef.current = updated;
      debouncedSave(updated);
    },
    [debouncedSave]
  );

  // Handle clearing the icon
  const handleIconClear = useCallback(() => {
    setIcon(null);
    setShowIconPicker(false);
    if (!pageRef.current) return;
    const updated: Page = { ...pageRef.current, icon: null };
    pageRef.current = updated;
    debouncedSave(updated);
  }, [debouncedSave]);

  // Handle editor content changes
  const handleEditorChange = useCallback(() => {
    if (!editor || !pageRef.current) return;
    const contentJson = JSON.stringify(editor.document);
    const updated: Page = { ...pageRef.current, contentJson };
    pageRef.current = updated;
    debouncedSave(updated);
  }, [editor, debouncedSave]);

  // Handle clicking a backlink to navigate
  const handleBacklinkClick = useCallback(
    (backlinkPageId: string) => {
      setActivePageId(backlinkPageId);
    },
    [setActivePageId]
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full bg-white dark:bg-gray-900">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (!page) {
    return (
      <div className="flex items-center justify-center h-full bg-white dark:bg-gray-900 text-gray-400">
        <div className="text-center">
          <FileText size={48} className="mx-auto mb-4 opacity-50" />
          <p className="text-lg mb-1">Page not found</p>
          <p className="text-sm">This page may have been moved or deleted.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-white dark:bg-gray-900">
      {/* Header area with icon and title */}
      <div className="px-12 pt-10 pb-4">
        {/* Icon picker */}
        <div className="relative mb-3">
          <button
            onClick={() => setShowIconPicker(!showIconPicker)}
            className="group flex items-center justify-center w-14 h-14 rounded-lg
                       hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            title="Change icon"
          >
            {icon ? (
              <span className="text-4xl">{icon}</span>
            ) : (
              <FileText
                size={32}
                className="text-gray-400 group-hover:text-gray-600 dark:group-hover:text-gray-300"
              />
            )}
          </button>

          {showIconPicker && (
            <div
              className="absolute top-16 left-0 z-50 bg-white dark:bg-gray-800
                          border border-gray-200 dark:border-gray-700 rounded-lg
                          shadow-lg p-3 w-72"
            >
              <div className="flex items-center justify-between mb-2 px-1">
                <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  Choose an icon
                </span>
                {icon && (
                  <button
                    onClick={handleIconClear}
                    className="text-xs text-red-500 hover:text-red-600"
                  >
                    Remove
                  </button>
                )}
              </div>
              <div className="grid grid-cols-8 gap-1">
                {emojiOptions.map((emoji) => (
                  <button
                    key={emoji}
                    onClick={() => handleIconSelect(emoji)}
                    className="w-8 h-8 flex items-center justify-center rounded
                               hover:bg-gray-100 dark:hover:bg-gray-700 text-lg transition-colors"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Title input */}
        <input
          type="text"
          value={title}
          onChange={(e) => handleTitleChange(e.target.value)}
          className="w-full text-3xl font-bold text-gray-900 dark:text-white
                     bg-transparent border-none outline-none
                     placeholder-gray-300 dark:placeholder-gray-600"
          placeholder="Untitled"
        />
      </div>

      {/* BlockNote editor */}
      <div className="flex-1 overflow-y-auto px-8 pb-8">
        <BlockNoteView
          editor={editor}
          onChange={handleEditorChange}
          className="min-h-[300px]"
          theme={
            document.documentElement.classList.contains("dark")
              ? "dark"
              : "light"
          }
        />
      </div>

      {/* Backlinks section */}
      {backlinks.length > 0 && (
        <div className="border-t border-gray-200 dark:border-gray-700 px-12 py-4">
          <div className="flex items-center gap-2 mb-3">
            <Link2 size={14} className="text-gray-400" />
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Backlinks
            </span>
            <span className="text-xs text-gray-400">({backlinks.length})</span>
          </div>
          <div className="space-y-1">
            {backlinks.map((linked) => (
              <button
                key={linked.id}
                onClick={() => handleBacklinkClick(linked.id)}
                className="flex items-center gap-2 w-full px-3 py-1.5 rounded-md
                           text-sm text-gray-700 dark:text-gray-300
                           hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-left"
              >
                {linked.icon ? (
                  <span className="text-sm">{linked.icon}</span>
                ) : (
                  <FileText size={14} className="text-gray-400 flex-shrink-0" />
                )}
                <span className="truncate">{linked.title || "Untitled"}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Save status indicator */}
      <div className="px-12 py-2 text-xs text-gray-400 border-t border-gray-200 dark:border-gray-700 flex justify-between">
        <span>
          {updatePage.isPending
            ? "Saving..."
            : updatePage.isError
              ? "Error saving"
              : "All changes saved"}
        </span>
        <span>{new Date(page.updatedAt).toLocaleString()}</span>
      </div>
    </div>
  );
}
