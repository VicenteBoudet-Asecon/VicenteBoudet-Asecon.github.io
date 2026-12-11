# Contexto compartido — sitio Asecon (brief de los agentes)

Todos los agentes de `.claude/agents/` leen este archivo antes de tocar nada.
Si algo de aquí ya no es cierto, corrígelo aquí (no lo dupliques en cada agente).

Última puesta al día: **2026-12-02**, tras el lanzamiento a producción (2026-12-01). La revisión
completa previa al despliegue es del 2026-09-24 (QA, seguridad, despliegue y backend en paralelo) — ver
"Defectos abiertos" más abajo. Plan del proyecto:
`C:\Users\nt8as\.claude\plans\orquestador-necesito-que-hagamos-greedy-harbor.md` (Fase 8).

**Estado en una línea:** el sitio está **en producción desde el 2026-12-01**: `https://aseconsa.com` lo
sirve Netlify (commit `bcc0761`), con HTTPS válido y el correo del estudio intacto. El preview de GitHub
Pages sigue siendo el ambiente de pruebas. **Un cambio solo llega a `aseconsa.com` si se lanza a mano
`deploy-production.yml` y el usuario aprueba el job `deploy`** (15 créditos de Netlify cada vez); "subir y
unir" un PR actualiza únicamente el preview.

## Qué es

Sitio público de **Asecon S.A.** (estudio tributario/contable/auditoría, Chile),
en **Astro 4 + Tailwind 3**, **salida estática** (sin adapter, sin SSR).
Dominio de producción: `https://aseconsa.com` (DNS cortado el 2026-12-01).
Español en la raíz, inglés bajo `/en/`.

**Hosting: preview en GitHub Pages, producción en Netlify** (ver "Despliegue hoy"). La
Fase 7 había elegido Cloudflare Pages; se cambió en la Fase 8 al descubrir que el correo
del estudio vive en la misma zona DNS que el sitio y que Cloudflare exige tener la zona
para servir el dominio raíz. Netlify lo sirve con un registro A desde el DNS actual.

## Comandos

| Qué | Comando |
|---|---|
| Instalar | `npm ci` |
| Dev | `npm run dev` → http://localhost:4321 |
| Build | `npm run build` → `dist/` |
| Revisar el build | `npm run preview` |
| **Validar** | `npm run validate` (compila y revisa `dist/`) · `npm run validate -- --no-build` |
| **Editor visual (solo preview)** | `PUBLIC_EDITOR=1 npm run dev` → `/?editar` · artefacto: `npm run build:editor` tras el build (→ `dist/editor.js`) |
| **Respaldar cambios de gerencia** | `npm run respaldar -- <archivo.json>` → los aplica y archiva en el proyecto `…-gerencia` (rama `gerencia`), un commit por entrega · `--push` sube la rama · el original (`main`) no se toca |
| Aplicar un archivo a mano | `npm run cambios -- <archivo.json>` (simula) · `--write` aplica (rechaza si la carpeta está en `main`; `--forzar-main`) · `--raiz <carpeta>` · `--todos` |
| **Smoke test post-deploy** | `npm run smoke -- <url>` (contra un sitio ya publicado, no contra `dist/`) |
| CMS en local | `BIND_HOST=127.0.0.1 ORIGIN=http://localhost:4321 npx decap-server@3.11.3` en otra terminal + `/cms/` (nunca sin esas variables: escucha en `0.0.0.0` con CORS `*`) |

No hay framework de test instalado. La validación real es: `npm run validate` +
recorrido en navegador (Chromium aislado, nunca el Playwright MCP — ver "Puerta de validación") + `npm run smoke` post-deploy.

## Archivos que gobiernan el sitio

- `src/data/content.js` — **todo** el texto editable, en `content.es` y `content.en` con las mismas claves.
- `src/data/channels.js` — estado de cada canal de captación (WhatsApp y lead magnet; el
  agendamiento **se retiró por decisión de negocio** el 2026-09-23 — no es un pendiente, no vuelve):
  `vivo` (el dato existe) / `maqueta` (falta el dato pero `PUBLIC_PREVIEW_CHANNELS=1`) / `ausente`.
  Ningún componente pregunta una variable de entorno directamente, todos pasan por acá.
