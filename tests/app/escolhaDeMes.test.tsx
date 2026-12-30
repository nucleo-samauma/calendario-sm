/**
 * Calendário no celular: o título vira a escolha de mês e de ano (pedido do dono, 30/12/2026), para ir direto a
 * qualquer mês sem passar um por um. No computador o título continua texto. Dados fictícios.
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NIVEL_EDICAO, banco, entrarComo, reiniciarBanco } from './apoio/supabaseFalso';
import { reiniciarFiltro } from './apoio/bancoComFiltro';
import { definirOnline, desmontarTudo, esperar, montar, prepararNavegador } from './apoio/tela';
import { deISO, hojeBrasil } from '../../src/dominio/datas';
import { TELA_DE_CELULAR } from '../../src/app/useTelaLarga';

vi.mock('../../src/dados/supabase', async () => ({ supabase: (await import('./apoio/bancoComFiltro')).supabaseComFiltro }));

const { default: App } = await import('../../src/app/App');
const { definirVersaoMinimaParaTeste } = await import('../../src/app/useVersaoMinima');
const { esquecerTipos } = await import('../../src/app/cacheTipos');

function largura(celular: boolean): void {
  vi.stubGlobal('matchMedia', (consulta: string) => ({
    matches: celular && consulta === TELA_DE_CELULAR, media: consulta, onchange: null,
    addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false,
  }));
}
/** Escolhe uma opção de um <select> do jeito que o React enxerga. */
async function escolher(campo: HTMLSelectElement, valor: string): Promise<void> {
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(campo, valor);
    campo.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

/** Um dedo (ou o mouse) que encosta na grade num ponto e solta noutro. */
async function deslizar(x0: number, y0: number, x1: number, y1: number, tipo = 'touch'): Promise<void> {
  const grade = document.querySelector('.grade')!;
  const evento = (nome: string, x: number, y: number) => {
    const e = new MouseEvent(nome, { bubbles: true, cancelable: true, clientX: x, clientY: y });
    Object.defineProperties(e, { pointerType: { value: tipo }, pointerId: { value: 7 }, isPrimary: { value: true } });
    return e;
  };
  await act(async () => { grade.dispatchEvent(evento('pointerdown', x0, y0)); });
  await act(async () => { grade.dispatchEvent(evento('pointerup', x1, y1)); });
}

beforeEach(() => {
  prepararNavegador();
  definirOnline(true);
  reiniciarBanco();
  reiniciarFiltro();
  localStorage.clear();
  sessionStorage.clear();
  esquecerTipos();
  definirVersaoMinimaParaTeste(null);
  banco.tabelas.registros = [];
  entrarComo(NIVEL_EDICAO);
});
afterEach(async () => { await desmontarTudo(); vi.restoreAllMocks(); });

const campo = (nome: string) => document.querySelector<HTMLSelectElement>(`h1 select[aria-label="${nome}"]`);
async function abrir(): Promise<void> {
  window.location.hash = '#/?mes=2031-03';
  await montar(<App />);
  await esperar(() => document.querySelector('.grade') !== null, 'a grade');
}

describe('escolha de mês e de ano no celular', () => {
  it('o título mostra o mês e o ano da tela, com os 12 meses e os anos em volta de hoje', async () => {
    largura(true);
    await abrir();
    expect(campo('Mês')!.value).toBe('3');
    expect([...campo('Mês')!.options].map((o) => o.textContent)).toHaveLength(12);
    expect(campo('Ano')!.value).toBe('2031');
    const anos = [...campo('Ano')!.options].map((o) => Number(o.textContent));
    const hoje = deISO(hojeBrasil()).ano;
    expect(anos).toContain(hoje - 3);
    expect(anos).toContain(hoje + 5);
    // o ano da tela entra na lista mesmo fora da faixa, e em ordem
    expect(anos).toContain(2031);
    expect(anos).toEqual([...anos].sort((a, b) => a - b));
  });

  it('escolher o mês e depois o ano leva a grade para lá', async () => {
    largura(true);
    await abrir();
    await escolher(campo('Mês')!, '11');
    await esperar(() => document.querySelector('[data-dia="2031-11-15"]') !== null, 'novembro de 2031');
    expect(window.location.hash).toContain('mes=2031-11');
    const outro = String(deISO(hojeBrasil()).ano + 1);
    await escolher(campo('Ano')!, outro);
    await esperar(() => document.querySelector(`[data-dia="${outro}-11-15"]`) !== null, 'novembro do outro ano');
    expect(campo('Mês')!.value).toBe('11');
  });

  it('deslizar o dedo na grade: direita volta um mês, esquerda avança, para baixo ano seguinte, para cima ano anterior', async () => {
    largura(true);
    await abrir();
    // no celular não há setas
    expect(document.querySelector('button[aria-label="Próximo mês"]')).toBeNull();
    expect(document.body.textContent).toContain('Deslize para os lados para mudar de mês');
    await deslizar(200, 300, 320, 310);
    expect(window.location.hash).toContain('mes=2031-02');
    await deslizar(320, 300, 200, 290);
    await deslizar(320, 300, 200, 290);
    expect(window.location.hash).toContain('mes=2031-04');
    await deslizar(200, 200, 210, 330);
    expect(window.location.hash).toContain('mes=2032-04');
    await deslizar(200, 330, 195, 200);
    await deslizar(200, 330, 195, 200);
    expect(window.location.hash).toContain('mes=2030-04');
    // curto demais ou na diagonal: fica onde está; com o mouse, também
    await deslizar(200, 300, 230, 300);
    await deslizar(200, 300, 280, 380);
    await deslizar(200, 300, 320, 300, 'mouse');
    expect(window.location.hash).toContain('mes=2030-04');
  });

  it('no computador o título continua texto, com as setas e sem a dica de deslizar', async () => {
    largura(false);
    await abrir();
    expect(document.querySelector('button[aria-label="Próximo mês"]')).not.toBeNull();
    expect(document.body.textContent).not.toContain('Deslize para os lados');
  });

  it('no computador o título continua texto, sem campos', async () => {
    largura(false);
    await abrir();
    expect(document.querySelector('h1 select')).toBeNull();
    expect(document.querySelector('h1')!.textContent).toBe('Março 2031');
  });
});
