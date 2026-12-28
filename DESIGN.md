# El Tablero — Atlas de campaña (experimento Impeccable)

## Diagnóstico
La interfaz previa tenía una buena base funcional y arte de criaturas, pero demasiadas superficies de igual peso, bordes repetidos, y uso uniforme del fondo azul. No distinguía con suficiente claridad las operaciones (reglas, fuentes, combate) de la lectura (fichas, notas, bestiario).

## Dirección visual
**Un atlas de campaña abierto sobre una mesa de operaciones.** El director de juego necesita localizar estados, preparar encuentros y resolver combates rápidamente. No convertirlo en una landing promocional ni ocultar funciones detrás de elementos decorativos.

- Tinta carbón / herramientas: #191A1B, #232522, #30322F.
- Papel / folios y lectura: #EEE3CC, #E5D5B7, #FFF7E6.
- Bronce y cobre: #B99B67; acción principal óxido #9A3C24; selección y estados tranquilos teal #176669 / #8BD4CA.
- Tipografía editorial Lora en títulos, nombres y números destacados; Inter en acciones, formularios y metadatos.
- Firma visual: grabado cartográfico SVG original, acotado a la portada/estado vacío. Retratos reales siguen siendo protagonistas.
- El constructor separa carril de decisiones, folio continuo con presupuesto y criaturas, y ficha contextual. El simulador pone el mapa al centro y deja las acciones en un folio de lectura. El bestiario y las parties conservan su estructura, con lectura sobre papel y separación de contenido, jerarquía y controles.
- Bordes rectos, ritmo de reglas, espacios y columnas. Nada de contenedores llamativos repetidos en cada bloque. Las fichas circulares mantienen su forma.

## Verificación
Contrastes de texto principal, secundario, botón principal y enlaces calculados entre 5.64:1 y 12.82:1 para las combinaciones centrales; foco visible, texto en estados y reducción de movimiento. Breakpoints específicos de 1250, 820 y 500px. Se mantienen los datos, operaciones, motor de batalla, perfiles, fuentes y localStorage. Se validan compilación y pruebas existentes; la revisión visual e interacción de la preview se realiza aparte.

Este experimento es una rama independiente de feat-UI. No modificar main ni cambiar los servicios externos.