- `src/i18n/config.js` — mapa de rutas ES/EN (`routes`, `navOrder`, `legalOrder`), `getLangFromUrl()`, `path()`, `alternatePath()`.
- `src/lib/schema.ts` — builders de JSON-LD (`organizationSchema`, `websiteSchema`, `webPageSchema` + `breadcrumbSchema`, `articleSchema`).
- `src/layouts/Layout.astro` — head, canonical, hreflang, OG/Twitter, monta los bloques de `schema.ts`, `<Analytics />` y `<ConsentBanner />`.
- `src/pages/sitemap.xml.ts` — sitemap generado desde `navOrder` + `indexableLegal` + las notas de
  Novedades (con `lastmod` real). `indexableLegal` (en `i18n/config.js`) trae las 4 legales desde el
  2026-12-01: hacer indexable una legal es sumarla ahí, quitar el `noindex` de su página y sacarla
  de `NOINDEX` en el validador (tres lugares del mismo cambio).
- `astro.config.mjs` — `site` (usa `PREVIEW_SITE_URL` si existe), redirecciones `/soluciones` → `/servicios`.
- `public/_redirects` — las mismas 301, reales en Netlify (GitHub Pages las ignora; por eso también existen como páginas estáticas vía `redirects` de Astro).
- `public/_headers` — cabeceras de seguridad + CSP (`Content-Security-Policy-Report-Only`). Solo lo lee Netlify.
- `netlify.toml` — declara el directorio de funciones. **Sin `command` a propósito**: la integración git de Netlify no se usa.
  Ojo: no declarar `command` **no impide** que el CLI compile — autodetecta Astro. Lo que protege de
  verdad es `netlify deploy --no-build` en el workflow (ya está) y "Stop builds" en el panel.
- `public/robots.txt` — bloquea `/gracias`, `/en/thank-you`, `/admin`, `/cms`, `/downloads`.
- `netlify/functions/cms-auth.mjs` + `cms-callback.mjs` — Netlify Functions (v2, `export default async (req)` + `export const config = { path }`): el proxy de OAuth con GitHub para el login de `/cms` (backend `github` de Decap), publicado en `/api/auth` y `/api/callback`.
- `src/scripts/editor.js` + `src/components/EditorLoader.astro` + `scripts/aplicar-cambios.mjs` — **editor visual del
  preview** para que la gerencia cambie textos directo sobre el sitio (se abre con `?editar`) y el equipo web aplique el
  archivo `cambios-*.json` a `src/` (README, "Editor visual del preview"). **Dos proyectos**: el original (`main`, esta
  carpeta) y el de gerencia (rama `gerencia`, carpeta hermana `asecon-astro-gerencia`, creada por `npm run respaldar` con
  `git worktree`); `scripts/respaldar-cambios.mjs` archiva cada descarga en `cambios/` de esa rama junto con su informe y
  los cambios en `src/`, en un commit, y rechaza aplicar sobre `main`. El **sitio de Netlify de gerencia**
  (workflow `deploy-gerencia.yml`, entorno `gerencia`, variables `GERENCIA_*`) se **retiró el 2026-12-02**, junto con la
  rama `gerencia` de GitHub (`npm run respaldar -- … --push` la vuelve a crear); no cambia nada de "Despliegue hoy". Cada descarga del editor es ACUMULATIVA y habla del
  texto original: el aplicador lleva el registro `cambios/estado.json` (texto original → qué hay puesto y quién lo pidió) y con él reconoce lo ya
  aplicado. El editor pide el nombre la primera vez y estampa cada cambio (`by`); si OTRA persona toca un texto ya cambiado hay un
  **conflicto** que no se pisa (informe + commit), salvo `--pisar`. No hay cuentas: el nombre es declarativo. **Solo existe en el preview**: `PUBLIC_EDITOR=1`
  en `deploy-preview.yml`, empaquetado aparte con esbuild (`npm run build:editor` → `dist/editor.js`) porque un script
  procesado por Astro se cuela a producción aunque su componente no se renderice. La regla 22 de `validate.mjs` falla si
  aparece sin `PUBLIC_EDITOR=1` o con `PUBLIC_EDITOR=1` sin `PREVIEW_SITE_URL`. No usa red; guarda en `localStorage`.
