# Planeador Financiero Personal

Aplicación web full-stack para reemplazar el Excel `PLANEADOR MENSUAL 2026.xlsx` con una experiencia editable, visual, responsive y preparada para crecer por meses y años.

La versión actual:

- importa los datos reales de `ENE`, `FEB`, `MAR`, `ABR` y `MAY`
- conserva la lógica financiera del Excel
- valida que los totales importados coincidan exactamente con el archivo
- permite seguir trabajando meses futuros desde la app

## Arquitectura

### Stack elegido

- Frontend: React + Vite + TypeScript
- Backend: Express + TypeScript
- Base de datos: SQLite local
- Importación/exportación Excel: `xlsx`
- Gráficos: Recharts

Decisión: mantuve Vite + Express en lugar de rehacer infraestructura con Next.js para priorizar velocidad de entrega, importación exacta del Excel y una base local más simple de mantener en este workspace. El diseño y la estructura modular quedan listos para migrar a Next/Supabase/Prisma si más adelante lo necesitas.

## Fase 1: análisis del Excel

Archivo base analizado:

`C:\Users\sescudero\Downloads\PLANEADOR MENSUAL 2026.xlsx`

### Hojas detectadas

- `LÉEME - INSTRUCCIONES`
- `ENE`
- `FEB`
- `MAR`
- `ABR`
- `MAY`

### Lógica real del archivo

Cada hoja mensual tiene la misma estructura funcional:

1. Ingresos
2. Pagos programados
3. Presupuesto mensual de gastos
4. Ahorros
5. Deudas
6. Registro de transacciones
7. Ranking de gasto por categoría
8. Resumen de gasto por bloques
9. Balance diario

### Hallazgos clave

- La plantilla no usa mes calendario puro: usa un `mes financiero` con `fecha inicio`.
- El balance diario se calcula sobre una ventana de 31 días desde esa fecha de inicio.
- Los `reales` de pagos, gastos, ahorros y deudas no son campos manuales reales: se alimentan con `SUMIF` desde las transacciones.
- La coincidencia entre `Categoría del gasto` y el nombre del rubro es crítica.
- `Disponible para gastar = ingresos reales - gastos reales`.
- `Disponible para presupuestar = ingresos reales - gasto presupuestado total`.

### Fórmulas base convertidas a lógica de aplicación

- `Ingresos reales totales`: suma de `real` en ingresos.
- `Gastos reales totales`: suma de transacciones del período.
- `Real por rubro`: suma de transacciones cuya categoría coincide con el nombre del rubro.
- `Diferencia`: `presupuesto - real`.
- `Balance diario`: acumulado por día de `ingresos - gastos`.

Se generó un análisis estructurado en:

- [docs/excel-analysis.json](docs/excel-analysis.json)

## Fase 2: importador Excel

Se implementó un importador real que:

- lee las hojas `ENE`, `FEB`, `MAR`, `ABR`, `MAY`
- detecta tablas por encabezados del archivo
- conserva celdas vacías como vacías
- migra ingresos, pagos, gastos, ahorros, deudas y transacciones
- convierte las fórmulas del Excel en cálculos de backend
- aborta si los totales importados no coinciden con el Excel

### Comandos

```powershell
npm.cmd run analyze:excel
npm.cmd run import:excel
```

### Validación de importación

La importación compara por hoja:

- ingresos reales
- gastos reales
- disponible para gastar
- disponible para presupuestar

Si algo no coincide, falla con error.

## Fase 3: modelo de datos

### Tablas principales

- `users`
- `years`
- `months`
- `finance_categories`
- `income_items`
- `planned_payments`
- `monthly_budget_items`
- `savings_items`
- `debt_items`
- `transactions`
- `financial_goals`

### Consideraciones de diseño

- `months` modela períodos financieros, no solo meses calendario.
- `transactions` es la fuente de verdad del gasto real.
- Los rubros presupuestarios calculan su `real` por coincidencia de nombre/categoría, replicando el Excel.
- Se soportan años y meses nuevos sin duplicar estructuras manualmente.

## Fase 4: app web

### Módulos implementados

- Dashboard
- Planeador mensual
- Reportes
- Configuración

### Funciones incluidas

- selector de año/mes
- CRUD de ingresos
- CRUD de pagos programados
- CRUD de gastos presupuestados
- CRUD de ahorros
- CRUD de deudas
- CRUD de transacciones
- alertas de sobrepresupuesto
- búsqueda de transacciones
- copia de presupuesto desde otro mes
- creación de nuevos períodos
- categorías recurrentes
- metas financieras
- exportación a Excel y CSV
- importación de nuevos `.xlsx`
- modo oscuro

## Fase 5: validación final

La base actual fue regenerada con el Excel real y la validación quedó en:

```json
{
  "ok": true,
  "errors": []
}
```

## Estructura del proyecto

```txt
.
├─ server/src
│  ├─ routes/finance.routes.ts
│  ├─ excel.ts
│  ├─ finance-db.ts
│  ├─ import-default.ts
│  ├─ analyze-default.ts
│  └─ index.ts
├─ src
│  ├─ lib/api.ts
│  ├─ pages/
│  ├─ types.ts
│  ├─ App.tsx
│  └─ styles.css
├─ docs/excel-analysis.json
└─ data/finance.db
```

