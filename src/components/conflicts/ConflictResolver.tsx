import { useEffect, useState } from 'react';
import { listen } from '@tauri-apps/api/event';
import type { ConflictInfo, ItemId } from '../../types';

interface ConflictResolverProps {
  onResolve: (itemId: ItemId, useDbVersion: boolean) => void;
}

export function ConflictResolver({ onResolve }: ConflictResolverProps) {
  const [conflicts, setConflicts] = useState<ConflictInfo[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const unlisten = listen<ConflictInfo>('conflict-detected', (event) => {
      setConflicts((prev) => [...prev, event.payload]);
    });

    return () => {
      unlisten.then((f) => f());
    };
  }, []);

  const handleResolve = (useDbVersion: boolean) => {
    const conflict = conflicts[currentIndex];
    if (conflict) {
      onResolve(conflict.itemId, useDbVersion);
      
      // Remover conflito resolvido
      setConflicts((prev) => prev.filter((_, i) => i !== currentIndex));
      
      // Ajustar índice
      if (currentIndex >= conflicts.length - 1) {
        setCurrentIndex(0);
      }
    }
  };

  if (conflicts.length === 0) {
    return null;
  }

  const current = conflicts[currentIndex];
  const dbDate = new Date(current.dbUpdatedAt).toLocaleString();
  const fsDate = new Date(current.fsUpdatedAt).toLocaleString();

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-lg w-full mx-4 p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            ⚠️ Conflito Detectado
          </h2>
          <span className="text-sm text-gray-500">
            {currentIndex + 1} de {conflicts.length}
          </span>
        </div>

        <div className="mb-6">
          <p className="text-gray-700 dark:text-gray-300 mb-4">
            O arquivo <strong className="text-blue-600">{current.itemTitle}</strong> foi modificado
            externamente enquanto você estava editando.
          </p>

          <div className="grid grid-cols-2 gap-4 mb-4">
            <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
              <h3 className="font-semibold text-blue-800 dark:text-blue-200 mb-2">
                📦 Versão do Banco
              </h3>
              <p className="text-sm text-blue-600 dark:text-blue-300">
                Modificado: {dbDate}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Hash: {current.dbContentHash.slice(0, 8)}...
              </p>
            </div>

            <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg">
              <h3 className="font-semibold text-green-800 dark:text-green-200 mb-2">
                📁 Versão do Arquivo
              </h3>
              <p className="text-sm text-green-600 dark:text-green-300">
                Modificado: {fsDate}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Hash: {current.fsContentHash.slice(0, 8)}...
              </p>
            </div>
          </div>

          <p className="text-sm text-gray-500">
            Qual versão você deseja manter?
          </p>
        </div>

        <div className="flex gap-3">
          <button
            onClick={() => handleResolve(true)}
            className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Usar Versão do Banco
          </button>
          <button
            onClick={() => handleResolve(false)}
            className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
          >
            Usar Versão do Arquivo
          </button>
        </div>
      </div>
    </div>
  );
}

// Hook para gerenciar conflitos
export function useConflicts() {
  const [conflicts, setConflicts] = useState<ConflictInfo[]>([]);

  useEffect(() => {
    const unlisten = listen<ConflictInfo>('conflict-detected', (event) => {
      setConflicts((prev) => [...prev, event.payload]);
    });

    return () => {
      unlisten.then((f) => f());
    };
  }, []);

  const resolveConflict = (itemId: ItemId) => {
    setConflicts((prev) => prev.filter((c) => c.itemId !== itemId));
  };

  return { conflicts, resolveConflict };
}
