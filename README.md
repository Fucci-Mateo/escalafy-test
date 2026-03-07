# Reporting Dashboard — Prueba Técnica

Dashboard de reporting multi-canal (Next.js + PostgreSQL): una función de reporting reutilizable que se llama en el servidor para la carga inicial y se expone vía API para el cliente.

## Cómo configurar la base de datos y ejecutar el seed

1. Tené PostgreSQL instalado y creada una base (por ejemplo `escalafy_test`).
2. Copiá `.env.example` a `.env` y configurá `DATABASE_URL` (sin espacios alrededor del `=`):
   ```
   DATABASE_URL=postgresql://usuario:password@localhost:5432/nombre_base
   ```
3. Ejecutá el seed:
   ```bash
   psql -U tu_usuario -d tu_base_de_datos -f database/seed.sql
   ```
   O ejecutá el contenido de `database/seed.sql` desde cualquier cliente conectado a esa base.

## Cómo instalar dependencias e iniciar la aplicación

```bash
npm install
npm run dev
```

Abrí [http://localhost:3000](http://localhost:3000). La página carga datos del reporte en el servidor (últimos 30 días, org 1, métricas por defecto). Desde ahí podés cambiar fechas, organización y métricas; los datos se actualizan vía `GET /api/reporting`.

## Arquitectura y decisiones clave

- **Reporting en un solo lugar**: La lógica vive en `lib/reporting.ts` con la función `getReport({ orgId, startDate, endDate, metrics })`. Esa función devuelve `{ totals, daily }` y no sabe si la llamó un server component o el route handler. Así se cumple que el mismo reporting se use en la carga inicial (server) y en el endpoint.
- **Conexión a la base**: `lib/db.ts` usa el driver `pg` con un pool. No usé ORM; las queries son SQL directo para mantener la prueba simple y el control sobre el rango de fechas.
- **Carga inicial (server-side)**: `app/page.tsx` es un server component que llama `getReport` con fechas por defecto (últimos 30 días) y métricas por defecto. El resultado se pasa como `initialData` al cliente para que la primera pantalla no dependa de un request extra. Si la base falla, se muestra un mensaje de error y el usuario puede cambiar filtros y reintentar vía API.
- **API**: `GET /api/reporting` recibe `orgId`, `startDate`, `endDate` y `metrics` (separados por coma). Valida formato de fechas (YYYY-MM-DD) y que startDate ≤ endDate. Delega en `getReport` y devuelve el JSON.
- **Métricas**: Se aceptan solo las definidas en la consigna (crudas, calculadas y derivadas). Para totales, CPM, AOV y ROAS se recalculan a partir de los agregados (p. ej. total_spend / total_impressions para CPM).
- **UI**: Un solo componente cliente (`DashboardClient`) con controles (fechas, org, checkboxes de métricas), cards de totales y tabla de desglose diario. Si no hay métricas seleccionadas no se llama al API y el botón Actualizar queda deshabilitado. Si no hay datos en el rango se muestra "No hay datos para el rango seleccionado."