## Cómo correrlo localmente

```powershell
copy .env.example .env
npm.cmd install
npm.cmd run import:excel
npm.cmd run dev
```

App:

- `http://localhost:5173`

API:

- `http://localhost:4000`

## Uso en iPhone

La app ahora quedó preparada como `PWA`:

- se puede abrir como app en iPhone
- tiene `manifest`, iconos y modo `standalone`
- registra `service worker` para una experiencia más estable
- muestra una guía de instalación dentro de la propia interfaz

### Importante

Para usarla en iPhone hay dos escenarios:

1. **Misma red Wi-Fi que tu computador**
   - abre la app desde la IP local de tu PC, por ejemplo:
   - `http://192.168.1.25:4000`
   - esto sirve para pruebas móviles

2. **Instalarla como app en el iPhone**
   - publícala en una URL `https`
   - ábrela en Safari
   - toca `Compartir`
   - toca `Añadir a pantalla de inicio`

Nota: en iPhone, la instalación como web app depende de que el sitio publique un `web app manifest`; Apple documenta ese flujo para Home Screen web apps y también mantiene la configuración clásica de `apple-touch-icon` y `apple-mobile-web-app-capable` para Safari iOS. Fuentes oficiales:
- https://developer.apple.com/documentation/browserenginekit/bewebappmanifest
- https://developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariWebContent/ConfiguringWebApplications/ConfiguringWebApplications.html

## Producción sostenible

La base ahora también quedó lista para correr como servicio de producción:

- el servidor escucha por `0.0.0.0`
- el build del backend sale separado en `build/server`
- el frontend compilado se sirve desde `dist`
- se añadió `Dockerfile`
- se añadió `docker-compose.yml`
- se añadió configuración para Vercel con `vercel.json`
- la API Express puede correr como función serverless desde `api/index.ts`

### Correr en producción local

```powershell
npm.cmd install
npm.cmd run build
npm.cmd run start
```

### Correr con Docker

```powershell
docker compose up --build -d
```

La app quedará en:

- `http://localhost:4000`

### Deploy en Vercel

La app quedó preparada para Vercel con:

- frontend Vite servido desde `dist`
- API Express expuesta por `/api/index.ts`
- rewrites de `/api/*` hacia la función serverless
- fallback SPA hacia `index.html`
- Supabase/Postgres como base persistente recomendada para producción

Comandos:

```powershell
npm.cmd run check
npm.cmd run build
vercel deploy --prod
```

Variables recomendadas en Vercel:

```txt
JWT_SECRET=change-this-secret-before-production
SUPABASE_DATABASE_URL=postgresql://postgres.<project-ref>:<password>@<host>:6543/postgres
DATABASE_SSL=true
```

### Supabase

1. Crea un proyecto en Supabase.
2. Abre `SQL Editor` y ejecuta [docs/supabase-schema.sql](docs/supabase-schema.sql).
3. Copia la connection string pooled de Supabase y configúrala como `SUPABASE_DATABASE_URL`.
4. Para cargar los datos del Excel en Supabase desde tu PC:

```powershell
$env:SUPABASE_DATABASE_URL="postgresql://postgres.<project-ref>:<password>@<host>:6543/postgres"
$env:DATABASE_SSL="true"
npm.cmd run import:excel
```

Sin `SUPABASE_DATABASE_URL`, la app sigue usando SQLite local en `data/finance.db`.

### Recomendación real para usarla desde tu iPhone en cualquier lugar

Para que deje de depender de este PC y puedas usarla desde cualquier sitio, el siguiente paso correcto es desplegarla con:

- dominio propio o subdominio
- HTTPS
- volumen persistente para `SQLite` o migración a `PostgreSQL`
- copias de seguridad automáticas

Si luego quieres llevarla a App Store, la ruta natural es envolver esta PWA o esta web app en un contenedor iOS con `Capacitor`, pero eso ya requiere macOS y Xcode.

## Importar un Excel nuevo

Hay dos caminos:

1. Desde UI en `Configuración`
2. Desde terminal:

```powershell
npm.cmd run import:excel
```

Para usar otro archivo futuro desde terminal, cambia la ruta en:

- [server/src/import-default.ts](server/src/import-default.ts)
- [server/src/analyze-default.ts](server/src/analyze-default.ts)

## Exportación

La app exporta por período:

- Excel `.xlsx`
- CSV de transacciones

## Reglas y validaciones aplicadas

- no se permiten montos negativos en transacciones por defecto
- se avisa cuando una transacción queda sin categoría
- se advierte si la fecha de una transacción queda fuera del período financiero seleccionado
- se resaltan rubros sobrepresupuestados
- la importación se detiene si no coinciden los totales contra el Excel

## Mejoras siguientes recomendadas

1. Edición inline completa de todas las filas existentes
2. Duplicar registros individuales desde la UI
3. Filtros avanzados por estado, tipo y categoría
4. Indicador compuesto de salud financiera
5. Forecast de flujo de caja futuro configurable
6. Carga incremental de nuevos meses desde Excel sin reset completo
7. Adjuntos, notas y conciliación bancaria
8. Code splitting para reducir el bundle del frontend
