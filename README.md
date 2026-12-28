# El Tablero — feat-UI
Rama de exploración visual (no fusionada con main). Estética de grimorio, SVG originales, diseño responsive y navegación entre el constructor, bestiario, parties y la mesa de combate.

## Desarrollo
```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm test
pnpm build
```

## Alcance de esta rama
- Consulta del catálogo SRD 2014/2024 con Open5e, fichas reales y retratos Open5e, mirror externo de compatibilidad (XMM/MM) o token SVG original.
- Sugerencia de encuentros por XP, edición manual de cantidades, indicadores de presupuesto y guardado local de un encuentro.
- Parties locales editables (sin cuentas), con perfiles de movimiento, salvación y habilidades configurables; mapa táctico con arrastre y simulación por turnos.
- Motor local para ataques, daño, salvaciones, conjuros simples configurados, curación y control básico. No implementa aún todas las reglas D&D ni sincronización Foundry.
- No se envían las claves de Gemini/OpenRouter al cliente. En adelante se recomienda una función serverless con variables privadas (sin VITE_) y límites de abuso. Esta rama no implementa esa función ni genera narrativa con IA; el contexto queda como nota.
- La producción sigue en main. Antes de fusionar, implementar y validar el backend de generación IA, las licencias de arte y las reglas, y probar la integración real en Vercel.

