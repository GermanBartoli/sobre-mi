<p align="center"><img src="public/media/favicon.png" alt="Sobre mí · Germán Bartoli" width="104" /></p>

<h1 align="center">Sobre mí · Germán Bartoli</h1>

<p align="center"><strong>Mis perfiles, juegos, videos y proyectos desde Villa Allende, Córdoba.</strong></p>

<p align="center">
  <a href="https://github.com/GermanBartoli/sobre-mi/releases"><img src="https://img.shields.io/github/v/release/GermanBartoli/sobre-mi?label=versi%C3%B3n&amp;style=flat-square&amp;color=426448" alt="Última versión publicada" /></a>
  <img src="https://img.shields.io/badge/Proyecto-Astro-426448?style=flat-square" alt="Proyecto · Astro" />
  <img src="https://img.shields.io/badge/Funci%C3%B3n-Perfiles%20y%20juegos-426448?style=flat-square" alt="Función · Perfiles y juegos" />
  <img src="https://img.shields.io/badge/Funci%C3%B3n-Cuaderno%20personal-426448?style=flat-square" alt="Función · Cuaderno personal" />
</p>

<p align="center">
  <a href="#explorar-los-perfiles">Explorar los perfiles</a> ·
  <a href="#cuaderno-personal">Cuaderno personal</a>
</p>

![Guía visual de Sobre mí](docs/readme/portada.svg)

## Explorar los perfiles

Elegí una tarjeta en **Mis perfiles** para abrir su página y recorrer las colecciones. Entre los destacados están AQW, YouTube y Steam.

## Mis velocidades de internet

En [el historial de Speedtest](https://germanbartoli-sobre-mi.pages.dev/velocidades-de-internet/) podés alternar entre descarga y subida, ampliar un período arrastrando y abrir cada medición. Elegí **Todas** en el selector de filas para recorrer el historial completo.

Para actualizarlo, descargá el CSV de [Speedtest](https://www.speedtest.net/results), elegí **Importar CSV** e ingresá la misma clave de edición de Favoritos. Podés importar el archivo completo cada vez. El navegador descarta las direcciones IP y las coordenadas antes de enviar los datos. Las notas se guardan solo en el navegador. Al quitar una prueba, podés deshacer la última baja desde **Importar CSV** en la misma pestaña.

Las pruebas están en la tabla `velocidades_internet` de la base D1 vinculada como `GENERAL`. El esquema se encuentra en [bd/velocidades.sql](bd/velocidades.sql). Para probar el importador y la API con una base temporal, ejecutá `node --test tests/velocidades.test.js` con Node 24 o posterior.

## Cuaderno personal

El [cuaderno personal](https://germanbartoli-sobre-mi.pages.dev/retro/) reúne otra parte del recorrido. También podés visitar el [portfolio de proyectos](https://germanbartoli.pages.dev/).

## Pruebas y cobertura

Usá [Bun 1.5.0](https://bun.com/docs/installation) para las pruebas y conservá npm para los paquetes.

- `npm test` ejecuta las pruebas con Bun, aisladas por archivo. `npm run test:node` ejecuta los mismos casos con Node.js.
- `npm run lint` exige cero errores y advertencias.
- `npm run check` valida los archivos TypeScript de datos y scripts.
- `npm run fmt:check` revisa los archivos JavaScript y TypeScript nuevos o modificados desde `HEAD`. `npm run fmt` aplica el formato a esos archivos completos con finales CRLF.
- `npm run cobertura` exige un 100 % de líneas y funciones en los módulos medidos por Bun y genera `coverage/lcov.info`. Los archivos que no se cargan quedan fuera del cálculo.
- `npm run verificar` ejecuta en paralelo el análisis, los tipos y las pruebas con cobertura. GitHub Actions también verifica el formato antes de publicar.

En una copia nueva sin hooks previos, ejecutá `git config --local core.hooksPath .githooks` una vez. El control previo al commit comprueba el código y el formato de los archivos preparados sin modificar el índice. Si ya usás otros hooks, integrá `.githooks/pre-commit` en tu flujo.
