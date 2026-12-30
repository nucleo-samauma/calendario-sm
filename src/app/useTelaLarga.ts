import { useSyncExternalStore } from 'react';

/** A partir desta largura o Calendário mostra a lista do mês ao lado da grade (tela de computador). */
export const TELA_LARGA = '(min-width: 1360px)';

const consulta = () => (typeof matchMedia === 'function' ? matchMedia(TELA_LARGA) : null);

function assinar(avisar: () => void): () => void {
  const c = consulta();
  c?.addEventListener('change', avisar);
  return () => c?.removeEventListener('change', avisar);
}

/** A janela tem largura de computador? Acompanha o redimensionar. */
export function useTelaLarga(): boolean {
  return useSyncExternalStore(assinar, () => consulta()?.matches ?? false, () => false);
}
