import { useState, useCallback } from "react";
import { FileText, Plus, Star, ChevronRight, ChevronDown } from "lucide-react";
import { usePages, useCreatePage, useUpdatePage } from "../../hooks/useQueries";
import { useAppStore } from "../../stores/appStore";
import type { Page } from "../../types/models";

interface PageListProps {
  projectId: string;
}

// -------------------------------------------------------------------
// Recursive page-tree item
// -------------------------------------------------------------------

interface PageItemProps {
  page: Page;
  projectId: string;
  depth: number;
  activePageId: string | null;
  onSelect: (pageId: string) => void;
}

function PageItem({ page, projectId, depth, activePageId, onSelect }: PageItemProps) {
  const [expanded, setExpanded] = useState(false);
  const updatePage = useUpdatePage();

  // Fetch children only when expanded
  const { data: children = [] } = usePages(
    expanded ? projectId : null,
    page.id
  );

  const isActive = activePageId === page.id;

  const handleToggle = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      setExpanded((prev) => !prev);
    },
    []
  );

  const handleFavoriteToggle = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      updatePage.mutate({
        ...page,
        isFavorite: !page.isFavorite,
      });
    },
    [page, updatePage]
  );

  return (
    <div>
      <button
        onClick={() => onSelect(page.id)}
        className={`
          group flex items-center gap-1.5 w-full px-2 py-1 rounded-md text-sm
          transition-colors text-left
          ${
            isActive
              ? "bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300"
              : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
          }
        `}
        style={{ paddingLeft: `${8 + depth * 20}px` }}
      >
        {/* Expand/collapse chevron */}
        <span
          onClick={handleToggle}
          className="flex-shrink-0 w-4 h-4 flex items-center justify-center
                     text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
        >
          {expanded ? (
            <ChevronDown size={14} />
          ) : (
            <ChevronRight size={14} />
          )}
        </span>

        {/* Page icon */}
        {page.icon ? (
          <span className="text-sm flex-shrink-0">{page.icon}</span>
        ) : (
          <FileText size={14} className="text-gray-400 flex-shrink-0" />
        )}

        {/* Title */}
        <span className="truncate flex-1">{page.title || "Untitled"}</span>

        {/* Favorite star */}
        <span
          onClick={handleFavoriteToggle}
          className={`
            flex-shrink-0 transition-opacity
            ${
              page.isFavorite
                ? "text-yellow-500 opacity-100"
                : "text-gray-400 opacity-0 group-hover:opacity-100 hover:text-yellow-500"
            }
          `}
        >
          <Star size={14} fill={page.isFavorite ? "currentColor" : "none"} />
        </span>
      </button>

      {/* Children (sub-pages) */}
      {expanded && children.length > 0 && (
        <div>
          {children.map((child) => (
            <PageItem
              key={child.id}
              page={child}
              projectId={projectId}
              depth={depth + 1}
              activePageId={activePageId}
              onSelect={onSelect}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// -------------------------------------------------------------------
// Main PageList component
// -------------------------------------------------------------------

export function PageList({ projectId }: PageListProps) {
  const { data: rootPages = [], isLoading } = usePages(projectId);
  const createPage = useCreatePage();
  const activePageId = useAppStore((s) => s.activePageId);
  const setActivePageId = useAppStore((s) => s.setActivePageId);

  const [isCreating, setIsCreating] = useState(false);
  const [newTitle, setNewTitle] = useState("");

  const handleSelect = useCallback(
    (pageId: string) => {
      setActivePageId(pageId);
    },
    [setActivePageId]
  );

  const handleCreate = useCallback(() => {
    setIsCreating(true);
  }, []);

  const handleCreateSubmit = useCallback(() => {
    const trimmed = newTitle.trim();
    if (!trimmed) {
      setIsCreating(false);
      setNewTitle("");
      return;
    }

    createPage.mutate(
      { projectId, title: trimmed },
      {
        onSuccess: (page) => {
          setActivePageId(page.id);
          setIsCreating(false);
          setNewTitle("");
        },
      }
    );
  }, [newTitle, projectId, createPage, setActivePageId]);

  const handleCreateKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter") {
        handleCreateSubmit();
      } else if (e.key === "Escape") {
        setIsCreating(false);
        setNewTitle("");
      }
    },
    [handleCreateSubmit]
  );

  return (
    <div className="bg-white dark:bg-gray-900 h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700">
        <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
          Pages
        </span>
        <button
          onClick={handleCreate}
          className="flex items-center gap-1 px-2 py-1 text-xs font-medium
                     text-gray-600 dark:text-gray-400
                     hover:bg-gray-100 dark:hover:bg-gray-800
                     rounded-md transition-colors"
          title="New Page"
        >
          <Plus size={14} />
          <span>New Page</span>
        </button>
      </div>

      {/* Page tree */}
      <div className="flex-1 overflow-y-auto px-2 py-2 space-y-0.5">
        {isLoading && (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600" />
          </div>
        )}

        {!isLoading && rootPages.length === 0 && !isCreating && (
          <div className="flex flex-col items-center justify-center py-12 text-gray-400">
            <FileText size={32} className="mb-3 opacity-50" />
            <p className="text-sm mb-1">No pages yet</p>
            <button
              onClick={handleCreate}
              className="text-xs text-blue-500 hover:text-blue-600 mt-1"
            >
              Create your first page
            </button>
          </div>
        )}

        {/* Inline new page input */}
        {isCreating && (
          <div className="flex items-center gap-1.5 px-2 py-1">
            <FileText size={14} className="text-gray-400 flex-shrink-0" />
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              onKeyDown={handleCreateKeyDown}
              onBlur={handleCreateSubmit}
              autoFocus
              placeholder="Page title..."
              className="flex-1 text-sm bg-transparent border-none outline-none
                         text-gray-900 dark:text-white
                         placeholder-gray-400 dark:placeholder-gray-500"
            />
          </div>
        )}

        {/* Root pages */}
        {rootPages.map((page) => (
          <PageItem
            key={page.id}
            page={page}
            projectId={projectId}
            depth={0}
            activePageId={activePageId}
            onSelect={handleSelect}
          />
        ))}
      </div>
    </div>
  );
}
