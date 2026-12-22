# Plano a pieza

Dibujo mecánico 2D que se levanta a 3D, en el navegador y sin instalar nada.

- Desde alzado, planta y perfil alineados, por extrusión o por revolución
- Masa, centro de gravedad e inercias
- Abre DXF y proyectos `.json`; guarda proyecto, PDF a escala, DXF, SVG, PNG y STL

## Ponerlo en marcha en GitHub Pages

1. Sube a la raíz del repositorio todo el contenido de esta carpeta.
2. En **Settings → Pages**, elige **Deploy from a branch**, rama `main`, carpeta `/ (root)`, y guarda.
3. A los pocos minutos estará en `https://oscarvib.github.io/plano-a-pieza/`.
4. Para instalarlo, abre esa dirección en Chrome y pulsa el icono de instalar de la barra de direcciones.

También funciona abriendo `index.html` con doble clic, aunque así no se puede instalar.

## Ficheros

| Fichero | Contenido |
| --- | --- |
| `geo.js` | Geometría 2D, regiones cerradas y cotas |
| `solido.js` | Interpretación de las vistas y construcción del sólido |
| `app.js`, `ordenes.js` | Lienzo, paneles y órdenes de dibujo |
| `vista3d.js` | Visor 3D, operaciones y masas |
| `ficheros.js` | Lectura y escritura de ficheros |
| `ejemplos.js`, `inicio.js` | Piezas de ejemplo y arranque |

Usa three.js (MIT) y Manifold (Apache 2.0); sus licencias están en `licencias/`.
