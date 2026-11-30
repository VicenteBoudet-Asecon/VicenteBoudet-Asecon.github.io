Carpeta donde el editor de Novedades (`/cms`) guarda las fotos que se adjuntan a
las notas. Cada archivo queda accesible en `/news-media/<archivo>`, que es lo que
se guarda en el campo `image` del frontmatter de cada nota.

No hay que subir nada acá a mano: se sube solo al adjuntar una foto en el editor.

Las portadas de las notas de actualidad (`guias-de-despacho`, `calendario-ddjj-2027`, `sueldo-minimo-2027`,
`codigos-actividad`, `tecnologia-asecon`) y el banner de la página (`banner-novedades.webp`) son fotos
libres de Pexels, recortadas y entonadas con `assets-originales/novedades/fotos.mjs` (créditos y
enlaces en `assets-originales/novedades/CREDITOS.md`). Para cambiarlas se reemplaza el original y se
vuelve a correr el script, no se edita el JPG.
