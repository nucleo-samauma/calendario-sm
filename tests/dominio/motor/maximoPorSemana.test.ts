import { describe, expect, test } from 'vitest';
import { MODELO_INFO, rascunhoNovo, validarRascunho } from '../../../src/dominio/motor/formulario';
import { gerar } from '../../../src/dominio/motor/gerar';
import { segundaDaSemana } from '../../../src/dominio/motor/modelos/frequencia';
import { alertasDaMudanca, validar } from '../../../src/dominio/motor/validar';
import { T, ctx, premissa, reg, tipos } from './fixtures';

const max2 = premissa('maximo_por_semana', null, { maximo: 2 });

describe('máximo de sessões por semana', () => {
  test('a semana vai de segunda a domingo', () => {
    expect(segundaDaSemana('2027-01-04')).toBe('2027-01-04'); // segunda
    expect(segundaDaSemana('2027-01-10')).toBe('2027-01-04'); // domingo
    expect(segundaDaSemana('2027-01-11')).toBe('2027-01-11');
  });

  test('a terceira sessão da semana vira um alerta só, com as três', () => {
    const rs = [reg(T.quad, '2027-01-05'), reg(T.instrutiva, '2027-01-07'), reg(T.escala, '2027-01-09')];
    const as = validar(ctx(rs, [max2]));
    expect(as).toHaveLength(1);
    expect(as[0].mensagem).toBe('Semana de 04/01 a 10/01: 3 sessões (máximo 2)');
    expect(as[0].registrosIds).toEqual(rs.map((r) => r.id));
    expect(as[0].forca).toBe('obrigatoria');
  });

  test('duas na semana, ou três em semanas diferentes (domingo e segunda), não alertam', () => {
    expect(validar(ctx([reg(T.quad, '2027-01-05'), reg(T.escala, '2027-01-09')], [max2]))).toEqual([]);
    expect(validar(ctx([reg(T.quad, '2027-01-08'), reg(T.escala, '2027-01-10'), reg(T.direcao, '2027-01-11')], [max2]))).toEqual([]);
  });

  test('duas sessões no mesmo dia contam como uma (Escala e Transmissão a confirmar)', () => {
    const rs = [reg(T.quad, '2027-01-05'), reg(T.escala, '2027-01-09'), reg(T.transmissao, '2027-01-09', { status: 'pendente' })];
    expect(validar(ctx(rs, [max2]))).toEqual([]);
  });

  test('não contam: o que não é sessão, o descartado e a informação', () => {
    const base = [reg(T.quad, '2027-01-05'), reg(T.escala, '2027-01-09')];
    expect(validar(ctx([...base, reg(T.casamento, '2027-01-07')], [max2]))).toEqual([]);
    expect(validar(ctx([...base, reg(T.direcao, '2027-01-07', { status: 'descartado' })], [max2]))).toEqual([]);
    expect(validar(ctx([...base, reg(T.lua, '2027-01-07')], [max2]))).toEqual([]);
  });

  test('como preferência, o alerta sai como preferência; desligada, não sai', () => {
    const rs = [reg(T.quad, '2027-01-05'), reg(T.instrutiva, '2027-01-07'), reg(T.escala, '2027-01-09')];
    expect(validar(ctx(rs, [{ ...max2, forca: 'preferencia' }]))[0].forca).toBe('preferencia');
    expect(validar(ctx(rs, [{ ...max2, ativa: false }]))).toEqual([]);
  });

  test('semana que atravessa a virada do ano: sai nos dois anos com a mesma chave, e uma vez só ao salvar', () => {
    const rs = [reg(T.quad, '2026-12-29'), reg(T.instrutiva, '2026-12-30'), reg(T.escala, '2027-01-02')];
    const de26 = validar(ctx(rs, [max2], 2026)); const de27 = validar(ctx(rs, [max2], 2027));
    expect(de26).toHaveLength(1);
    expect(de27.map((a) => a.chave)).toEqual(de26.map((a) => a.chave));
    const c = alertasDaMudanca({ premissas: [max2], tipos, registros: rs.slice(0, 2) },
      { id: null, tipo_id: T.escala, data: '2027-01-02', hora: null, status: 'confirmado' }, [2027, 2026]);
    expect(c.novos).toHaveLength(1);
  });

  test('ao registrar a terceira, o alerta aparece como novo; ao tirar uma, como resolvido', () => {
    const a = reg(T.quad, '2027-01-05'); const b = reg(T.instrutiva, '2027-01-07'); const c3 = reg(T.escala, '2027-01-09');
    const base = { premissas: [max2], tipos };
    const novo = alertasDaMudanca({ ...base, registros: [a, b] },
      { id: null, tipo_id: T.escala, data: '2027-01-09', hora: null, status: 'confirmado' }, [2027]);
    expect(novo.novos.map((x) => x.mensagem)).toEqual(['Semana de 04/01 a 10/01: 3 sessões (máximo 2)']);
    const some = alertasDaMudanca({ ...base, registros: [a, b, c3] },
      { id: b.id, tipo_id: T.instrutiva, data: '2027-01-14', hora: null, status: 'confirmado' }, [2027]);
    expect(some.resolvidos).toHaveLength(1);
    expect(some.novos).toEqual([]);
  });

  test('parâmetro quebrado vira o aviso de premissa com defeito, sem derrubar nada', () => {
    const as = validar(ctx([reg(T.quad, '2027-01-05')], [premissa('maximo_por_semana', null, {})]));
    expect(as).toHaveLength(1);
    expect(as[0].chave).toMatch(/:defeito$/);
  });

  test('o Gerar evita a semana que já está cheia', () => {
    // Instrutiva em 07/03/2027: a próxima cabe de 06/05 a 26/05 (domingos 09, 16 e 23/05)
    const regras = [
      max2,
      premissa('intervalo', T.instrutiva, { minimo: 60, maximo: 80 }, 'obrigatoria', 'int'),
      premissa('dia_semana', T.instrutiva, { dias: [0] }, 'obrigatoria', 'dom'),
    ];
    // a semana de 03 a 09/05 já tem duas sessões
    const rs = [reg(T.instrutiva, '2027-03-07'), reg(T.quad, '2027-05-04'), reg(T.direcao, '2027-05-07')];
    const primeira = (r: ReturnType<typeof gerar>) => r.sugestoes.filter((s) => s.tipoId === T.instrutiva)[0]?.data;
    expect(primeira(gerar(ctx(rs, regras.slice(1))))).toBe('2027-05-09');
    const com = gerar(ctx(rs, regras));
    expect(primeira(com)).toBe('2027-05-16');
    expect(com.alertas.filter((a) => a.premissaId === max2.id)).toEqual([]);
  });

  test('formulário: sem tipo-alvo, um campo, de 1 a 7', () => {
    expect(MODELO_INFO.maximo_por_semana.alvo).toBe('nenhum');
    const r = { ...rascunhoNovo('maximo_por_semana'), descricao: 'No máximo 2 sessões por semana' };
    expect(r.parametros).toEqual({ maximo: 2 });
    expect(validarRascunho(r, [])).toEqual([]);
    expect(validarRascunho({ ...r, parametros: { maximo: 0 } }, [])).not.toEqual([]);
    expect(validarRascunho({ ...r, parametros: { maximo: 8 } }, [])).not.toEqual([]);
  });
});
