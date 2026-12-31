/**
 * Calendário na tela de computador: um cartão à direita da grade lista os registros do mês mostrado (pedido do dono,
 * 29/12/2026). Em tela estreita o cartão não existe. Dados fictícios.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NIVEL_EDICAO, NIVEL_PARCIAL, TIPO_ESCALA, TIPO_INSTRUTIVA, TIPO_LUA, banco, entrarComo, reiniciarBanco } from './apoio/supabaseFalso';
import { reiniciarFiltro } from './apoio/bancoComFiltro';
import { botao, clicar, definirOnline, desmontarTudo, esperar, montar, prepararNavegador } from './apoio/tela';
import { hojeBrasil } from '../../src/dominio/datas';
import { TELA_DEITADA, TELA_DE_CELULAR, TELA_LARGA } from '../../src/app/useTelaLarga';

vi.mock('../../src/dados/supabase', async () => ({ supabase: (await import('./apoio/bancoComFiltro')).supabaseComFiltro }));

const { default: App } = await import('../../src/app/App');
const { definirVersaoMinimaParaTeste } = await import('../../src/app/useVersaoMinima');
const { esquecerTipos } = await import('../../src/app/cacheTipos');

const linha = (n: number, tipo_id: string, data: string, titulo: string, extra: Record<string, unknown> = {}) => ({
  id: `00000000-0000-4000-8000-0000000000a${n}`, tipo_id, data, hora: null, titulo, descricao: null, status: 'confirmado',
  origem: 'manual', chave_geracao: null, atualizado_em: '2029-01-01T10:00:00.000000+00:00', ...extra,
});

/** Liga ou desliga a largura de computador (o jsdom não tem largura de janela). */
function telaLarga(larga: boolean): void {
  vi.stubGlobal('matchMedia', (consulta: string) => ({
    matches: larga && consulta === TELA_LARGA, media: consulta, onchange: null,
    addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false,
  }));
}

/** Um celular: em pé (só a largura de celular) ou deitado (a consulta de paisagem baixa). */
function celular(posicao: 'em-pe' | 'deitado'): void {
  vi.stubGlobal('matchMedia', (consulta: string) => ({
    matches: consulta === (posicao === 'deitado' ? TELA_DEITADA : TELA_DE_CELULAR), media: consulta, onchange: null,
    addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false,
  }));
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
  banco.tabelas.registros = [
    linha(1, TIPO_INSTRUTIVA, '2031-03-20', 'Sessão Instrutiva'),
    linha(2, TIPO_ESCALA, '2031-03-01', 'Sessão de Escala'),
    linha(3, TIPO_ESCALA, '2031-03-15', 'Sessão de Escala', { status: 'pendente' }),
    // dia vizinho que aparece na grade de março, mas é de abril: fica fora da lista do mês
    linha(4, TIPO_ESCALA, '2031-04-05', 'Escala de abril'),
    linha(5, TIPO_LUA, '2031-03-08', 'Lua Nova', { origem: 'calculado' }),
  ];
  entrarComo(NIVEL_EDICAO);
});
afterEach(async () => { await desmontarTudo(); vi.restoreAllMocks(); });

const cartao = () => document.querySelector('.lista-do-mes');
const linhas = () => [...document.querySelectorAll<HTMLElement>('.lista-do-mes .registro')];
async function abrir(): Promise<void> {
  window.location.hash = '#/?mes=2031-03';
  await montar(<App />);
  await esperar(() => document.querySelectorAll('.grade .chip').length >= 4, 'os chips do mês');
}

