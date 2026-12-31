-- Máximo de sessões por semana (pedido do dono em 31/12/2026). Pode ser aplicada mais de uma vez.
--
-- Modelo de premissa novo, maximo_por_semana: a semana (de segunda a domingo) com mais dias de sessão do núcleo do que
-- o máximo vira alerta, e o Gerar evita sugerir sessão nela. Parâmetro: {"maximo": N}. A migração só ensina o modelo ao
-- banco; a premissa em si é criada pelo administrador na tela de Premissas, com o máximo e a força que ele escolher.
--
-- Um app publicado antes não conhece o modelo. Por isso esta migração sobe versao_minima para 33: o app antigo pede
-- para atualizar e não gera. Como sempre: publicar o app primeiro e só depois aplicar em produção.

alter table premissas drop constraint if exists premissas_modelo_check;
alter table premissas add constraint premissas_modelo_check check (modelo in ('recorrencia_mensal', 'data_fixa_anual',
  'intervalo', 'dia_semana', 'condicao_livre', 'frequencia_minima', 'janela_primeira', 'ordem_primeiras',
  'proximidade_alvo', 'excecao_limitada', 'uma_sessao_por_dia', 'suspensao_perto', 'evento_regional',
  'maximo_por_semana'));

-- ---------- versão ----------
insert into app_config (chave, valor) values ('versao_minima', '33')
  on conflict (chave) do update set valor = excluded.valor;
insert into app_config (chave, valor) values ('versao_banco', '33')
  on conflict (chave) do update set valor = excluded.valor;
