import type { DataISO, Registro, TipoRegistro } from '../../dominio/tipos';
import { plural } from '../../dominio/plural';
import RegistroItem from './RegistroItem';

/**
 * Cartão ao lado da grade, na tela de computador: os registros do mês mostrado, em ordem de data (pedido do dono,
 * 29/12/2026). Segue os mesmos filtros e a mesma ordem da grade; clicar num registro abre o dia dele.
 */
export default function ListaDoMes({ nomeDoMes, registros, porTipo, diaAberto, carregando, aoEscolher }: {
  nomeDoMes: string; registros: Registro[]; porTipo: ReadonlyMap<string, TipoRegistro>; diaAberto: DataISO | null;
  carregando: boolean; aoEscolher(r: Registro): void;
}) {
  return (
    <aside className="lista-do-mes" aria-label={`Registros de ${nomeDoMes}`}>
      <div className="topo">
        <h2>Registros de {nomeDoMes.toLowerCase()}</h2>
        {registros.length > 0 && <span className="sutil">{plural(registros.length, 'registro')}</span>}
      </div>
      {registros.length === 0
        ? <p className="sutil nada">{carregando ? 'Carregando…' : 'Nada marcado neste mês.'}</p>
        : (
          <div className="linhas">
            {registros.map((r) => (
              <div key={r.id} className={r.data === diaAberto ? 'do-dia-aberto' : undefined}>
                <RegistroItem registro={r} tipo={porTipo.get(r.tipo_id)} aoClicar={() => aoEscolher(r)} />
              </div>
            ))}
          </div>
        )}
    </aside>
  );
}
