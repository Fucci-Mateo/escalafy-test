# Reporting Dashboard — Prueba Técnica

Dashboard de reporting multi-canal para plataformas e-commerce. Agrega datos de Meta Ads, Google Ads y tienda para calcular métricas de negocio como profit, ROAS, CPM y ticket promedio, por organización y rango de fechas.

---

## Setup

### 1. Instalar dependencias

```bash
npm install
```

### 2. Configurar la base de datos

Creá una base de datos PostgreSQL y ejecutá el seed:

```bash
psql -U tu_usuario -d tu_base_de_datos -f database/seed.sql
```

Esto crea las tablas `organization`, `meta_ads_data`, `google_ads_data` y `store_data`, y carga 30 días de datos para 2 organizaciones de prueba.

### 3. Configurar variables de entorno

Creá el archivo `.env.local` en la raíz del proyecto:

```env
DATABASE_URL=postgresql://tu_usuario:tu_password@localhost:5432/tu_base_de_datos
```

### 4. Iniciar la aplicación

```bash
npm run dev
```

La app estará disponible en [http://localhost:3000](http://localhost:3000).

---

## API

### `GET /api/reporting`

Todos los parámetros son requeridos.

| Parámetro | Tipo | Ejemplo |
|-----------|------|---------|
| `orgId` | number | `1` |
| `startDate` | string YYYY-MM-DD | `2025-01-01` |
| `endDate` | string YYYY-MM-DD | `2025-01-31` |
| `metrics` | string separado por comas | `revenue,profit,roas` |

**Ejemplo de request:**
```
GET /api/reporting?orgId=1&startDate=2025-01-01&endDate=2025-01-31&metrics=revenue,profit,roas
```

**Ejemplo de response:**
```json
{
  "totals": {
    "revenue": 45000.00,
    "profit": 18500.00,
    "roas": 4.44
  },
  "daily": [
    { "date": "2025-01-01", "revenue": 1500.00, "profit": 620.00, "roas": 4.21 },
    { "date": "2025-01-02", "revenue": 1320.00, "profit": 510.00, "roas": 3.98 }
  ]
}
```

**Métricas disponibles:**

| Tipo | Métricas |
|------|----------|
| Crudas | `meta_spend`, `meta_impressions`, `google_spend`, `google_impressions`, `revenue`, `orders`, `fees` |
| Calculadas | `meta_cpm`, `google_cpm`, `average_order_value` |
| Derivadas | `total_spend`, `profit`, `roas` |

---

## Arquitectura y decisiones técnicas

### Estructura por capas

```
page.tsx          → Server component: llama a getReporting() directamente (SSR, sin HTTP)
DashboardClient   → Client component: controles interactivos, fetch al endpoint
route.ts          → GET /api/reporting: parsea params, delega a getReporting()
reporting.ts      → Núcleo de la lógica: validación, queries SQL, cálculo de métricas
db.ts             → Conexión a PostgreSQL (TypeORM, singleton)
entities/         → Entidades TypeORM tipadas por tabla
```

### `getReporting()` como núcleo reutilizable

La función es completamente independiente de la capa HTTP. No conoce `Request` ni `Response`, lo que permite consumirla desde:

- El server component `page.tsx` para la carga inicial SSR (sin round-trip HTTP)
- El endpoint `GET /api/reporting` para actualizaciones client-side
- Tests o jobs programados sin ningún cambio

El endpoint se limita a parsear y validar los query params, y delegar:

```ts
const result = await getReporting({ orgId, startDate, endDate, metrics });
return NextResponse.json(result);
```

### TypeORM con queries nativas

Elegí TypeORM para aprovechar el type safety en el acceso a la base de datos (entidades tipadas) y simplificar operaciones de lookup como obtener la organización por `id`. Para las queries de reporting analítico uso `AppDataSource.query()` con SQL nativo, ya que las queries con CTEs y FULL OUTER JOIN no se expresan bien con un query builder y necesito control total sobre el plan de ejecución.

### CTEs + FULL OUTER JOIN para datos dispersos

Las tres fuentes de datos no garantizan un registro por cada día. Un `INNER JOIN` eliminaría días con datos parciales. La solución usa un `FULL OUTER JOIN` encadenado entre los tres CTEs pre-agregados, con `COALESCE(m.date, g.date, s.date)` para preservar todas las fechas:

```sql
FROM meta_aggregated m
FULL OUTER JOIN google_aggregated g ON m.date = g.date
FULL OUTER JOIN store_aggregated s ON COALESCE(m.date, g.date) = s.date
```

El tercer join usa `COALESCE(m.date, g.date)` para evitar que filas con `m.date = NULL` pierdan el match con `store_aggregated`.

### Métricas de ratio recalculadas desde totales, no sumadas

CPM, ROAS y AOV son ratios: sumar sus valores diarios produce un resultado matemáticamente incorrecto (promedio de promedios). Los totales del período se calculan dividiendo las sumas de las métricas base:

```ts
totals.roas = totals.total_spend > 0 ? totals.revenue / totals.total_spend : 0;
totals.meta_cpm = totals.meta_impressions > 0
  ? (totals.meta_spend / totals.meta_impressions) * 1000 : 0;
```

### Validación con Zod

El schema centraliza la validación de entrada con coerción de tipos (`z.coerce.number()` para `orgId`), validación de formato de fecha y un `.refine()` que garantiza `startDate <= endDate`. Esto aplica tanto al endpoint como a cualquier llamada directa a `getReporting()`.

### Redondeo financiero

Todos los valores de salida se redondean a 2 decimales usando corrección por epsilon para evitar errores de representación en punto flotante:

```ts
Math.round((val + Number.EPSILON) * 100) / 100
```