- `src/content/posts/*.md` + `src/content/config.ts` — Novedades (6 notas hoy; `draft: true` no entra al build; campo `pair` empareja traducciones para el hreflang).

## Fronteras de confianza

1. **Formulario de contacto** → Web3Forms. `LeadForm.astro` + `src/scripts/leadForm.js` hacen `fetch`
   como mejora progresiva (así el navegador nunca sale del sitio a `api.web3forms.com`, ni rompe la
   atribución de GA4); el `<form action>` nativo se conserva como piso sin JS.
   `PUBLIC_WEB3FORMS_KEY` es **visible en el HTML por diseño**: es una clave de destinatario, no un
   secreto. Ninguna credencial privada puede vivir en un `PUBLIC_*`.
2. **`/cms`** → Decap CMS con **backend `github`** (no `git-gateway`/Netlify Identity — eso no existe
   fuera de Netlify). Cada persona entra con su propia cuenta de GitHub; el intercambio de OAuth lo
   hace este mismo sitio vía `netlify/functions/`. `publish_mode: editorial_workflow`
   se mantiene: toda nota nueva queda pendiente de revisión. Escribe directo en el repo
   (`src/content/posts/`, `public/news-media/`).
3. **`/admin`** → panel de analítica de demostración **con datos falsos** (`src/data/adminAnalytics.js`).
   **No se genera en el build salvo `PUBLIC_ENABLE_ADMIN=true`** (`src/pages/admin/[...slug].astro`,
   `getStaticPaths()` devuelve `[]` sin esa variable) — en salida estática esa es la única protección
   real posible, porque no hay forma de proteger una página ya publicada. La versión anterior (cortina
   de cliente con hash SHA-256 en un `AdminGate.astro`) se retiró por dar una sensación de seguridad que
   no existía; **no queda ningún resto de ese componente**. Si algún día se activa de verdad, la
   protección de acceso se configura en el proveedor recién en ese momento, no antes.

## Despliegue hoy

**Producción está viva desde el 2026-12-01** (lanzamiento en una noche, con un ensayo previo a `*.netlify.app`).

- `.github/workflows/deploy-preview.yml` publica en **GitHub Pages** en cada push a `main`,
  con `PREVIEW_SITE_URL=https://vicenteboudet-asecon.github.io` y sobrescribiendo `dist/robots.txt`
  con `Disallow: /` para que el preview **no** se indexe. Es el ambiente de pruebas: "subir y unir"
  un PR actualiza **solo** el preview, no `aseconsa.com`.
- **Producción: Netlify**, proyecto `aseconsa` (`aseconsa.netlify.app`), dentro de un equipo (organización) de
  Netlify en **plan Free: 300 créditos al mes**, compartidos con cualquier otro proyecto del equipo. Cada
  despliegue a producción cuesta 15 créditos y el ancho de banda también descuenta; al agotarse el plan se
  **pausa** (mirar Usage & billing cada semana). El proyecto es **público** (los proyectos nuevos nacen
  privados y piden iniciar sesión: Project configuration → General → Visitor access → Project visibility) y
  **no tiene repositorio conectado**.
- `.github/workflows/deploy-production.yml` es `workflow_dispatch` únicamente: se lanza a mano
  (`gh workflow run deploy-production.yml --ref main` o la pestaña Actions). Tres jobs: `build` (sin secretos:
  build + validate + artefacto), `deploy` (único con `environment: production`, con revisor: **lo aprueba el
  usuario**; CLI con `--no-build`) y `smoke` (contra el `deploy_url`). `NETLIFY_AUTH_TOKEN` y `NETLIFY_SITE_ID`
  (el **Project ID**, no el nombre) viven solo en ese entorno; el sitio "gerencia" se retiró el
  2026-12-02 (proyecto de Netlify, workflow, entorno y variables borrados). Primer despliegue: commit `bcc0761` (2026-12-01). Segundo: `8c2fa26` (2026-12-11: GA4, redirect `?ok=1` del
  formulario, sin la etiqueta `generator` y fotos nuevas del equipo; run `48827449626`, con 15 créditos de Netlify).
