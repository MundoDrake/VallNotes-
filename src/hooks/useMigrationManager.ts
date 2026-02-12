// ============================================
// useMigrationManager - Hook para gerenciar migração de workspaces
// ============================================

import { useState, useEffect, useCallback, useRef } from "react";
import { useMigrationStatus } from "./useItems";
import type { Workspace } from "../types";

interface MigrationManagerState {
  workspacePendingMigration: Workspace | null;
  isCheckingMigration: boolean;
  checkWorkspaceMigration: (workspace: Workspace) => void;
  markMigrationComplete: () => void;
  skipMigration: () => void;
}

export function useMigrationManager(): MigrationManagerState {
  const [workspacePendingMigration, setWorkspacePendingMigration] = useState<Workspace | null>(null);
  const [isCheckingMigration, setIsCheckingMigration] = useState(false);
  const [currentWorkspaceId, setCurrentWorkspaceId] = useState<string | null>(null);
  
  // Ref para evitar processar o mesmo workspace múltiplas vezes
  const processedWorkspaces = useRef<Set<string>>(new Set());
  const isProcessing = useRef(false);

  // Query para verificar status de migração
  const { data: migrationStatus, isLoading } = useMigrationStatus(
    currentWorkspaceId || ""
  );

  // Verifica se um workspace precisa de migração
  const checkWorkspaceMigration = useCallback((workspace: Workspace) => {
    // Evita processar o mesmo workspace novamente
    if (processedWorkspaces.current.has(workspace.id)) {
      return;
    }
    
    // Evita processamento concorrente
    if (isProcessing.current) {
      return;
    }
    
    isProcessing.current = true;
    setIsCheckingMigration(true);
    setCurrentWorkspaceId(workspace.id);
    setWorkspacePendingMigration(workspace);
  }, []);

  // Quando o status carrega, verifica se precisa migrar
  useEffect(() => {
    if (!currentWorkspaceId || isLoading || migrationStatus === undefined) {
      return;
    }
    
    // Marca como processado para evitar loops
    processedWorkspaces.current.add(currentWorkspaceId);
    
    // Se já está completado ou não precisa migrar, limpa o pending
    if (migrationStatus?.status === "completed" || migrationStatus === null) {
      setWorkspacePendingMigration(null);
      setCurrentWorkspaceId(null);
    }
    
    setIsCheckingMigration(false);
    isProcessing.current = false;
  }, [migrationStatus, isLoading, currentWorkspaceId]);

  // Marca migração como completa
  const markMigrationComplete = useCallback(() => {
    setWorkspacePendingMigration(null);
    setCurrentWorkspaceId(null);
    isProcessing.current = false;
  }, []);

  // Pula a migração (usuário escolhe fazer depois)
  const skipMigration = useCallback(() => {
    setWorkspacePendingMigration(null);
    setCurrentWorkspaceId(null);
    isProcessing.current = false;
  }, []);

  return {
    workspacePendingMigration,
    isCheckingMigration,
    checkWorkspaceMigration,
    markMigrationComplete,
    skipMigration,
  };
}
