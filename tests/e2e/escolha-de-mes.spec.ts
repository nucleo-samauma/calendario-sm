import { expect, test } from '@playwright/test';
import { limpar } from '../integracao/ambiente';
import { cadastrarPelaTela } from './apoio/cadastro';

// Calendário no celular: o título é a escolha de mês e de ano (pedido do dono, 30/12/2026).
test.afterAll(async () => { await limpar(); });
test.use({ viewport: { width: 390, height: 844 } });

test('celular: escolher o mês e o ano leva a grade direto para lá', async ({ page }) => {
  test.setTimeout(90_000);
  await cadastrarPelaTela(page, 1, 'escolha-mes');
  await page.goto('#/?mes=2027-01', { waitUntil: 'domcontentloaded' });
  const mes = page.getByLabel('Mês', { exact: true });
  const ano = page.getByLabel('Ano', { exact: true });
  await expect(mes).toHaveValue('1', { timeout: 30_000 });
  await expect(ano).toHaveValue('2027');
  await mes.selectOption({ label: 'Agosto' });
  await expect(page.locator('.grade [data-dia="2027-08-15"]')).toBeVisible();
  await ano.selectOption('2028');
  await expect(page.locator('.grade [data-dia="2028-08-15"]')).toBeVisible();
  await expect(mes).toHaveValue('8');
  // as setas continuam valendo e os campos acompanham
  await page.getByRole('button', { name: 'Próximo mês' }).click();
  await expect(mes).toHaveValue('9');
  await page.goto('#/?mes=2027-01', { waitUntil: 'domcontentloaded' });
  await expect(mes).toHaveValue('1');
  await page.waitForTimeout(1200);
  if (process.env.PRINT) await page.screenshot({ path: process.env.PRINT });
});
