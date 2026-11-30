// Fotos de las notas de Novedades y del banner de la página.
//
// Parte SIEMPRE de los originales de assets-originales/novedades/fotos/ (fotos libres de
// Pexels; esa carpeta NO está en el repositorio: ver CREDITOS.md para volver a bajarlas) y
// escribe las versiones listas en
// public/news-media/: recorta al formato de cada lugar, las entona con la misma lógica
// que assets-originales/servicios/entonar.py (split toning, matte, viñeta y grano) para
// que se lean de la misma familia que el resto del sitio, y las comprime.
//
// Las portadas son 16:9 (1600x900, JPG: la imagen de la nota también viaja como og:image
// y LinkedIn/WhatsApp no leen WebP). El banner es 3,33:1 (2000x600, WebP).
//
// Uso (desde la raíz del proyecto):  node assets-originales/novedades/fotos.mjs
// Para cambiar una foto: reemplazar el original (mismo nombre o editar FOTOS) y volver a correrlo.
import { statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const AQUI = dirname(fileURLToPath(import.meta.url));
const ORIGENES = join(AQUI, 'fotos');
const SALIDA = join(AQUI, '..', '..', 'public', 'news-media');

// Entonado. Colores en 0..1 (RGB). `t` = cuánto se acercan sombras y luces a su tinte;
// `matte` levanta los negros; `vig` = viñeta; `grano` = grano fino.
const BASE = { sat: 0.92, con: 1.04, bri: 1.0, sombra: [0.2, 0.07, 0.24], luz: [1.0, 0.93, 0.82], t: 0.38, matte: 0.02, vig: 0.2, grano: 0.014 };

// `crop` va en fracciones del original: { x, y, w, h }.
const FOTOS = [
  // Repartidor con guantes revisando documentos junto a una camioneta.
  { out: 'guias-de-despacho', src: 'pexels-6407539.jpg', crop: { x: 0, y: 0.11, w: 1, h: 0.84 }, size: [1600, 900], look: { ...BASE, bri: 1.0, t: 0.36 } },
  // Agenda con anteojos y lápiz; se recorta la parte izquierda para dejar fuera los formularios y notas en inglés.
  { out: 'calendario-ddjj-2027', src: 'pexels-8962475.jpg', crop: { x: 0, y: 0.22, w: 0.58, h: 0.49 }, size: [1600, 900], look: { ...BASE, sat: 0.9, bri: 0.97, t: 0.42 } },
  // Monedas y calculadora sobre fondo morado (el color de la marca).
  { out: 'sueldo-minimo-2027', src: 'pexels-7054801.jpg', crop: { x: 0, y: 0, w: 1, h: 1 }, size: [1600, 900], look: { ...BASE, sat: 0.95, bri: 0.97, sombra: [0.16, 0.05, 0.2], t: 0.3 } },
  // Caja de un comercio con tableta: el sistema de facturación donde se actualiza el código de actividad.
  { out: 'codigos-actividad', src: 'pexels-12935048.jpg', crop: { x: 0, y: 0.05, w: 1, h: 0.84 }, size: [1600, 900], look: { ...BASE, sat: 0.9, bri: 0.98, t: 0.4 } },
  // Portátil con tablero en tonos ciruela y papeles con cifras.
  { out: 'tecnologia-asecon', src: 'pexels-7109291.jpg', crop: { x: 0, y: 0.08, w: 1, h: 0.84 }, size: [1600, 900], look: { ...BASE, sat: 0.95, bri: 0.98, sombra: [0.14, 0.05, 0.2], t: 0.3 } },
  // Banner de /novedades: portátil sobre una mesa de madera cálida, con café, libreta y teléfono: el mismo
  // aire ámbar del resto del sitio. Franja panorámica a la altura de la mesa. PageHero le pone encima su
  // velo oscuro habitual (el de las fotos) para que el título blanco se lea.
  { out: 'banner-novedades', ext: 'webp', src: 'pexels-2312369.jpg', crop: { x: 0, y: 0.36, w: 1, h: 0.45 }, size: [2000, 600], look: { ...BASE, sat: 0.95, bri: 0.97, sombra: [0.22, 0.07, 0.26], luz: [1.0, 0.9, 0.78], t: 0.36, vig: 0.22 } },
];

// Azar repetible (mismo grano cada vez).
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
const gauss = (r) => Math.sqrt(-2 * Math.log(r() || 1e-9)) * Math.cos(2 * Math.PI * r());

function entonar(datos, ancho, alto, p, semilla) {
  const n = ancho * alto;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) a[i] = datos[i] / 255;
  const luma = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

  // Contraste alrededor de la luminancia media, como PIL.
  let suma = 0;
  for (let i = 0; i < n; i++) suma += luma(a[i * 3], a[i * 3 + 1], a[i * 3 + 2]);
  const media = suma / n;

  const rnd = azar(semilla);
  const out = new Uint8ClampedArray(n * 3);
  for (let y = 0; y < alto; y++) {
    for (let x = 0; x < ancho; x++) {
      const i = y * ancho + x;
      let r = a[i * 3], g = a[i * 3 + 1], b = a[i * 3 + 2];
      // Saturación, contraste y brillo.
      const gris = luma(r, g, b);
      r = gris + (r - gris) * p.sat; g = gris + (g - gris) * p.sat; b = gris + (b - gris) * p.sat;
      r = (r - media) * p.con + media; g = (g - media) * p.con + media; b = (b - media) * p.con + media;
      r *= p.bri; g *= p.bri; b *= p.bri;
      r = Math.min(1, Math.max(0, r)); g = Math.min(1, Math.max(0, g)); b = Math.min(1, Math.max(0, b));
      // Split toning: sombras hacia un color, luces hacia otro; los medios casi no se tocan.
      const lum = luma(r, g, b);
      const ws = Math.pow(Math.max(0, Math.min(1, 1 - 2 * lum)), 1.5);
      const wh = Math.pow(Math.max(0, Math.min(1, 2 * lum - 1)), 1.5);
      r += p.t * (ws * (p.sombra[0] - r) + wh * (p.luz[0] - r));
      g += p.t * (ws * (p.sombra[1] - g) + wh * (p.luz[1] - g));
      b += p.t * (ws * (p.sombra[2] - b) + wh * (p.luz[2] - b));
      // Negros levantados y viñeta.
      r = r * (1 - p.matte) + p.matte * 0.5; g = g * (1 - p.matte) + p.matte * 0.5; b = b * (1 - p.matte) + p.matte * 0.5;
      const dx = x / ancho - 0.5, dy = y / alto - 0.5;
      const r2 = Math.min(1, (dx * dx + dy * dy) / 0.5);
      const v = 1 - p.vig * Math.pow(r2, 1.2);
      r *= v; g *= v; b *= v;
      // Grano fino, más presente en los medios tonos.
      const w = 0.55 + 0.45 * (1 - Math.abs(lum - 0.5) * 2);
      const gr = gauss(rnd) * p.grano;
      r += (gr + gauss(rnd) * p.grano * 0.35) * w;
      g += (gr + gauss(rnd) * p.grano * 0.35) * w;
      b += (gr + gauss(rnd) * p.grano * 0.35) * w;
      out[i * 3] = Math.round(Math.min(1, Math.max(0, r)) * 255);
      out[i * 3 + 1] = Math.round(Math.min(1, Math.max(0, g)) * 255);
      out[i * 3 + 2] = Math.round(Math.min(1, Math.max(0, b)) * 255);
    }
  }
  return out;
}

for (const [i, f] of FOTOS.entries()) {
  const origen = join(ORIGENES, f.src);
  const meta = await sharp(origen).metadata();
  const c = f.crop;
  const caja = {
    left: Math.round(c.x * meta.width),
    top: Math.round(c.y * meta.height),
    width: Math.round(c.w * meta.width),
    height: Math.round(c.h * meta.height),
  };
  const [W, H] = f.size;
  const { data } = await sharp(origen).extract(caja).resize(W, H, { fit: 'cover' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const toned = entonar(data, W, H, f.look, 100 + i);
  const img = sharp(Buffer.from(toned.buffer), { raw: { width: W, height: H, channels: 3 } });
  const ext = f.ext ?? 'jpg';
  const destino = join(SALIDA, `${f.out}.${ext}`);
  if (ext === 'webp') await img.webp({ quality: 82 }).toFile(destino);
  else await img.jpeg({ quality: 84, mozjpeg: true }).toFile(destino);
  const kb = statSync(destino).size / 1024;
  console.log(`  ${f.out}.${ext}  ${W}x${H}  ${kb.toFixed(0)} KB  (de ${f.src}, recorte ${caja.width}x${caja.height})`);
}