- **Variables del repositorio** (`vars.*`, las lee el job `build`): `PUBLIC_WEB3FORMS_KEY` (formulario activo,
  entrega a `info@aseconsa.com`), `PUBLIC_GA4_ID` (`G-0DF90C2X13`: GA4 **en producción desde el 2026-12-11**; el ID no
  es secreto; guía de configuración en el README, "Google Analytics 4") y `SMOKE_FORM_LIVE=1`. **No** están
  definidas: `PUBLIC_TURNSTILE_SITEKEY`
  (verificar el captcha es función de pago de Web3Forms: con el plan gratis no serviría) y
  `PUBLIC_GSC_VERIFICATION` (Search Console se verifica con un registro TXT en el DNS, sin desplegar).
- `main` está protegido: exige pull request y el check `validate` en verde (el administrador puede saltárselo
  en una emergencia).
- **La integración git de Netlify no se usa** (el proyecto ni siquiera está conectado a GitHub) y `netlify.toml`
  no declara `command`: el despliegue tiene que pasar por el workflow, donde `npm run validate` corre contra el
  `dist/` ya armado. Dos vías de despliegue significan una que se salta la puerta.
- **DNS actual de `aseconsa.com`** (zona en denial.cl, que no se movió; se edita en el Editor de zona del cPanel):
  A `75.2.60.5` (balanceador de Netlify), **sin AAAA**, `www` CNAME a `aseconsa.netlify.app` (Netlify lo
  redirige al apex con 301), TTL 300 s en esos tres (subirlo a ~3600 cuando lleve días estable). **Nunca se
  tocan**: MX, TXT `MS=`, SPF, `_dmarc`, `selector1/selector2._domainkey`, `autodiscover`, `mail` ni los
  subdominios de cPanel (`webmail`, `cpanel`, `whm`, `ftp`, `webdisk`, `cpcalendars`, `cpcontacts`). El correo
  del estudio es Microsoft 365 en la misma zona, con un SPF que incluye la IP del WordPress.
- **Rollback de DNS** (valores anteriores al corte): A `138.186.10.80`, **recrear el AAAA
  `2803:8240:310:16::2`** y `www` como CNAME a `aseconsa.com`. Con TTL 300 tarda minutos. El **WordPress
  sigue en ese servidor** y **no debe darse de baja**: `ns1`/`ns2.urano.denial.cl` y el cPanel
  (`cpanel.aseconsa.com`, que no cambió) viven en el mismo equipo. Antes de cualquier decisión sobre ese
  hosting, sacar un respaldo y hablar con denial. El WordPress solo tenía indexada la portada.
- **Lecciones del lanzamiento**: (1) bajar el TTL **≥ 4 horas antes** (estaba en 14400 s): los resolvers con el
  valor viejo siguen mostrando el WordPress hasta que expira, incluido el router de la oficina y algunos nodos
  de Google DNS; (2) **no crear una zona de Netlify DNS** para el dominio: una zona inactiva junto al DNS
  externo **bloquea el certificado**; si se creó, "Delete DNS zone" (no toca el DNS de denial); (3) Netlify
  emite el certificado solo cuando el DNS ya apunta a él: hay minutos con certificado inválido tras el corte;
  (4) probar contra el dominio real con un DNS limpio (`--resolve` a `75.2.60.5` o un resolver público), no con
  el de la oficina; (5) tras guardar el CNAME de `www`, comprobar que quedó exactamente `aseconsa.netlify.app`
  (sin el dominio pegado al final); (6) el plan Free de Netlify **inyecta su propio script** al final del
  HTML (`/.netlify/scripts/hud`, con `data-account-tier="free"`): dibuja la insignia "Powered by Netlify" y una
  ventana promocional ("Build your own site with Netlify"). No es del código del sitio, por eso no sale en
  `dist/`. Se apaga en Netlify → Project configuration → General → **Powered by Netlify badge** → apagado → Save
  (surte efecto en la siguiente petición, sin desplegar). Las cabeceras `Server: Netlify` y
  `Cache-Status: "Netlify Edge"` no se pueden quitar.
