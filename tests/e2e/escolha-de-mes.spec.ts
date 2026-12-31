import { expect, test } from '@playwright/test';
import { limpar } from '../integracao/ambiente';
import { cadastrarPelaTela } from './apoio/cadastro';
import { deISO, hojeBrasil } from '../../src/dominio/datas';

// Calendário no celular: o título é a escolha de mês e de ano (pedido do dono, 30/12/2026).
test.afterAll(async () => { await limpar(); });
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

test('celular: escolher o mês e o ano, e deslizar a grade', async ({ page }) => {
  test.setTimeout(90_000);
  // anos relativos a hoje: a escolha de ano só oferece do ano anterior a 3 à frente
  const A1 = deISO(hojeBrasil()).ano + 1; const A2 = A1 + 1; const A3 = A2 + 1;
  await cadastrarPelaTela(page, 1, 'escolha-mes');
  await page.goto(`#/?mes=${A1}-01`, { waitUntil: 'domcontentloaded' });
  const mes = page.getByLabel('Mês', { exact: true });
  const ano = page.getByLabel('Ano', { exact: true });
  await expect(mes).toHaveValue('1', { timeout: 30_000 });
  await expect(ano).toHaveValue(String(A1));
  await mes.selectOption({ label: 'Agosto' });
  await expect(page.locator(`.grade [data-dia="${A1}-08-15"]`)).toBeVisible();
  await ano.selectOption(String(A2));
  await expect(page.locator(`.grade [data-dia="${A2}-08-15"]`)).toBeVisible();
  await expect(mes).toHaveValue('8');
  // sem setas no celular: desliza-se a grade (toque de verdade, pelo protocolo do navegador)
  await expect(page.getByRole('button', { name: 'Próximo mês' })).toHaveCount(0);
  const caixa = (await page.locator('.grade').boundingBox())!;
  const cx = caixa.x + caixa.width / 2; const cy = caixa.y + caixa.height / 2;
  const cdp = await page.context().newCDPSession(page);
  const deslizar = async (dx: number, dy: number) => {
    const ponto = (x: number, y: number) => [{ x, y, id: 1 }];
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: ponto(cx - dx / 2, cy - dy / 2) });
    for (let i = 1; i <= 6; i++) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: ponto(cx - dx / 2 + (dx * i) / 6, cy - dy / 2 + (dy * i) / 6) });
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  await deslizar(-160, 0); // para a esquerda: avança um mês
  await expect(mes).toHaveValue('9');
  await deslizar(160, 0); // para a direita: volta
  await expect(mes).toHaveValue('8');
  await deslizar(0, 160); // para baixo: ano seguinte
  await expect(ano).toHaveValue(String(A3));
  await deslizar(0, -160); // para cima: ano anterior
  await expect(ano).toHaveValue(String(A2));
  // deslizar não abre o dia; tocar abre
  await expect(page.locator('.dia-aberto')).toHaveCount(0);
  // a pausa de quem tira o dedo e toca de novo: colado no fim do deslize (dezenas de milissegundos, só uma máquina
  // consegue) o navegador do GitHub (Linux) não entrega o toque como clique
  await page.waitForTimeout(600);
  await page.locator(`.grade [data-dia="${A2}-08-15"]`).tap();
  await expect(page.locator('.dia-aberto')).toBeVisible();
  await page.goto(`#/?mes=${A1}-01`, { waitUntil: 'domcontentloaded' });
  await expect(mes).toHaveValue('1');
  await page.waitForTimeout(1200);
  if (process.env.PRINT) await page.screenshot({ path: process.env.PRINT });
});
