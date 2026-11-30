// Portadas de las notas de Novedades (ilustraciones originales, paleta de marca).
//
// Cada portada se dibuja como SVG (queda en esta carpeta, es la fuente editable) y se
// rasteriza a JPG 1600x900 en public/news-media/ con sharp (el mismo que usa Astro).
// Se rasteriza porque la imagen de la nota también viaja como og:image al compartirla
// (LinkedIn, WhatsApp) y esas plataformas no muestran SVG.
//
// Sin texto dentro de las imágenes: la misma portada sirve a la nota en español y a
// su pareja en inglés, y un lector de pantalla las describe con `imageAlt`.
//
// Uso (desde la raíz del proyecto):  node assets-originales/novedades/generar.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const AQUI = dirname(fileURLToPath(import.meta.url));
const SALIDA = join(AQUI, '..', '..', 'public', 'news-media');
mkdirSync(SALIDA, { recursive: true });

const W = 1600;
const H = 900;

// Paleta (tailwind.config.mjs).
const C = {
  ink: '#1F1726',
  plumDeep: '#42134E',
  plum: '#6B1F7E',
  plumMid: '#8B3E9C',
  plumLight: '#B78FC1',
  brass: '#C79A4B',
  brassLight: '#E6C988',
  paper: '#F4F1F6',
  paperDim: '#EAE4ED',
  paperLine: '#D9D0DE',
  white: '#FBF9FC',
};

// Azar repetible: la misma portada sale igual cada vez.
function azar(semilla) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Fondo ciruela con brillo suave y trama de puntos.
function fondo(c1, c2, brilloX = 0.72, brilloY = 0.3) {
  return `
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/>
    </linearGradient>
    <radialGradient id="glow" cx="${brilloX}" cy="${brilloY}" r="0.65">
      <stop offset="0" stop-color="${C.plumLight}" stop-opacity="0.42"/>
      <stop offset="1" stop-color="${C.plumLight}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="latonG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${C.brassLight}"/><stop offset="1" stop-color="${C.brass}"/>
    </linearGradient>
    <pattern id="puntos" width="44" height="44" patternUnits="userSpaceOnUse">
      <circle cx="3" cy="3" r="2.2" fill="#FFFFFF" fill-opacity="0.07"/>
    </pattern>
    <filter id="sombra" x="-25%" y="-20%" width="150%" height="150%">
      <feGaussianBlur in="SourceAlpha" stdDeviation="20"/>
      <feOffset dy="24" result="b"/>
      <feFlood flood-color="#10041A" flood-opacity="0.5"/>
      <feComposite in2="b" operator="in"/>
      <feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <filter id="sombraSuave" x="-30%" y="-30%" width="160%" height="170%">
      <feGaussianBlur in="SourceAlpha" stdDeviation="10"/>
      <feOffset dy="10" result="b"/>
      <feFlood flood-color="#10041A" flood-opacity="0.4"/>
      <feComposite in2="b" operator="in"/>
      <feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <rect width="${W}" height="${H}" fill="url(#glow)"/>
  <rect width="${W}" height="${H}" fill="url(#puntos)"/>`;
}

const envolver = (cuerpo) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${cuerpo}\n</svg>`;

// Hoja blanca con sombra. (x, y) es la esquina, `rot` en grados alrededor de ella.
const hoja = (x, y, w, h, rot, contenido, r = 28) => `
  <g transform="translate(${x} ${y}) rotate(${rot})">
    <rect width="${w}" height="${h}" rx="${r}" fill="${C.white}" filter="url(#sombra)"/>
    ${contenido}
  </g>`;

// Barra con esquinas redondeadas.
const barra = (x, y, w, h, fill, op = 1) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${fill}" fill-opacity="${op}"/>`;

// Cabecera de una hoja: banda de color con las esquinas de arriba redondeadas.
const cabecera = (w, alto, fill, r = 28) =>
  `<path d="M0 ${alto} V${r} Q0 0 ${r} 0 H${w - r} Q${w} 0 ${w} ${r} V${alto} Z" fill="${fill}"/>`;

// Pin de ubicación; (x, y) es la punta.
const pin = (x, y, fill = 'url(#latonG)') => `
  <g transform="translate(${x} ${y})" filter="url(#sombraSuave)">
    <path d="M0 0 C-14 -34 -54 -62 -54 -100 A54 54 0 1 1 54 -100 C54 -62 14 -34 0 0 Z" fill="${fill}"/>
    <circle cx="0" cy="-100" r="20" fill="${C.white}"/>
  </g>`;