describe('lista do mês ao lado do calendário', () => {
  it('tela de computador: lista os registros do mês em ordem de data, sem os dias do mês vizinho', async () => {
    telaLarga(true);
    await abrir();
    expect(cartao()!.querySelector('h2')!.textContent).toBe('Registros de março');
    expect(linhas().map((l) => `${l.querySelector('.data strong')!.textContent} ${l.querySelector('.titulo')!.textContent}`))
      .toEqual(['1 Sessão de Escala', '8 Lua Nova', '15 Sessão de Escala', '20 Sessão Instrutiva']);
    expect(cartao()!.textContent).toContain('4 registros');
    // o que ainda não foi confirmado vem marcado na data (tracejado), sem etiqueta; o leitor de tela ouve "a confirmar"
    expect(linhas()[2].className).toContain('pendente');
    expect(linhas()[2].querySelector('.etiqueta')).toBeNull();
    expect(linhas()[2].querySelector('.so-leitor')!.textContent).toBe('a confirmar');
    expect(linhas()[2].title).toBe('A confirmar');
    expect(linhas()[0].className).not.toContain('pendente');
  });

  it('sessão leva a estrela (classe sessao) na lista e na grade; informação e o resto ficam com a bolinha', async () => {
    telaLarga(true);
    await abrir();
    // 1 Escala, 8 Lua Nova, 15 Escala (a confirmar), 20 Instrutiva
    expect(linhas().map((l) => l.classList.contains('sessao'))).toEqual([true, false, true, true]);
    const pontos = (dia: string) => [...document.querySelectorAll(`.grade [data-dia="${dia}"] .ponto`)].map((p) => p.className);
    expect(pontos('2031-03-01')).toEqual(['ponto sessao']);
    expect(pontos('2031-03-15')).toEqual(['ponto pendente sessao']);
    expect(pontos('2031-03-08')).toEqual(['ponto']);
  });

  it('filtro em cima do cartão: Evento, Informação ou Tudo', async () => {
    telaLarga(true);
    await abrir();
    const filtro = (nome: string) => botao(nome)!;
    expect(filtro('Tudo').getAttribute('aria-pressed')).toBe('true');
    await clicar(filtro('Evento'));
    expect(linhas().map((l) => l.querySelector('.titulo')!.textContent)).toEqual(['Sessão de Escala', 'Sessão de Escala', 'Sessão Instrutiva']);
    expect(cartao()!.textContent).toContain('3 registros');
    await clicar(filtro('Informação'));
    expect(linhas().map((l) => l.querySelector('.titulo')!.textContent)).toEqual(['Lua Nova']);
    // a grade não muda com este filtro
    expect(document.querySelectorAll('.grade .chip').length).toBeGreaterThanOrEqual(4);
  });

  it('quem edita: clicar num registro abre o formulário dele', async () => {
    telaLarga(true);
    await abrir();
    await clicar(linhas()[3]);
    await esperar(() => window.location.hash.includes('/registrar/00000000-0000-4000-8000-0000000000a1'), 'o formulário do registro');
  });

  it('o que é calculado (lua) não tem formulário: clicar abre o dia e destaca a linha', async () => {
    telaLarga(true);
    await abrir();
    await clicar(linhas()[1]);
    await esperar(() => document.querySelector('.dia-aberto') !== null, 'o dia aberto');
    expect(document.querySelector('[data-dia="2031-03-08"]')!.className).toContain('aberto');
    expect(document.querySelector('.lista-do-mes .do-dia-aberto .titulo')!.textContent).toBe('Lua Nova');
  });

  it('mês sem registros: o cartão diz que não há nada marcado', async () => {
    telaLarga(true);
    banco.tabelas.registros = [];
    window.location.hash = '#/?mes=2031-03';
    await montar(<App />);
    await esperar(() => cartao()?.textContent?.includes('Nada marcado neste mês.') === true, 'o aviso de mês vazio');
    expect(linhas()).toHaveLength(0);
  });

  it('quem só visualiza também vê o cartão, e clicar só abre o dia', async () => {
    telaLarga(true);
    entrarComo(NIVEL_PARCIAL);
    // o perfil tem horizonte: os registros ficam em hoje, que está sempre liberado
    banco.tabelas.registros = banco.tabelas.registros.slice(0, 2).map((r) => ({ ...r, data: hojeBrasil() }));
    window.location.hash = '#/';
    await montar(<App />);
    await esperar(() => linhas().length === 2, 'as linhas do cartão');
    // sem permissão de edição a linha continua abrindo o dia (não leva ao formulário)
    await clicar(linhas()[0]);
    await esperar(() => document.querySelector('.dia-aberto') !== null, 'o dia aberto');
    expect(window.location.hash).not.toContain('registrar');
  });

  it('tela estreita (celular): o cartão não aparece', async () => {
    telaLarga(false);
    await abrir();
    expect(cartao()).toBeNull();
  });
});

