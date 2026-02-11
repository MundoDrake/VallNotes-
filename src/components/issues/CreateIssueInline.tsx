import { useState, useRef, useCallback, type KeyboardEvent } from "react";
import { Plus, Loader2 } from "lucide-react";
import { useCreateIssue } from "../../hooks/useQueries";

interface CreateIssueInlineProps {
  projectId: string;
  stateId?: string;
  onCreated?: () => void;
}

export function CreateIssueInline({
  projectId,
  stateId,
  onCreated,
}: CreateIssueInlineProps) {
  const [title, setTitle] = useState("");
  const [isActive, setIsActive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const createIssue = useCreateIssue();

  const handleSubmit = useCallback(async () => {
    const trimmed = title.trim();
    if (!trimmed) return;

    try {
      await createIssue.mutateAsync({
        projectId,
        title: trimmed,
        stateId,
      });
      setTitle("");
      onCreated?.();
      // Keep focus on input for rapid creation
      inputRef.current?.focus();
    } catch {
      // Mutation error is handled by React Query; input keeps its value so
      // the user can retry.
    }
  }, [title, projectId, stateId, createIssue, onCreated]);

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
    if (e.key === "Escape") {
      setTitle("");
      setIsActive(false);
      inputRef.current?.blur();
    }
  };

  const handleFocus = () => setIsActive(true);
  const handleBlur = () => {
    // Slight delay so a click on the surrounding area doesn't dismiss
    // before the submit fires.
    if (!title.trim()) {
      setIsActive(false);
    }
  };

  return (
    <div
      className={`
        flex items-center gap-2 px-3 py-1.5 rounded-md transition-colors
        ${
          isActive
            ? "bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 shadow-sm"
            : "hover:bg-gray-100 dark:hover:bg-gray-800/50 cursor-text"
        }
      `}
      onClick={() => inputRef.current?.focus()}
    >
      {createIssue.isPending ? (
        <Loader2 size={14} className="text-gray-400 animate-spin shrink-0" />
      ) : (
        <Plus size={14} className="text-gray-400 shrink-0" />
      )}

      <input
        ref={inputRef}
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={handleKeyDown}
        onFocus={handleFocus}
        onBlur={handleBlur}
        placeholder="Create issue..."
        disabled={createIssue.isPending}
        className="
          flex-1 bg-transparent text-sm text-gray-700 dark:text-gray-200
          placeholder:text-gray-400 dark:placeholder:text-gray-500
          outline-none disabled:opacity-50
        "
      />
    </div>
  );
}