- **HSTS y CSP (S10, cerrado el 2026-12-01)**: en `/` y `/cms/` llega **una sola** CSP en Report-Only y un solo
  HSTS. En el dominio propio sale el nuestro (`max-age=86400`, sin `includeSubDomains`); en `*.netlify.app`
  Netlify impone el suyo (1 año con `includeSubDomains; preload`).
- Netlify sirve cabeceras HTTP propias (`public/_headers`), 301 reales (`public/_redirects`) y funciones de
  servidor (`netlify/functions/`) — GitHub Pages no puede ninguna de las tres. Por eso el preview se queda en
  GitHub Pages (no necesita ninguna) y la producción no.
- **Falta, y depende de cuentas reales, no de código**: registrar la GitHub OAuth App del CMS
  (`Authorization callback URL` = `https://aseconsa.com/api/callback`; ya se puede probar porque el dominio está
  cortado). S1–S3 ya están corregidos; faltan S8 y S9 antes de activar el CMS.

## Reglas duras (valen para los cinco agentes)

- **Nunca** imprimir, inventar, pedir o comitear secretos. Referirse a ellos por nombre.
- **Nada irreversible sin confirmación explícita del usuario**: publicar en el dominio real,
  tocar DNS, rotar credenciales, abrir registro público del CMS, borrar ramas o despliegues,
  pasar la CSP de Report-Only a bloqueante.
- **Paridad ES/EN** en rutas, textos, metadatos, JSON-LD y estados de UI. Si cambias una rama, cambia la otra.
- **Nunca escribir un enlace a mano**: usar `path('clave', lang)`.
- Mantener correctos canonical, hreflang, sitemap, redirecciones y filtrado de borradores.
- Reusar componentes, tokens y patrones existentes antes de crear abstracciones nuevas.
- No agregar dependencias ni hidratación de cliente sin justificar por qué no alcanza HTML estático.
- No afirmar que algo está validado si no se ejecutó la comprobación. Decir qué quedó sin probar.

## Puerta de validación (antes de decir "listo")

```bash
npm run validate                 # compila y valida el artefacto; sale con 1 si hay fallas
npm run validate -- --no-build   # valida el dist/ que ya existe
```

`scripts/validate.mjs` (lo mantiene `asecon-qa`) tiene 21 secciones y revisa sobre `dist/`, que es lo
que se publica — el detalle completo está en el README (sección "Validar el sitio antes de publicar");
en resumen: páginas/rutas/legales presentes en los dos idiomas · borradores fuera del build ·
canonical/hreflang/sitemap/redirecciones correctos · enlaces e imágenes que existen de verdad ·
paridad `content.es`/`content.en` · sin credenciales ni URLs de desarrollo filtradas · Web3Forms nunca
con `access_key` vacío · todo formulario de leads pide consentimiento · sin `PUBLIC_GA4_ID` no se carga
`googletagmanager.com` · Netlify Identity ya no se carga en ninguna parte · fuentes autoalojadas ·
`dist/_headers` existe y la CSP sigue en Report-Only · ninguna página afirma una dotación mientras
`company.headcount` esté vacío · ningún `<script>` clásico con `import` sin procesar · ningún formulario
inactivo con un botón que lo envíe · nada del agendamiento retirado · (avisos) enlaces sin barra final y
`hidden` pisado por una clase de display.

Distingue **fallas** (código de salida 1, bloquean) de **avisos** (no bloquean). Hoy corre **en 0
fallas y 1 aviso** (enlaces sin barra final, B5) en las cuatro combinaciones. Las secciones 17–21 se
agregaron el 2026-09-25 porque el 0/0 anterior escondía defectos reales: se probó que fallan con el
defecto presente y pasan con él arreglado. Con `PREVIEW_SITE_URL` definida valida contra la URL de preview.

