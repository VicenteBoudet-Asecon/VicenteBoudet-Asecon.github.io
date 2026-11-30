Carpeta donde el editor de Novedades (`/cms`) guarda las fotos que se adjuntan a
las notas. Cada archivo queda accesible en `/news-media/<archivo>`, que es lo que
se guarda en el campo `image` del frontmatter de cada nota.

No hay que subir nada acá a mano: se sube solo al adjuntar una foto en el editor.

Las portadas de las notas de actualidad (`guias-de-despacho`, `calendario-ddjj-2027`, `sueldo-minimo-2027`,
`codigos-actividad`, `tecnologia-asecon`) las genera `assets-originales/novedades/generar.mjs`
(ilustraciones propias, sin texto): para cambiarlas se edita ese script, no el JPG.
