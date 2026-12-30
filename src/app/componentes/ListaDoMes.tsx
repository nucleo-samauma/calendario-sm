import { useMemo, useState } from 'react';
import type { DataISO, Registro, TipoRegistro } from '../../dominio/tipos';
import { plural } from '../../dominio/plural';
import RegistroItem from './RegistroItem';

type Mostrar = 'evento' | 'informacao' | 'tudo';
const OPCOES: { valor: Mostrar; rotulo: string }[] = [
  { valor: 'evento', rotulo: 'Evento' }, { valor: 'informacao', rotulo: 'Informação' }, { valor: 'tudo', rotulo: 'Tudo' },
];

/**
 * Cartão ao lado da grade, na tela de computador: os registros do mês mostrado, em ordem de data (pedido do dono,
 * 29/12/2026). Segue os filtros e a ordem da grade e tem o seu próprio: só eventos (sessões entram aqui), só
 * informações (lua, feriado, aniversário) ou tudo. O cartão nunca fica mais alto que a grade: rola por dentro.
 */
export default function ListaDoMes({ nomeDoMes, registros, porTipo, diaAberto, carregando, aoEscolher }: {
  nomeDoMes: string; registros: Registro[]; porTipo: ReadonlyMap<string, TipoRegistro>; diaAberto: DataISO | null;
  carregando: boolean; aoEscolher(r: Registro): void;
}) {
  const [mostrar, setMostrar] = useState<Mostrar>('tudo');
  const visiveis = useMemo(() => (mostrar === 'tudo' ? registros
    : registros.filter((r) => (porTipo.get(r.tipo_id)?.categoria === 'informacao') === (mostrar === 'informacao'))),
  [registros, porTipo, mostrar]);
  const vazio = carregando && registros.length === 0 ? 'Carregando…'
    : mostrar === 'evento' ? 'Nenhum evento neste mês.'
      : mostrar === 'informacao' ? 'Nenhuma informação neste mês.' : 'Nada marcado neste mês.';
  return (
    <>
      <div className="lista-do-mes-filtro">
        <div className="alternador" role="group" aria-label="O que a lista do mês mostra">
          {OPCOES.map((o) => (
            <button type="button" key={o.valor} aria-pressed={mostrar === o.valor} onClick={() => setMostrar(o.valor)}>{o.rotulo}</button>
          ))}
        </div>
      </div>
      <aside className="lista-do-mes" aria-label={`Registros de ${nomeDoMes}`}>
        <div className="caixa">
          <div className="topo">
            <h2>Registros de {nomeDoMes.toLowerCase()}</h2>
            {visiveis.length > 0 && <span className="sutil">{plural(visiveis.length, 'registro')}</span>}
          </div>
          {visiveis.length === 0
            ? <p className="sutil nada">{vazio}</p>
            : (
              <div className="linhas">
                {visiveis.map((r) => (
                  <div key={r.id} className={r.data === diaAberto ? 'do-dia-aberto' : undefined}>
                    <RegistroItem registro={r} tipo={porTipo.get(r.tipo_id)} semEtiqueta aoClicar={() => aoEscolher(r)} />
                  </div>
                ))}
              </div>
            )}
        </div>
      </aside>
    </>
  );
}
