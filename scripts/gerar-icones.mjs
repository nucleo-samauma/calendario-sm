// Gera os PNG e o favicon.ico a partir dos SVG do ícone (npm run icones). Usa o Chromium dos testes de tela para
// desenhar, porque o ícone tem texto: assim as letras saem iguais às que se vê no navegador.
//   public/icone.svg            → iPhone (apple-touch), computador e Android antigo (pwa-*), aba do navegador (favicon)
//   recursos/icone-android.svg  → Android com recorte (maskable): a folha menor, dentro da área segura
import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const SAIDAS = [
  ['public/icone.svg', 64, 'public/pwa-64x64.png'],
  ['public/icone.svg', 192, 'public/pwa-192x192.png'],
  ['public/icone.svg', 512, 'public/pwa-512x512.png'],
  ['public/icone.svg', 180, 'public/apple-touch-icon-180x180.png'],
  ['recursos/icone-android.svg', 512, 'public/maskable-icon-512x512.png'],
];

const navegador = await chromium.launch();
const pagina = await navegador.newPage({ deviceScaleFactor: 1 });
async function desenhar(svg, lado) {
  await pagina.setViewportSize({ width: lado, height: lado });
  await pagina.setContent(`<style>html,body{margin:0}svg{display:block;width:${lado}px;height:${lado}px}</style>${await readFile(svg, 'utf8')}`);
  return pagina.screenshot({ type: 'png' });
}
for (const [svg, lado, saida] of SAIDAS) {
  await writeFile(saida, await desenhar(svg, lado));
  console.log(saida);
}
// favicon.ico: um arquivo ICO com um PNG de 48 px dentro (formato aceito por todos os navegadores atuais)
const png = await desenhar('public/icone.svg', 48);
const cabecalho = Buffer.alloc(22);
cabecalho.writeUInt16LE(0, 0); cabecalho.writeUInt16LE(1, 2); cabecalho.writeUInt16LE(1, 4);
cabecalho.writeUInt8(48, 6); cabecalho.writeUInt8(48, 7); cabecalho.writeUInt8(0, 8); cabecalho.writeUInt8(0, 9);
cabecalho.writeUInt16LE(1, 10); cabecalho.writeUInt16LE(32, 12); cabecalho.writeUInt32LE(png.length, 14); cabecalho.writeUInt32LE(22, 18);
await writeFile('public/favicon.ico', Buffer.concat([cabecalho, png]));
console.log('public/favicon.ico');
await navegador.close();