El smoke (`scripts/smoke.mjs`) admite `SMOKE_CANONICAL_ORIGIN` (pide las páginas a la URL dada y espera
canonical/hreflang/sitemap en ese origen: así se prueba `*.netlify.app` antes del corte) y
`SMOKE_NETLIFY=1` (exige cabeceras de `_headers`, CSP Report-Only, CSP de `/cms/` y 301 reales; sin
ella esas comprobaciones quedan en `[n/a]`). El workflow de producción define las dos.

**No usar el Playwright MCP.** En este equipo está conectado al **Chrome personal del usuario**, con
sus pestañas abiertas (comprobado el 2026-09-25), y además es compartido entre agentes (el 2026-09-24
aparecieron globals y listeners ajenos). Todo recorrido en navegador se hace en un **Chromium aislado**
(`playwright-core` + chromium de la caché de `npx playwright`, perfil nuevo, headless), cada agente con
su propio puerto de `astro preview`. Si algún día el MCP se reconfigura a un navegador propio, se
corrige esta línea.

Además, según lo que se tocó (esto el script no lo ve):
- **UI**: recorrido a 360 / 768 / 1280 px, teclado y foco visible, `alt` con sentido, contraste, `prefers-reduced-motion`, consola sin errores.
- **Formulario**: envío real de prueba (con y sin JS), redirección a `/gracias` (o `/en/thank-you`), mensajes de error y éxito.
- **SEO/i18n**: cada página con canonical propio, par `hreflang` correcto y `noindex` donde corresponde.
- **Post-deploy**: `npm run smoke -- <url>` sobre la URL ya publicada.

## Deuda conocida (no la "arregles" en silencio)

- `/tecnologia` y `/en/technology` son **BORRADOR**: los seis puntos no están verificados con el
  estudio. Fuera de `navOrder`/sitemap y con `noindex` a propósito; no puede salir del todo sin que
  alguien de Asecon revise cada afirmación.
- Las 8 imágenes de `public/services/` son ilustraciones generadas, no fotos.
- Las 5 notas de actualidad de Novedades (2026-11-30; las de "30 años" y "Registro CMF" se
  eliminaron a pedido del estudio) y sus portadas ilustradas son provisorias (ver la nota al final de
  "Novedades: editor para el equipo" en el README) — conviene que el estudio las revise antes de
  darlas por definitivas.
- `/admin` no tiene analítica real conectada (datos de ejemplo, `src/data/adminAnalytics.js`) y **no
  se genera en el build** salvo que se pida a propósito (ver "Fronteras de confianza" arriba).
