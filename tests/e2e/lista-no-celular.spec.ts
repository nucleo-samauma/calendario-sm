/**
 * Calendário no celular (pedido do dono, 30/12/2026): em pé, a lista do mês vem embaixo da grade; deitado, ao lado (à esquerda),
 * numa gaveta que troca de lugar com a do menu. Deitado, a grade inteira cabe na altura da tela.
 */
import { expect, test } from '@playwright/test';
import { RODADA, admin, limpar } from '../integracao/ambiente';
import { cadastrarPelaTela } from './apoio/cadastro';

const TITULO = `${RODADA} lista-cel`;
const DIA = '2090-06-14';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
test.afterAll(async () => { await limpar(); });

test('celular em pé e deitado: lista do mês embaixo e nas gavetas', async ({ page }) => {
  test.setTimeout(120_000);
  const { data: tipo } = await admin.from('tipos_registro').select('id').eq('nome', 'Casamento').single();
  const { error } = await admin.from('registros').insert({ tipo_id: tipo!.id, data: DIA, titulo: TITULO, status: 'confirmado' });
  expect(error).toBeNull();
  await cadastrarPelaTela(page, 1, 'lista-cel');
  await page.goto('#/?mes=2090-06', { waitUntil: 'domcontentloaded' });

  // em pé: a lista vem depois da grade; sem a dica de deslizar e sem a legenda; a barra do pé continua
  const lista = page.locator('.lista-do-mes');
  await expect(lista.getByText(TITULO)).toBeVisible({ timeout: 30_000 });
  const grade = (await page.locator('.grade').boundingBox())!;
  expect((await lista.boundingBox())!.y).toBeGreaterThan(grade.y + grade.height);
  await expect(page.getByText('Deslize para os lados')).toHaveCount(0);
  await expect(page.locator('.nota-grade')).toHaveCount(0);
  await expect(page.locator('nav.navegacao')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

  // deitado: a grade inteira cabe na tela, a barra do pé some e as gavetas ficam à esquerda
  await page.setViewportSize({ width: 844, height: 390 });
  const gavetas = page.locator('.gavetas');
  await expect(gavetas).toBeVisible();
  await expect(page.locator('nav.navegacao')).toBeHidden();
  const deitada = (await page.locator('.grade').boundingBox())!;
  expect(deitada.y + deitada.height).toBeLessThanOrEqual(390);
  const painel = (await gavetas.boundingBox())!;
  expect(painel.x).toBe(0);
  expect(deitada.x).toBeGreaterThanOrEqual(painel.x + painel.width);
  expect(deitada.x + deitada.width).toBeLessThanOrEqual(844);
  // títulos das gavetas altos e fora das bordas da tela, para o dedo acertar
  for (const titulo of await gavetas.locator('.gaveta-topo').all()) {
    const c = (await titulo.boundingBox())!;
    expect(c.height).toBeGreaterThanOrEqual(56);
    expect(c.y).toBeGreaterThanOrEqual(6);
    expect(c.y + c.height).toBeLessThanOrEqual(390 - 16);
  }
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(390);
  await expect(gavetas.getByText(TITULO)).toBeVisible();

  // a gaveta do menu abre e recolhe a dos registros, que continua à vista para voltar
  const menu = gavetas.getByRole('button', { name: 'Menu' });
  const registros = gavetas.getByRole('button', { name: /^Registros de junho/ });
  await menu.click();
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  await expect(gavetas.getByText(TITULO)).toHaveCount(0);
  await expect(gavetas.getByRole('link', { name: 'Lista' })).toBeVisible();
  await expect(registros).toBeVisible();
  await registros.click();
  await expect(gavetas.getByText(TITULO)).toBeVisible();

  // tocar num dia mostra o dia dentro da gaveta, em cima da lista
  await page.locator(`.grade [data-dia="${DIA}"]`).click();
  await expect(gavetas.locator('.dia-aberto').getByText(TITULO)).toBeVisible();

  // pelo menu da gaveta chega-se às outras telas; de volta em pé, a barra do pé está lá
  await menu.click();
  await gavetas.getByRole('link', { name: 'Lista' }).click();
  await expect(page).toHaveURL(/#\/lista/);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator('nav.navegacao')).toBeVisible();
});