const visto = (cx, cy, s, color, ancho = 10) =>
  `<path d="M${cx - 15 * s} ${cy + 1 * s} L${cx - 4 * s} ${cy + 13 * s} L${cx + 17 * s} ${cy - 13 * s}" fill="none" stroke="${color}" stroke-width="${ancho}" stroke-linecap="round" stroke-linejoin="round"/>`;

// ───────────────────────── 1. Guías de despacho ─────────────────────────
function guias() {
  const r = azar(144);
  // Código QR de mentira: 3 esquinas + celdas al azar.
  const q = 12;
  let qr = '';
  const N = 11;
  const esquina = (cx, cy) =>
    `<rect x="${cx}" y="${cy}" width="${q * 3}" height="${q * 3}" fill="${C.ink}"/><rect x="${cx + q * 0.55}" y="${cy + q * 0.55}" width="${q * 1.9}" height="${q * 1.9}" fill="${C.white}"/><rect x="${cx + q}" y="${cy + q}" width="${q}" height="${q}" fill="${C.ink}"/>`;
  for (let i = 0; i < N; i++)
    for (let j = 0; j < N; j++) {
      const enEsq = (i < 4 && j < 4) || (i > N - 5 && j < 4) || (i < 4 && j > N - 5);
      if (!enEsq && r() > 0.5) qr += `<rect x="${i * q}" y="${j * q}" width="${q - 1.5}" height="${q - 1.5}" fill="${C.ink}"/>`;
    }
  qr += esquina(0, 0) + esquina((N - 3) * q, 0) + esquina(0, (N - 3) * q);

  // Código de barras.
  let barras = '';
  let bx = 0;
  const r2 = azar(5);
  while (bx < 250) {
    const w = 3 + Math.floor(r2() * 9);
    barras += `<rect x="${bx}" y="0" width="${w}" height="104" fill="${C.ink}"/>`;
    bx += w + 3 + Math.floor(r2() * 6);
  }

  let filas = '';
  for (let i = 0; i < 4; i++) {
    const y = 156 + i * 74;
    filas += `
      <rect x="36" y="${y}" width="34" height="34" rx="9" fill="${C.plumLight}" fill-opacity="0.55"/>
      ${barra(90, y + 2, 230 - (i % 2) * 50, 14, C.paperLine)}
      ${barra(90, y + 24, 150, 10, C.paperDim)}
      ${barra(404, y + 8, 100, 18, i === 1 ? C.brass : C.plumLight, i === 1 ? 1 : 0.65)}`;
  }

  const camion = `
    <g filter="url(#sombra)">
      <rect x="836" y="466" width="440" height="236" rx="18" fill="${C.paper}"/>
      <rect x="836" y="644" width="440" height="40" fill="${C.brass}"/>
      <rect x="836" y="684" width="440" height="18" fill="${C.paperLine}"/>
      <path d="M1296 702 V506 Q1296 482 1320 482 H1410 Q1432 482 1446 502 L1512 600 Q1522 614 1522 630 V702 Z" fill="${C.plumLight}"/>
    </g>
    <path d="M1320 512 H1402 L1462 600 H1320 Z" fill="#EADDF0"/>
    <rect x="1496" y="636" width="26" height="20" rx="6" fill="${C.brassLight}"/>
    <rect x="836" y="702" width="686" height="20" rx="6" fill="#2A0C33"/>
    ${barra(878, 506, 220, 18, C.plumLight, 0.8)}
    ${barra(878, 540, 150, 12, C.paperLine)}
    <rect x="1130" y="506" width="96" height="96" rx="16" fill="${C.plum}"/>
    <path d="M1152 530 h38 l16 16 v38 h-54 z" fill="none" stroke="${C.white}" stroke-width="6" stroke-linejoin="round"/>
    ${barra(1162, 564, 30, 6, C.white, 0.9)}
    ${barra(1162, 576, 22, 6, C.white, 0.9)}
    ${[[948, 746], [1120, 746], [1412, 746]]
      .map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="50" fill="${C.ink}"/><circle cx="${cx}" cy="${cy}" r="24" fill="${C.paperLine}"/><circle cx="${cx}" cy="${cy}" r="8" fill="${C.ink}"/>`)
      .join('')}`;

  return envolver(`
  ${fondo('#4F175F', '#230A2C', 0.78, 0.25)}
  <rect x="700" y="806" width="900" height="8" rx="4" fill="#FFFFFF" fill-opacity="0.14"/>
  ${Array.from({ length: 14 }, (_, i) => `<rect x="${730 + i * 62}" y="806" width="30" height="8" rx="4" fill="#FFFFFF" fill-opacity="0.3"/>`).join('')}
  ${hoja(140, 120, 540, 670, -4, `
    ${cabecera(540, 112, C.plum)}
    ${barra(36, 36, 210, 18, C.white, 0.95)}
    ${barra(36, 68, 130, 12, C.white, 0.55)}
    <g transform="translate(420 30) scale(0.62)" fill="${C.white}">
      <rect x="0" y="14" width="86" height="56" rx="8"/><path d="M92 30 h40 l22 28 v12 h-62 z"/>
      <circle cx="26" cy="76" r="14" fill="${C.brassLight}"/><circle cx="112" cy="76" r="14" fill="${C.brassLight}"/>
    </g>
    ${filas}
    <line x1="36" y1="468" x2="504" y2="468" stroke="${C.paperLine}" stroke-width="3" stroke-dasharray="3 12" stroke-linecap="round"/>
    <g transform="translate(36 504)">${barras}</g>
    <g transform="translate(372 500)">${qr}</g>
    <g transform="translate(528 640)" filter="url(#sombraSuave)">
      <circle r="46" fill="url(#latonG)"/>${visto(0, 0, 1.3, C.white, 12)}
    </g>`)}
  ${pin(930, 360)}
  ${pin(1452, 330, C.plumLight)}
  <path d="M990 262 C 1090 110, 1290 100, 1394 232" fill="none" stroke="${C.brassLight}" stroke-width="7" stroke-linecap="round" stroke-dasharray="2 18"/>
  ${camion}`);
}

// ───────────────────────── 2. Calendario de declaraciones juradas ─────────────────────────
function calendario() {
  const dias = [1, 8, 10, 11, 15, 17, 18, 19, 22, 24, 27, 29, 31, 34]; // 14 fechas destacadas
  const celdas = Array.from({ length: 35 }, (_, i) => {
    const col = i % 7;
    const fila = Math.floor(i / 7);
    const x = 40 + col * 94;
    const y = 190 + fila * 94;
    const dest = dias.includes(i);
    const especial = i === 24; // el día que concentra más formularios
    const fill = especial ? 'url(#latonG)' : dest ? C.plum : C.paperDim;
    const n = (i % 31) + 1;
    return `<rect x="${x}" y="${y}" width="84" height="84" rx="18" fill="${fill}"/>
      <text x="${x + 42}" y="${y + 54}" text-anchor="middle" font-family="Tahoma, Verdana, sans-serif" font-size="32" font-weight="bold" fill="${dest ? C.white : '#B9ADC1'}">${n}</text>`;
  }).join('');

  const formulario = (x, y, rot, detalle) =>
    hoja(x, y, 400, 540, rot, `
      ${cabecera(400, 92, C.plumMid)}
      <circle cx="58" cy="46" r="26" fill="${C.white}" fill-opacity="0.95"/>
      ${barra(104, 30, 170, 16, C.white, 0.9)}${barra(104, 56, 110, 10, C.white, 0.55)}
      ${detalle}`, 24);

  const lineas = Array.from({ length: 6 }, (_, i) => `
    <rect x="32" y="${130 + i * 62}" width="26" height="26" rx="8" fill="none" stroke="${C.plumLight}" stroke-width="4"/>
    ${i < 4 ? visto(45, 143 + i * 62, 0.5, C.plum, 5) : ''}
    ${barra(76, 132 + i * 62, 250 - (i % 3) * 40, 12, C.paperLine)}
    ${barra(76, 152 + i * 62, 150, 8, C.paperDim)}`).join('');

  return envolver(`
  ${fondo('#52185F', '#230A2C', 0.3, 0.3)}
  ${formulario(1000, 150, 9, '')}
  ${formulario(930, 130, 2, '')}
  ${formulario(880, 110, -6, lineas + `
    <g transform="translate(340 500)" filter="url(#sombraSuave)"><circle r="44" fill="url(#latonG)"/>${visto(0, 0, 1.2, C.white, 11)}</g>`)}
  ${hoja(110, 100, 700, 690, -3, `
    ${cabecera(700, 130, C.brass)}
    <circle cx="190" cy="34" r="20" fill="${C.ink}"/><circle cx="510" cy="34" r="20" fill="${C.ink}"/>
    <rect x="178" y="6" width="24" height="52" rx="12" fill="${C.ink}" fill-opacity="0.9"/>
    <rect x="498" y="6" width="24" height="52" rx="12" fill="${C.ink}" fill-opacity="0.9"/>
    ${barra(40, 74, 260, 22, C.white, 0.95)}${barra(560, 78, 100, 14, C.white, 0.7)}
    ${celdas}`, 32)}
  <g transform="translate(1390 730)" filter="url(#sombraSuave)">
    <circle r="88" fill="${C.white}"/><circle r="88" fill="none" stroke="url(#latonG)" stroke-width="12"/>
    ${Array.from({ length: 12 }, (_, i) => `<line x1="0" y1="-70" x2="0" y2="${i % 3 === 0 ? -56 : -62}" stroke="${C.plum}" stroke-width="${i % 3 === 0 ? 6 : 3}" stroke-linecap="round" transform="rotate(${i * 30})"/>`).join('')}
    <line x1="0" y1="0" x2="0" y2="-44" stroke="${C.ink}" stroke-width="9" stroke-linecap="round" transform="rotate(-36)"/>
    <line x1="0" y1="0" x2="0" y2="-58" stroke="${C.plum}" stroke-width="7" stroke-linecap="round" transform="rotate(64)"/>
    <circle r="9" fill="${C.ink}"/>
  </g>`);
}

// ───────────────────────── 3. Sueldo mínimo ─────────────────────────
const MON = { r: 62, ry: 22, h: 20 };

// Una moneda de canto; la línea oscura del borde inferior separa cada moneda de la siguiente.
function moneda(cx, cy) {
  const { r, ry, h } = MON;
  return `
    <path d="M${cx - r} ${cy} v${h} a${r} ${ry} 0 0 0 ${2 * r} 0 v${-h}" fill="${C.brass}"/>
    <path d="M${cx - r} ${cy + h} a${r} ${ry} 0 0 0 ${2 * r} 0" fill="none" stroke="#8A682C" stroke-width="3"/>
    <ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${ry}" fill="url(#latonG)"/>
    <ellipse cx="${cx}" cy="${cy}" rx="${r * 0.72}" ry="${ry * 0.72}" fill="none" stroke="${C.brass}" stroke-width="3"/>`;
}
function pila(cx, baseY, n) {
  let s = '';
  for (let k = 0; k < n; k++) s += moneda(cx, baseY - (k + 1) * MON.h);
  return s;
}
// Pila de contorno punteado: lo que todavía no está definido (el reajuste de julio).
function pilaFantasma(cx, baseY, n) {
  const { r, ry, h } = MON;
  const arriba = baseY - n * h;
  return `<g fill="none" stroke="${C.brassLight}" stroke-width="4" stroke-dasharray="4 12" stroke-linecap="round" stroke-opacity="0.9">
    <ellipse cx="${cx}" cy="${arriba}" rx="${r}" ry="${ry}"/>
    <path d="M${cx - r} ${arriba} V${baseY} a${r} ${ry} 0 0 0 ${2 * r} 0 V${arriba}"/></g>`;
}

function sueldo() {
  const filas = Array.from({ length: 5 }, (_, i) => {
    const y = 160 + i * 66;
    return `${barra(36, y, 210 - (i % 2) * 40, 14, C.paperLine)}${barra(36, y + 24, 130, 9, C.paperDim)}
      ${barra(378, y + 4, 126, 16, i === 0 ? C.plum : C.plumLight, i === 0 ? 0.9 : 0.55)}`;
  }).join('');

  return envolver(`
  ${fondo('#50185F', '#220A2B', 0.75, 0.35)}
  <!-- escalones: enero (fijado por ley), julio (pendiente) -->
  <g filter="url(#sombra)">
    <rect x="800" y="610" width="230" height="170" rx="14" fill="${C.plumLight}"/>
    <rect x="1030" y="520" width="230" height="260" rx="14" fill="${C.plumMid}"/>
  </g>
  <rect x="1260" y="430" width="230" height="350" rx="14" fill="none" stroke="${C.brassLight}" stroke-width="5" stroke-dasharray="4 16" stroke-linecap="round" stroke-opacity="0.85"/>
  ${pila(915, 610, 3)}
  ${pila(1145, 520, 5)}
  ${pilaFantasma(1375, 430, 7)}
  <path d="M860 380 C 1000 330, 1180 250, 1330 160" fill="none" stroke="${C.brassLight}" stroke-width="10" stroke-linecap="round"/>
  <path d="M1346 150 l-58 -2 l30 48 z" fill="${C.brassLight}" transform="rotate(14 1330 160)"/>
  ${hoja(130, 110, 560, 680, -3, `
    ${cabecera(560, 112, C.plum)}
    ${barra(36, 36, 230, 18, C.white, 0.95)}${barra(36, 68, 140, 12, C.white, 0.55)}
    <circle cx="486" cy="56" r="30" fill="${C.white}" fill-opacity="0.95"/>
    ${filas}
    <line x1="36" y1="516" x2="524" y2="516" stroke="${C.paperLine}" stroke-width="3" stroke-dasharray="3 12" stroke-linecap="round"/>
    <rect x="36" y="548" width="488" height="84" rx="20" fill="${C.paperDim}"/>
    ${barra(64, 580, 160, 18, C.plum, 0.8)}
    <rect x="300" y="562" width="150" height="56" rx="28" fill="url(#latonG)"/>`, 30)}
  <g transform="translate(712 796)" filter="url(#sombra)">
    <circle r="88" fill="url(#latonG)"/><circle r="68" fill="none" stroke="${C.brass}" stroke-width="5"/>
    <text x="0" y="28" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="88" font-weight="bold" fill="${C.white}">$</text>
  </g>`);
}

// ───────────────────────── 4. Códigos de actividad económica ─────────────────────────
function codigos() {
  const etiqueta = (x, y, rot, fill, op, texto) => `
    <g transform="translate(${x} ${y}) rotate(${rot})" fill-opacity="${op}">
      <path d="M0 14 Q0 0 14 0 H210 L274 56 L210 112 H14 Q0 112 0 98 Z" fill="${fill}" fill-opacity="${op}"/>
      <circle cx="224" cy="56" r="13" fill="#2A0C33" fill-opacity="0.85"/>
      ${barra(34, 30, 130, 16, C.white, texto ? 0.9 : 0.55)}${barra(34, 62, 90, 12, C.white, 0.45)}
    </g>`;

  const globo = (cx, cy, r) => `
    <g stroke="${C.plumLight}" stroke-opacity="0.55" stroke-width="3" fill="none">
      <circle cx="${cx}" cy="${cy}" r="${r}"/>
      <ellipse cx="${cx}" cy="${cy}" rx="${r * 0.45}" ry="${r}"/><ellipse cx="${cx}" cy="${cy}" rx="${r * 0.82}" ry="${r}"/>
      <line x1="${cx - r}" y1="${cy}" x2="${cx + r}" y2="${cy}"/>
      <path d="M${cx - r * 0.9} ${cy - r * 0.46} Q${cx} ${cy - r * 0.3} ${cx + r * 0.9} ${cy - r * 0.46}"/>
      <path d="M${cx - r * 0.9} ${cy + r * 0.46} Q${cx} ${cy + r * 0.62} ${cx + r * 0.9} ${cy + r * 0.46}"/>
    </g>`;

  // Flechas de actualización.
  const flechas = (cx, cy, r) => {
    const a = (g) => [cx + r * Math.cos((g * Math.PI) / 180), cy + r * Math.sin((g * Math.PI) / 180)];
    const arco = (g1, g2) => {
      const [x1, y1] = a(g1);
      const [x2, y2] = a(g2);
      return `M${x1} ${y1} A${r} ${r} 0 0 1 ${x2} ${y2}`;
    };
    const punta = (g) => {
      const [x, y] = a(g);
      return `<path d="M-22 -26 L22 0 L-22 26 Z" fill="${C.brassLight}" transform="translate(${x} ${y}) rotate(${g + 90})"/>`;
    };
    return `<g filter="url(#sombraSuave)"><path d="${arco(200, 330)}" fill="none" stroke="url(#latonG)" stroke-width="22" stroke-linecap="round"/>
      <path d="${arco(20, 150)}" fill="none" stroke="url(#latonG)" stroke-width="22" stroke-linecap="round"/>${punta(330)}${punta(150)}</g>`;
  };

  const items = Array.from({ length: 3 }, (_, i) => `
    <rect x="36" y="${290 + i * 70}" width="30" height="30" rx="9" fill="${C.plumLight}" fill-opacity="0.55"/>
    ${barra(86, 292 + i * 70, 250 - i * 30, 14, C.paperLine)}${barra(86, 316 + i * 70, 140, 9, C.paperDim)}
    ${barra(396, 296 + i * 70, 110, 16, C.plumLight, 0.6)}`).join('');

  return envolver(`
  ${fondo('#4F175F', '#220A2B', 0.8, 0.3)}
  ${globo(1390, 250, 230)}
  ${etiqueta(90, 170, -8, C.plumLight, 0.5)}
  ${etiqueta(130, 330, 5, C.plumLight, 0.5)}
  ${etiqueta(80, 500, -4, C.plumLight, 0.5)}
  ${flechas(640, 470, 118)}
  ${hoja(860, 130, 560, 660, 3, `
    ${cabecera(560, 112, C.plum)}
    ${barra(36, 36, 220, 18, C.white, 0.95)}${barra(36, 68, 130, 12, C.white, 0.55)}
    <rect x="36" y="148" width="488" height="104" rx="22" fill="${C.brassLight}" fill-opacity="0.35" stroke="${C.brass}" stroke-width="4"/>
    ${barra(66, 178, 190, 22, C.plum, 0.85)}${barra(66, 214, 120, 12, C.plum, 0.4)}
    <g transform="translate(466 200)" filter="url(#sombraSuave)"><circle r="32" fill="url(#latonG)"/>${visto(0, 0, 0.85, C.white, 8)}</g>
    ${items}
    <rect x="36" y="520" width="488" height="84" rx="20" fill="${C.paperDim}"/>
    ${barra(64, 552, 160, 18, C.plum, 0.8)}${barra(380, 548, 120, 26, C.plumLight, 0.7)}`, 30)}`);
}

// ───────────────────────── 5. Tecnología en Asecon ─────────────────────────
function nodo(cx, cy, icono) {
  return `<g transform="translate(${cx} ${cy})" filter="url(#sombra)">
    <circle r="92" fill="${C.plum}"/><circle r="92" fill="none" stroke="url(#latonG)" stroke-width="6"/>
    ${icono}</g>`;
}
const iconoEngranaje = () => `
  <g fill="${C.white}">
    ${Array.from({ length: 8 }, (_, i) => `<rect x="-9" y="-50" width="18" height="24" rx="4" transform="rotate(${i * 45})"/>`).join('')}
    <circle r="34"/>
  </g><circle r="14" fill="${C.plum}"/>`;
const iconoBanco = () => `
  <g fill="${C.white}">
    <polygon points="-48,-14 0,-48 48,-14"/>
    ${[-33, -11, 11, 33].map((x) => `<rect x="${x - 6}" y="-8" width="12" height="40" rx="3"/>`).join('')}
    <rect x="-52" y="38" width="104" height="12" rx="4"/>
  </g>`;
const iconoLista = () => `
  <rect x="-34" y="-40" width="68" height="84" rx="10" fill="none" stroke="${C.white}" stroke-width="7"/>
  <rect x="-16" y="-50" width="32" height="18" rx="7" fill="${C.brassLight}"/>
  ${[-10, 12, 34].map((y) => `<line x1="-6" y1="${y}" x2="16" y2="${y}" stroke="${C.white}" stroke-width="6" stroke-linecap="round"/>${visto(-19, y, 0.3, C.brassLight, 4)}`).join('')}`;
const iconoIA = () => `
  <path d="M0 -50 C5 -16 16 -5 50 0 C16 5 5 16 0 50 C-5 16 -16 5 -50 0 C-16 -5 -5 -16 0 -50 Z" fill="${C.brassLight}"/>
  <path d="M30 -48 C32 -38 36 -34 46 -32 C36 -30 32 -26 30 -16 C28 -26 24 -30 14 -32 C24 -34 28 -38 30 -48 Z" fill="${C.white}"/>
  <path d="M-34 30 C-33 36 -30 39 -24 40 C-30 41 -33 44 -34 50 C-35 44 -38 41 -44 40 C-38 39 -35 36 -34 30 Z" fill="${C.white}"/>`;
const iconoEscudo = () => `
  <path d="M0 -48 L40 -33 V0 C40 26 20 43 0 52 C-20 43 -40 26 -40 0 V-33 Z" fill="none" stroke="${C.white}" stroke-width="7" stroke-linejoin="round"/>
  ${visto(0, 2, 1.1, C.brassLight, 9)}`;

function tecnologia() {
  const nodos = [
    [250, 250, iconoEngranaje()],
    [250, 640, iconoBanco()],
    [1350, 230, iconoLista()],
    [1400, 450, iconoIA()],
    [1330, 670, iconoEscudo()],
  ];
  const conexiones = nodos
    .map(([x, y]) => `<path d="M${x} ${y} L${800} ${440}" stroke="${C.brassLight}" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 16" stroke-opacity="0.85"/>`)
    .join('');

  const barras = [64, 110, 84, 148, 120, 176, 140]
    .map((h, i) => `<rect x="${610 + i * 52}" y="${470 - h}" width="34" height="${h}" rx="8" fill="${i === 5 ? 'url(#latonG)' : C.plumLight}" fill-opacity="${i === 5 ? 1 : 0.75}"/>`)
    .join('');

  const portatil = `
    <g filter="url(#sombra)">
      <rect x="470" y="170" width="660" height="410" rx="26" fill="${C.ink}"/>
      <path d="M420 590 H1180 L1212 638 Q1216 660 1194 660 H406 Q384 660 388 638 Z" fill="${C.paperLine}"/>
    </g>
    <rect x="696" y="590" width="208" height="14" rx="7" fill="#BDB1C6"/>
    <rect x="496" y="196" width="608" height="358" rx="12" fill="${C.paper}"/>
    <rect x="496" y="196" width="84" height="358" fill="${C.plumDeep}"/>
    ${[0, 1, 2, 3].map((i) => `<rect x="512" y="${222 + i * 46}" width="52" height="${i === 1 ? 14 : 10}" rx="5" fill="${i === 1 ? C.brassLight : C.plumLight}" fill-opacity="${i === 1 ? 1 : 0.6}"/>`).join('')}
    ${barra(604, 220, 220, 18, C.paperLine)}
    <rect x="604" y="256" width="150" height="86" rx="14" fill="${C.white}" stroke="${C.paperLine}" stroke-width="3"/>
    <rect x="770" y="256" width="150" height="86" rx="14" fill="${C.white}" stroke="${C.paperLine}" stroke-width="3"/>
    <rect x="936" y="256" width="150" height="86" rx="14" fill="${C.white}" stroke="${C.paperLine}" stroke-width="3"/>
    ${barra(620, 276, 70, 12, C.plum, 0.8)}${barra(620, 304, 100, 18, C.plumMid, 0.55)}
    ${barra(786, 276, 70, 12, C.plum, 0.8)}${barra(786, 304, 100, 18, C.plumMid, 0.55)}
    ${barra(952, 276, 70, 12, C.plum, 0.8)}${barra(952, 304, 100, 18, C.brass, 0.9)}
    <rect x="604" y="360" width="482" height="176" rx="14" fill="${C.white}" stroke="${C.paperLine}" stroke-width="3"/>
    <g transform="translate(0 70)">${barras}</g>
    <polyline points="640,466 700,436 760,452 840,400 920,420 1000,378 1060,392" fill="none" stroke="${C.plum}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`;

  // Circuito de fondo.
  const r = azar(7);
  let circuito = '';
  for (let i = 0; i < 26; i++) {
    const x = 60 + r() * 1480;
    const y = 60 + r() * 780;
    circuito += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(3 + r() * 4).toFixed(1)}" fill="${C.plumLight}" fill-opacity="0.35"/>`;
  }

  return envolver(`
  ${fondo('#4D165C', '#210929', 0.5, 0.45)}
  ${circuito}
  ${conexiones}
  ${portatil}
  ${nodos.map(([x, y, ic]) => nodo(x, y, ic)).join('')}`);
}

const PORTADAS = {
  'guias-de-despacho': guias,
  'calendario-ddjj-2027': calendario,
  'sueldo-minimo-2027': sueldo,
  'codigos-actividad': codigos,
  'tecnologia-asecon': tecnologia,
};

for (const [nombre, dibujar] of Object.entries(PORTADAS)) {
  const svg = dibujar();
  writeFileSync(join(AQUI, `${nombre}.svg`), svg);
  const jpg = join(SALIDA, `${nombre}.jpg`);
  await sharp(Buffer.from(svg), { density: 96 }).resize(W, H).jpeg({ quality: 88, mozjpeg: true }).toFile(jpg);
  console.log(`  ${nombre}.jpg`);
}