- La capa legal (`/privacidad`, `/cookies`, `/aviso-legal`, `/terminos`, ES y EN) **rige desde el
  2026-09-29** (sin aviso de borrador): RUT 77.190.943-4, Asecon S.A., conservación de 24 meses,
  proveedores Web3Forms, Microsoft 365, Netlify y Google (GA4). **Privacidad se reescribió el
  2026-09-30 con el texto que entregó el abogado** (ya no cita RGPD/UE ni "transferencias
  internacionales" como secciones propias — el abogado decidió no incluirlas) y **es indexable
  desde entonces**. **Cookies, aviso legal y términos son indexables desde el 2026-12-01**, cuando el
  usuario confirmó la revisión del abogado (`indexableLegal` en `i18n/config.js`, sin `noindex`, en
  el sitemap); el abogado también confirmó la política frente a la Ley 21.719. Si se activa
  Turnstile o WhatsApp, o cambia cualquier proveedor que recibe datos, hay que sumarlo en privacidad
  y cookies, subir `privacyVersion` en el mismo commit y pedir que el abogado confirme el cambio.

## Defectos abiertos (revisión del 2026-09-24, puesta al día el 2026-09-28)

Verificados contra el código o en vivo. Se cierran en el orden de la columna "Antes de"; al cerrar
uno, se borra de aquí en el mismo commit. **Cerrados el 2026-09-25** (y por eso ya no figuran): D1–D6
(workflows), Q1–Q4 (banner de consentimiento, Enter en el formulario inactivo, legales sin
agendamiento, botón de pausa), B1 (navegación al mismo origen), S1, S2, S4, S7 (login del CMS,
scope `public_repo`, escape del JSON-LD, revocación del consentimiento — revisado y aprobado por
security con prueba de punta a punta y un opener ajeno), S3 (Decap 3.16.3, que sanea la vista previa
con DOMPurify desde 3.13; SRI recalculado), S6 (HSTS `max-age=86400` sin `includeSubDomains`), y del
grupo M: footer a 768 px, `tel:`, `aria-label` de los `<nav>`, espacio en "privacidad .", `pair` en el
README, `.env.example` sin Cloudflare. **Cerrados el 2026-09-28**: U1 (hero con `min-h` en vez de
altura fija — a 360 px pasó de 560 a 741 px, sin clip; el usuario eligió esta opción), U2 (`brass.dark`
→ `#80602C`, botón ES/EN → `text-ink/70`; ≥4,5:1 en todos los usos reales medidos), U3 (footer EN vía
`content.js`), U4 (se quitó `aria-pressed`, queda solo la etiqueta cambiante), S5 (endpoint propio
`/api/csp-report` — el usuario eligió esta opción sobre un servicio externo), B6 (mailto con
`encodeURIComponent`). **Cerrado el 2026-09-29**: B2 (los textos legales leen `company` vía
marcadores y el build falla si falta un dato; RUT, razón social, plazo y versión cargados).

**Nota sobre S5, ya cerrado:** el primer intento del paso de despliegue (instalar `@netlify/blobs`
con `npm install --ignore-scripts` dentro del job `deploy`) resultó no ser lo que su comentario decía
— npm reconcilia contra el `package.json` completo del checkout e instala igual las ~380 dependencias
del proyecto, aunque sin correr sus scripts. Seguridad lo encontró revisando el commit; se corrigió
bajando el paquete como artefacto de lo que `build` ya instaló, y se verificó con el CLI real de
Netlify que el zip empaquetado de la función contiene el código de `@netlify/blobs`. La entrega por
`report-to`/Reporting API no se pudo observar en una prueba con Chromium headless (entrega por lotes
conocida); `report-uri` sí se probó de punta a punta con una violación real y llega correctamente —
cubre a cualquier navegador, así que no bloquea.

| # | Antes de | Defecto | Dónde | Dueño |
|---|---|---|---|---|
| S9 | activar CMS | Decap 3.16.3 carga 94 trozos desde unpkg **sin SRI** (solo el archivo principal lo tiene). Mitigado con `script-src https://unpkg.com/decap-cms@3.16.3/dist/`, que solo protege cuando la CSP sea bloqueante. Arreglo de fondo: autoalojar Decap en `/cms/` (decisión: suma ~6 MB al repo) | `public/cms/index.html`, `public/_headers` | security |
| S8 | activar CMS | El login solo se completa si `/cms` se abre desde `https://aseconsa.com` (el `base_url`) y `www` redirige al apex; el chequeo `message.source === window.opener` solo se probó en simulación → confirmarlo en el primer login real | `cms-callback.mjs`, `cms/config.yml` | security + deploy |
| S11 | activar CMS o CSP-report | Riesgo residual bajo, no verificable sin Netlify real: si el runtime de Functions v2 construye `req.url` a partir del `Host` que manda el cliente (en vez de la URL canónica del sitio), un `Host` falsificado podría cambiar qué `hostPropio` usan `cms-callback.mjs` y `csp-report.mjs` para filtrar. Impacto bajo (no hay fuga de datos, solo cambiaría qué se acepta) | `cms-callback.mjs`, `csp-report.mjs` | security |
| B4 | activar Turnstile | Falta `turnstile.reset()` tras un error; Cloudflare no figura en la política; el script se carga en todas las páginas | `leadForm.js`, `Layout.astro` | backend |
| B5 | — | Enlaces internos sin barra final → un 301 extra por clic (aviso de la sección 20 del validador, el único aviso que queda). La raíz es `path()`/`routes` en `src/i18n/config.js`, el `redirect` del formulario y las páginas de `redirects` de `astro.config.mjs` | `src/i18n/config.js`, `LeadForm.astro`, `astro.config.mjs` | backend |
| P1 | — | **Decisión pendiente del usuario**: las `PUBLIC_*` pasaron a leerse como **variables del repositorio** (`vars.*`), porque el job `build` va sin entorno y no ve los secrets de `production`. Si alguien las carga como secret del entorno, llegan vacías (el resumen del run lo muestra) | `deploy-production.yml` | deploy + security |
| M | — | Menores: 404 única en español también para `/en/*` (Netlify permite `/en/*  /en/404.html  404`); selector de idioma en notas va a la portada y no al par; borrador del form en `localStorage` sin vencimiento; claves huérfanas en `content.js`; `LeadForm.astro` usa `accessKey.length > 0` en vez de `channels.form.ready`; README no lista el campo "Par en el otro idioma" entre los del editor; comentario de `validate.mjs:32-35` inexacto cuando el valor viene de `.env` | varios | ux / backend / qa |
| B7 (nuevo, menor) | — | `extraer()` en `csp-report.mjs` descarta en silencio los reportes de un lote (Reporting API) que exceden `MAX_REPORTES_POR_PETICION=20`, sin dejar ni siquiera un aviso en el log. Es una mejora de observabilidad, no un problema de seguridad (confirmado por security) | `netlify/functions/csp-report.mjs` | backend |

**Dependencias:** Astro 4.16.19 tiene 18 avisos (1 crítico) que **no aplican** a esta salida estática
sin `astro:assets` (auditado el 2026-09-24); no hay parche en 4.x y el arreglo es migrar a Astro 7 →
**después del lanzamiento**. Regla mientras tanto: no usar `astro:assets` sobre imágenes del CMS. Vite
afecta solo a `npm run dev` en Windows (no usar `--host`). Dependabot (2026-12-02): hay 8 PR abiertos; se pueden unir los de Actions (#12, #13, #15). Astro 7 y
Tailwind 4 (#27, #24, #8) y `@netlify/blobs` 11 (#25) se evalúan aparte, ya lanzado el sitio (los de Astro 7 y
Tailwind 4 fallaban en CI).

## Quién manda en qué

| Zona | Dueño |
|---|---|
| Páginas, componentes, Tailwind, accesibilidad, responsive, contenido de `content.js` | `asecon-ux` |
| Web3Forms, Decap CMS, colecciones de contenido, i18n/rutas, sitemap, datos del panel, cualquier integración | `asecon-backend` |
| Workflow de Actions, hosting, dominio, variables de entorno, preview vs producción, rollback | `asecon-deploy` |
| Secretos, cabeceras, superficies expuestas (`/admin`, `/cms`), dependencias, indexación, privacidad | `asecon-security` |
| Verificación independiente, `scripts/validate.mjs`, pruebas en navegador, informes de defectos, smoke test | `asecon-qa` |
| Descomponer el trabajo, orden de fases, integrar y cerrar la puerta de validación | `asecon-orquestador` |

Solapes: el dueño de la zona decide; los demás reportan el hallazgo y no lo parchean solos.
`asecon-qa` nunca arregla el producto: informa y enruta, y por eso su informe vale.

## Pendientes de negocio (no son defectos de código)

Lista completa en el plan (`orquestador-necesito-que-hagamos-greedy-harbor.md`, sección
"Pendientes de negocio"). **Hecho**: las 4 legales confirmadas por el abogado (2026-12-01, incluida la política
frente a la Ley 21.719), el acceso a la zona DNS (cPanel de denial), el corte y Search Console (propiedad de Dominio
verificada por TXT, sitemap con 32 páginas). GA4 quedó **en producción el 2026-12-11** (propiedad creada, probada de punta a punta con el formulario).
**Pendiente hoy**: terminar la configuración de GA4 (marcar los eventos clave, activar el filtro "Internal Traffic"
solo después de verlo en Prueba, vincular Search Console y sumar un segundo administrador; guía en el README), la
retención mínima de envíos en el panel de Web3Forms, la revisión de
`/tecnologia` y de las 5 notas de Novedades (provisorias), el número de WhatsApp y quién contesta, el contenido del
lead magnet revisado por el estudio, fotos de mejor calidad de Fernanda (Thomas tiene foto nueva desde el 2026-12-11), la dotación real, y la GitHub
OAuth App + variables en Netlify para `/cms`.
