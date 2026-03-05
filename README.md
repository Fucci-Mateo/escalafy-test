# Multi-Channel Reporting Dashboard

Dashboard de reporting para organizaciones multi-canal (Meta Ads, Google Ads, tienda) construido con Next.js App Router.

---

## Setup

### 1. Instalar dependencias

```bash
npm install
```

### 2. Configurar la base de datos

El proyecto requiere PostgreSQL. Creá una base de datos y ejecutá el seed:

```bash
psql -U <usuario> -d <base_de_datos> -f database/seed.sql
```

El seed crea las tablas y carga datos de prueba para 2 organizaciones (Acme Corp y Globex Inc) con ~30 días de datos históricos.

### 3. Variables de entorno

Creá un archivo `.env.local` en la raíz del proyecto:

```env
DATABASE_URL=postgresql://<usuario>:<password>@<host>:<puerto>/<base_de_datos>
```

### 4. Iniciar el servidor

```bash
npm run dev
```

Abrí [http://localhost:3000](http://localhost:3000).

---

## Arquitectura

### Función de reporting — `lib/reporting.ts`

Función server-side `getReportingData({ orgId, startDate, endDate, metrics })` que devuelve `{ totals, daily }`. Es el núcleo del sistema y se reutiliza en dos lugares:

- **`app/page.tsx`** — la llama directamente (sin HTTP) para el render inicial server-side
- **`app/api/reporting/route.ts`** — la expone como endpoint REST para las interacciones client-side

La query SQL usa un **date spine** con `generate_series` para garantizar una fila por cada día del rango, incluso si no hay datos en alguna fuente ese día. Los JOINs a `meta_ads_data`, `google_ads_data` y `store_data` son `LEFT JOIN` con `COALESCE(..., 0)` para los días sin actividad.

Las métricas calculadas (`roas`, `profit`, `meta_cpm`, etc.) se computan en TypeScript sobre los valores crudos de la DB, no en SQL. Los totales de métricas de ratio (ej. ROAS) se calculan desde los totales del período completo, no sumando los valores diarios.

### API — `app/api/reporting/route.ts`

```
GET /api/reporting?orgId=1&startDate=YYYY-MM-DD&endDate=YYYY-MM-DD&metrics=revenue,meta_spend,profit
```

Valida parámetros, llama a `getReportingData` y devuelve JSON. Usa `Response.json()` nativo del App Router.

### UI — `app/page.tsx` + `components/dashboard.tsx`

- **`page.tsx`** es un Server Component que obtiene los datos iniciales directamente (sin fetch HTTP) y los pasa como props al client component. El usuario ve datos en la primera carga.
- **`Dashboard`** (`"use client"`) maneja el estado interactivo: rango de fechas, selección de métricas y fetch al API al presionar Apply.
- **`MetricSelector`** encapsula el árbol de checkboxes agrupados por canal con soporte de estado indeterminado.

### Decisiones clave

| Decisión               | Elección                 | Motivo                                                                 |
| ---------------------- | ------------------------ | ---------------------------------------------------------------------- |
| ORM                    | `pg` raw SQL             | Control total sobre JOINs complejos, sin complicaciones de setup       |
| DB connection          | `Pool`                   | Reutilización de conexiones entre requests en el mismo proceso         |
| Date spine             | `generate_series`        | Garantiza una fila por día sin huecos, en un solo query                |
| Métricas calculadas    | TypeScript               | Más legible y desacoplado de la query SQL                              |
| Totales de ratios      | Desde raw totals         | `ROAS = total_revenue / total_spend`, no suma de ROAS diarios          |
| Boundary server/client | `page.tsx` → `Dashboard` | SSR para carga inicial, interactividad client-side sin duplicar lógica |
