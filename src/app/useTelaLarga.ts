import { useSyncExternalStore } from 'react';

/** A partir desta largura o Calendário mostra a lista do mês ao lado da grade (tela de computador). */
export const TELA_LARGA = '(min-width: 1360px)';
/** Até esta largura é celular: o título do Calendário vira a escolha de mês e de ano. */
export const TELA_DE_CELULAR = '(max-width: 899px)';

/** Celular deitado (paisagem): tela baixa e larga. O Calendário põe a lista do mês e o menu em gavetas ao lado da grade. */
export const TELA_DEITADA = '(orientation: landscape) and (max-height: 500px) and (max-width: 1000px)';

function useConsulta(texto: string): boolean {
  const consulta = () => (typeof matchMedia === 'function' ? matchMedia(texto) : null);
  return useSyncExternalStore((avisar) => {
    const c = consulta();
    c?.addEventListener('change', avisar);
    return () => c?.removeEventListener('change', avisar);
  }, () => consulta()?.matches ?? false, () => false);
}

/** A janela tem largura de computador? Acompanha o redimensionar. */
export const useTelaLarga = (): boolean => useConsulta(TELA_LARGA);
/** A janela tem largura de celular? */
export const useTelaDeCelular = (): boolean => useConsulta(TELA_DE_CELULAR);
/** O celular está deitado? */
export const useCelularDeitado = (): boolean => useConsulta(TELA_DEITADA);
