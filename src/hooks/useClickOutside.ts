import { useEffect, useCallback, RefObject } from "react";

/**
 * Hook para detectar cliques fora de um elemento
 * Usa mousedown para capturar o evento mais cedo que click
 * 
 * @param ref - Ref do elemento a monitorar
 * @param callback - Função chamada quando clique fora é detectado
 * @param enabled - Se o listener deve estar ativo (default: true)
 */
export function useClickOutside(
  ref: RefObject<HTMLElement | null>,
  callback: () => void,
  enabled: boolean = true
) {
  // Estabiliza o callback para evitar re-registro do listener
  const stableCallback = useCallback(callback, [callback]);

  useEffect(() => {
    if (!enabled) return;

    const handleMouseDown = (event: MouseEvent) => {
      // Verifica se o clique foi fora do elemento
      if (ref.current && !ref.current.contains(event.target as Node)) {
        stableCallback();
      }
    };

    // Usa mousedown para capturar antes do click
    document.addEventListener("mousedown", handleMouseDown);
    
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
    };
  }, [ref, stableCallback, enabled]);
}

/**
 * Hook para detectar cliques fora com handler customizado
 * Útil quando precisa de lógica adicional no handler
 */
export function useClickOutsideWithHandler(
  ref: RefObject<HTMLElement | null>,
  handler: (event: MouseEvent) => void,
  enabled: boolean = true
) {
  const stableHandler = useCallback(handler, [handler]);

  useEffect(() => {
    if (!enabled) return;

    const handleMouseDown = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        stableHandler(event);
      }
    };

    document.addEventListener("mousedown", handleMouseDown);
    
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
    };
  }, [ref, stableHandler, enabled]);
}
