# Plano a pieza

Dibujo mecánico 2D que se levanta a 3D, en el navegador y sin instalar nada.

- Desde alzado, planta y perfil alineados, por extrusión o por revolución
- Pieza 3D independiente: el plano solo da esbozos para extruir o revolucionar, también sobre una cara del 3D; o unida al plano, si se prefiere
- Cálculo por elementos finitos de la pieza en el propio navegador: tensiones, deformación y frecuencias propias, con apoyos y cargas puestos sobre sus caras y secciones para ver las tensiones de dentro
- Acuerdos y chaflanes en las aristas del 3D, también en el encuentro de dos cilindros; los empalmes dibujados ahí los coge el 3D
- Pieza 3D por esbozos: planos de referencia o caras planas, referencias tomadas del 3D, cotas que mandan y extrusiones o revoluciones encadenadas
- Símbolos de soldadura UNE-EN ISO 2553 y cordones en sección
- Cotas que mandan: al cambiar una medida se mueve el dibujo y el 3D
- Proyección entre vistas: fija la línea discontinua con Mayús y engancha otro punto
- Las vistas reconocidas quedan fijas, y se puede elegir a mano cuál es cada una
- Vistas en corte total, medio o quebrado (siguiendo una línea por agujeros a distintas alturas), sacadas del sólido, con control de líneas ocultas
- Bloques: carga un DXF o parte del dibujo como un solo objeto, con escala, giro y punto de inserción
- Medidas vinculadas: al dibujar se para en diámetros y longitudes que ya existen
- Cotas que se alinean entre sí al colocarlas
- Taladros pasantes o ciegos, con punta de 120°
- Agujeros pasantes con su propio diámetro y rosca de cualquier métrica mayor hasta la profundidad que se quiera
- Roscas métricas ISO en agujeros y ejes, con símbolo en el plano y hélice en 3D
- Masa, centro de gravedad e inercias
- Abre DXF y proyectos `.json`; guarda proyecto, PDF a escala, DXF, SVG, PNG, STL y STEP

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
| `taladro.js` | Taladros ciegos |
| `rosca.js` | Roscas métricas: medidas, símbolo y hélice |
| `medidas.js` | Recoloca la geometría al cambiar una cota |
| `corte.js` | Cortes y vistas redibujadas desde el 3D |
| `bloques.js` | Bloques |
| `vinculos.js` | Medidas iguales y vinculadas |
| `app.js`, `ordenes.js` | Lienzo, paneles y órdenes de dibujo |
| `vista3d.js` | Visor 3D, operaciones y masas |
| `pieza.js` | Pieza independiente del plano: esbozos y operaciones |
| `fem.js` | Pestaña Cálculo: material, apoyos, cargas y resultados |
| `fem_trab.js` | Mallado, cargas y resolución, en segundo plano |
| `fem_nucleo.js` | Resolvedor compilado a WebAssembly; su código está en `fem/fem.cpp` |
| `fem_malla.js` | Mallador fTetWild compilado a WebAssembly |
| `soldadura.js` | Símbolos de soldadura y cordones |
| `esbozo.js` | Planos de referencia y esbozos de la pieza |
| `restric.js` | Motor de cotas y restricciones del esbozo |
| `acuerdos.js` | Acuerdos y chaflanes de la pieza |
| `ficheros.js` | Lectura y escritura de ficheros |
| `paso.js`, `occ.js` | Exportación a STEP; `occ.js` solo se carga al usarla |
| `ejemplos.js`, `inicio.js` | Piezas de ejemplo y arranque |

Usa three.js (MIT), Manifold (Apache 2.0) y OpenCASCADE (LGPL 2.1, compilación replicad-opencascadejs); sus licencias están en `licencias/`.
