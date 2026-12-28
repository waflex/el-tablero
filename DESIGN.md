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

Impeccable se integra en feat-UI como rama de desarrollo. Main queda reservado a producción.

## Flujo rápido de simulación
El generador define el número y nivel objetivo. El simulador construye una copia de la party seleccionada: conserva fichas reales y completa plazas faltantes con perfiles estimados, sin cambiar ni truncar el cuaderno del usuario. Las estadísticas estimadas escalan por clase y nivel; una edición explícita de PV/CA desactiva la estimación. La selección activa y los perfiles se guardan en localStorage; exportación/importación JSON permite moverlos entre orígenes.
El botón Simular combate inicia ambos bandos. Un diagnóstico de 20 ensayos independientes resume victorias, TPK (todos a 0 PV), desenlaces en dos rondas o menos, rondas y PV. Los resultados son estimaciones de este motor, no garantías del reglamento. Áreas radiales, daño, salvaciones, curación, espacios compartidos y una acción adicional se modelan; concentración, invocaciones, multiataques enemigos no reconocidos, salvaciones de muerte, ubicaciones exactas de conos/líneas y recursos complejos siguen siendo limitaciones importantes.

### Revisión del combate (segunda iteración)
El cuaderno se presenta como «Mis grupos»; nivel colectivo e individual son selectores. Las acciones del grupo quedan arriba, y los controles del combate y el botón de diagnóstico ocupan una barra horizontal junto al mapa, con tooltip accesible y resultados resumidos.
Los perfiles incluyen una preferencia de curación automática por clase (Clérigo 70%, Paladín 50%, Explorador 30%; editable); el motor favorece remates y permite que un aliado a 0 PV vuelva a levantarse con curación, mientras el TPK sigue siendo todos a 0. No simula tiradas de muerte. Los PV estimados siguen la media fija del dado de golpe más Constitución por nivel, y los PV/CA personalizados no se reemplazan.
Se incluyen maniobras de Maestro de Batalla con dados compartidos, ataque furtivo visible y golpes astutos, canalización divina para clérigos, formas de druida simplificadas, y contrahechizo experimental solo frente a acciones identificadas explícitamente como conjuros. No es una implementación completa de las subclases ni del lanzamiento de hechizos de criaturas. Referencia de reglas: https://www.dndbeyond.com/sources/dnd/br-2024/character-classes y https://www.dndbeyond.com/sources/dnd/br-2024/spell-descriptions.
Feywild es un entorno seleccionable; el motor prioriza coincidencias de hábitat, tipo feérico y bosque. El recomendador de cantidad es orientativo, basado en la mezcla actual, presupuesto, cantidad de turnos y daño esperado: no modifica el encuentro. Condiciones y texto libre son notas salvo la detección explícita de Feywild; no alteran tiradas.