/** Pedido do dono, 30/12/2026: no celular a lista do mês vem embaixo da grade; deitado, ao lado, em gavetas com o menu. */
describe('lista do mês no celular', () => {
  const abrirNoCelular = async () => {
    window.location.hash = '#/?mes=2031-03';
    await montar(<App />);
    await esperar(() => linhas().length === 4, 'a lista do mês');
  };

  it('em pé: a lista vem depois da grade, com o filtro, e saem a dica de deslizar e a legenda', async () => {
    celular('em-pe');
    await abrirNoCelular();
    const grade = document.querySelector('.grade')!;
    expect(grade.compareDocumentPosition(cartao()!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(document.querySelector('.cal-embaixo')).not.toBeNull();
    expect(document.querySelector('.gavetas')).toBeNull();
    expect(document.body.textContent).not.toContain('Deslize para os lados');
    expect(document.querySelector('.nota-grade')).toBeNull();
    await clicar(botao('Informação'));
    expect(linhas().map((l) => l.querySelector('.titulo')!.textContent)).toEqual(['Lua Nova']);
    // a barra de navegação do app continua
    expect(document.querySelector('nav.navegacao')).not.toBeNull();
  });

  it('em pé: abrir um dia mostra o dia entre a grade e a lista do mês', async () => {
    celular('em-pe');
    await abrirNoCelular();
    await clicar(document.querySelector<HTMLElement>('.grade [data-dia="2031-03-20"]')!);
    await esperar(() => document.querySelector('.dia-aberto') !== null, 'o dia aberto');
    const dia = document.querySelector('.dia-aberto')!;
    expect(dia.compareDocumentPosition(cartao()!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(linhas().length).toBe(4);
  });

  it('deitado: duas gavetas; a dos registros abre primeiro, a do menu troca com ela e as duas continuam à vista', async () => {
    celular('deitado');
    await abrirNoCelular();
    const gavetas = document.querySelector('.gavetas')!;
    const topos = () => [...gavetas.querySelectorAll<HTMLButtonElement>('.gaveta-topo')];
    expect(topos().map((b) => `${b.textContent!.trim()}|${b.getAttribute('aria-expanded')}`))
      .toEqual(['Menu|false', 'Registros de março 4|true']);
    expect(gavetas.querySelector('.lista-do-mes')).not.toBeNull();
    expect(gavetas.querySelector('.gaveta-menu')).toBeNull();
    // deitado também é celular: título com escolha de mês e ano, sem setas
    expect(document.querySelector('h1 select[aria-label="Mês"]')).not.toBeNull();
    expect(document.querySelector('button[aria-label="Próximo mês"]')).toBeNull();

    await clicar(topos()[0]);
    expect(topos().map((b) => b.getAttribute('aria-expanded'))).toEqual(['true', 'false']);
    expect(gavetas.querySelector('.lista-do-mes')).toBeNull();
    expect([...gavetas.querySelectorAll('.gaveta-menu a')].map((a) => a.lastElementChild!.textContent))
      .toEqual(['Calendário', 'Lista', 'Registrar', 'Premissas', 'Mais']);
    expect(gavetas.querySelector('.gaveta-menu a.active')!.textContent).toBe('Calendário');

    // tocar num dia com o menu aberto traz de volta a gaveta dos registros, com o dia em cima da lista
    await clicar(document.querySelector<HTMLElement>('.grade [data-dia="2031-03-20"]')!);
    await esperar(() => gavetas.querySelector('.dia-aberto') !== null, 'o dia aberto na gaveta');
    expect(topos().map((b) => b.getAttribute('aria-expanded'))).toEqual(['false', 'true']);
    expect(gavetas.querySelector('.dia-aberto h2')!.textContent).toContain('20/03');
    expect(linhas().length).toBe(4);

    // pelo menu da gaveta vai-se às outras telas, onde volta a barra do app
    await clicar(topos()[0]);
    await clicar([...gavetas.querySelectorAll<HTMLElement>('.gaveta-menu a')].find((a) => a.textContent === 'Lista')!);
    await esperar(() => window.location.hash.startsWith('#/lista'), 'a tela Lista');
    expect(document.querySelector('.gavetas')).toBeNull();
    expect(document.querySelector('nav.navegacao')).not.toBeNull();
  });
});
