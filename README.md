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
- Consulta del catálogo SRD 2014/2024 con Open5e, fichas reales y retratos cuando la fuente incluye imagen. Token SVG original como fallback.
- Sugerencia de encuentros por XP, edición manual de cantidades, indicadores de presupuesto y guardado local de un encuentro.
- Parties locales editables (sin cuentas); prototipo manual de mapa, iniciativa, posiciones y PV.
- Los controles de ataques, hechizos, control e invocación son categorías visuales. **No** hay todavía un motor automático de combate ni sincronización Foundry.
- No se envían las claves de Gemini/OpenRouter al cliente. En adelante se recomienda una función serverless con variables privadas (sin VITE_) y límites de abuso. Esta rama no implementa esa función ni genera narrativa con IA; el contexto queda como nota.
- La producción sigue en main. Antes de fusionar, implementar y validar el backend de generación IA, las licencias de arte y las reglas, y probar la integración real en Vercel.

Fuentes: [Open5e](https://open5e.com/api-docs/), [SRD](https://dnd.wizards.com/resources/systems-reference-document), [D&D Basic Rules 2024: DM's Toolbox](https://www.dndbeyond.com/sources/dnd/br-2024/dms-toolbox).
El contenido SRD se obtiene vía Open5e; cada ficha identifica la fuente. No se redistribuyen imágenes de manuales comerciales desde mirrors.