Fuentes: [Open5e](https://open5e.com/api-docs/), [SRD](https://dnd.wizards.com/resources/systems-reference-document), [D&D Basic Rules 2024: DM's Toolbox](https://www.dndbeyond.com/sources/dnd/br-2024/dms-toolbox).
El contenido SRD se obtiene vía Open5e; cada ficha identifica la fuente. Se conservan enlaces al mirror externo utilizado por main, sin copiar ni alojar las imágenes en este repositorio. Su disponibilidad y permisos de uso deben comprobarse antes de publicar fuera de la rama de pruebas.

### Mapa y tokens
- Una única cuadrícula de 15 × 10 casillas de 50 unidades SVG. El mismo layout define suelo, columnas, posiciones de fichas y clics; no se puede colocar una ficha encima de otra ni sobre un obstáculo. En preparación se pueden arrastrar fichas libremente a casillas válidas; en combate se comprueban rutas, movimiento disponible y alcance.
- El generador interno usa un retrato Open5e cuando viene informado, intenta los enlaces al mirror anterior (XMM/MM) y, si fallan, usa un token SVG original que cambia según familia, identidad y color. Se utiliza exactamente el mismo retrato para fichas, listas y mapa.
- En la ficha de criatura o desde el retrato de la party se puede cargar PNG/JPG/WebP propio o autorizado. Se recorta a 256×256 de forma local y se guarda por identidad en localStorage; no se sube a un servidor. La imagen personalizada tiene prioridad frente a la fuente externa; las tarjetas muestran arte completo y el mapa lo encuadra como token circular.
- La consulta de los 331 registros del SRD 2024 al 28/12/2026 devolvió `illustration: null` en todos ellos; por eso el fallback es importante.

### Consulta de referencias 5e.tools
- En Bestiario, el selector permite elegir Open5e (SRD) o el índice de referencias 5e.tools por libro. El sitio directo no devuelve cabecera CORS; el mirror enlazado desde el proyecto sí. Se solicita un libro al seleccionarlo, se cachean solo las fichas mecánicas normalizadas en memoria y se filtra/pagina localmente.
- Se conserva la procedencia (libro, página cuando consta y enlace a ficha de origen). La ficha interna incorpora CR, PV, CA, velocidad, atributos, salvaciones, habilidades, sentidos, idiomas, resistencias e inmunidades; transforma etiquetas de ataque, CD, dados, condiciones y conjuros en referencias mecánicas, sin copiar el texto narrativo ni las descripciones completas de los manuales. Las entradas con estadísticas incompletas/variables se muestran solo como referencia.
- Las imágenes se enlazan al mirror actual por código de libro; fallback al SVG propio si no están disponibles. El generador local permite Open5e, hasta seis libros de 5e.tools o ambos. Filtra criaturas elegibles según XP, prioriza entornos etiquetados y conserva procedencia. No consulta todos los libros de golpe. Esta integración es experimental y sus permisos de datos/arte deben revisarse antes de publicación pública.


### IA: evaluación y contrato
La rama anterior de producción pedía slugs a Gemini/OpenRouter y los resolvía solo contra Open5e. No garantiza otros libros ni evita IDs inventados; además, las claves VITE_ quedaban en el navegador. feat-UI mantiene la generación local sin llamadas a IA. Para reactivar IA, la función privada debe recibir candidatos ya filtrados por fuentes y presupuesto, usar un proveedor con claves del servidor y control de acceso/cuota, y devolver únicamente [{id, quantity}]. validateEncounterSelection resuelve los IDs contra los datos reales y rechaza cantidades/XP inválidos. No se ha activado ni llamado un proveedor, ni se han cambiado credenciales.


### Simulador táctico
- Preparación: arrastre mediante eventos de puntero (ratón y táctil) o clic en casilla. En combate se limita al turno activo, cuadricula 5 pies incluyendo diagonales, rutas BFS sin cruzar paredes ni esquinas ocupadas, línea de visión simplificada.
- Iniciativa: valor configurado de PJ (o d20 si cero) y d20 + DES para enemigos; turnos, movimiento, una acción, PV, críticos, fallos naturales y registro de dados. Un PJ a 0 PV queda fuera de la simulación; no se resuelven tiradas de muerte.
- Open5e usa ataques estructurados; 5e.tools usa etiquetas mecánicas normalizadas. Solo ataques y salvaciones de objetivo único compatibles se automatizan. Aplica resistencias, inmunidades y vulnerabilidades incondicionales disponibles en datos; las condicionales y los efectos adicionales se dejan al DM. Recarga explícita y usos configurados se respetan.
- Mis parties permite definir hasta ocho habilidades por personaje: ataque, daño con salvación, curación y control básico de un turno; bonos, dados, CD, alcance y usos configurables. Personajes antiguos sin perfil reciben un ataque de ejemplo identificado, no una recreación de su ficha.
- IA de juego (sin LLM): manual, enemigos automáticos o ambos bandos; elige acciones disponibles y objetivos, busca posiciones alcanzables, tira dados, descuenta PV, pasa turnos y detecta ganador. Pausa, siguiente turno manual, ajuste de PV y reinicio. Tope de 50 rondas.
- Modelo simplificado, no simulador RAW completo: sin multiataques compuestos, espacio por tamaño, altura, zonas de efecto, invocaciones, concentración, reacciones, economía de acciones adicionales, descansos ni efectos dependientes de contexto. Los conjuros y capacidades complejas requieren adjudicación del DM.

### Constructor de personaje ligero
- Mis parties → Constructor de personaje: elige clase, subclase y modificadores reales. Hay opciones para las 12 clases básicas y subclases adicionales, con plantillas automatizables trabajadas para un subconjunto. Las demás permiten un perfil personalizado; no se afirma que todas sus mecánicas tengan implementación oficial.
- Añadir habilidades individualmente o el pool sugerido conserva las habilidades personalizadas, CA y PV previos. Los nombres, dados, alcance, usos, recursos y ataques repetidos son editables. Hasta 16 acciones por PJ.
- Los espacios de conjuro y recursos limitados se comparten entre habilidades y se descuentan durante el combate; curación de aliados, autocuración, Esquivar y ataques repetidos al mismo objetivo. Los recursos se reinician al iniciar una simulación y se pueden ajustar al estado real de la partida.
- Las curaciones y hechizos propuestos son de referencia (p. ej., Cure Wounds, Healing Word, Second Wind). Los valores de atributo iniciales son orientativos; no se calculan automáticamente especie, equipo, dotes, CA, PV, conjuros preparados ni todos los rasgos. Acciones adicionales, concentración, reacción, multiobjetivo y efectos complejos siguen siendo simplificaciones/manuales.
- This work includes material from the System Reference Document 5.2.1 (“SRD 5.2.1”) by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode. Simulation templates are adapted and simplified.
