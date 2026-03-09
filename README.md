# Dashboard de Reportes - Prueba Escalafy

Panel de reportes que consolida datos de tienda, Meta Ads y Google Ads en una sola vista, con métricas calculadas y filtros por organización, fechas y métricas.

---

## 1. Configuración de la base de datos

El proyecto usa **PostgreSQL** como base de datos y **Prisma** como ORM.

### 1.1 Variable de entorno

Crea un archivo `.env` en la raíz del proyecto con la siguiente variable:

```env
DATABASE_URL="postgresql://username:password@localhost:5432/db_name"
```

Ejemplo local:

```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/escalafy"
```

### 1.2 Generar el cliente de Prisma

```bash
npx prisma generate
```

### 1.3 Cargar los datos de prueba (seed)

El archivo `database/seed.sql` contiene las organizaciones y todos los datos de prueba. Ejecútalo directamente con `psql`:

```bash
psql -U username -d db_name -f database/seed.sql
```

### 1.4 Comandos útiles de Prisma

| Comando | Descripción |
|---|---|
| `npx prisma generate` | Genera el cliente de Prisma |
| `npx prisma studio` | Abre una interfaz web para explorar y editar la base de datos en tiempo real |
| `npx prisma db pull` | Sincroniza el schema con la base de datos existente |

---

## 2. Instalación y ejecución

```bash
# Instalar dependencias
npm install

# Iniciar el servidor de desarrollo
npm run dev
```

La aplicación estará disponible en [http://localhost:3000](http://localhost:3000).

---

## 3. Arquitectura y decisiones clave

### Estructura general

```
app/
  page.tsx              # Página principal (Server Component)
  api/reporting/route.ts  # API route: valida parámetros y llama a getReport
lib/
  reporting.ts          # Lógica de negocio: consultas a DB y cálculo de métricas
  api.ts                # fetchReport: función cliente que llama a /api/reports
components/
  report-dashboard.tsx  # Componente principal (Client Component)
```

### SSR + fetching del lado del cliente

`app/page.tsx` es un **Server Component**. En el primer render:

1. Lee los parámetros de la URL (`orgId`, `startDate`, `endDate`, `metrics`).
2. Llama directamente a `getReport()` (sin pasar por HTTP) para obtener el reporte inicial.
3. Pasa el resultado como `initialReport` al componente cliente `ReportDashboard`.

Esto garantiza que la página se sirve con datos reales desde el primer request, sin ningún estado de carga visible al usuario.

### Fetching con TanStack Query

`ReportDashboard` es un **Client Component** que maneja los filtros. Cuando el usuario cambia una organización, fecha o métrica:

1. El filtro se escribe en los **search params de la URL** (via `useSearchParams` + `useRouter.replace`), lo que hace que los filtros sean compartibles y persistentes en el historial del navegador.
2. `useQuery` de **TanStack Query** detecta el cambio en el `queryKey` (que incluye todos los filtros) y dispara automáticamente un nuevo fetch a `/api/reports`.

**Por qué TanStack Query:**

- **Deduplicación**: si el mismo query se dispara varias veces simultáneamente, TanStack Query solo hace una petición.
- **`placeholderData: keepPreviousData`**: mientras llega la nueva respuesta, se siguen mostrando los datos anteriores en lugar de un estado vacío o de carga total.
- **Cache automático**: si el usuario vuelve a un filtro ya visto, la respuesta se sirve desde caché de forma instantánea.
- **Manejo de errores y estados de carga centralizados** (`isFetching`, `isError`)

### La función `getReport`

`lib/reporting.ts` contiene `getReport`, que centraliza toda la lógica de agregación:

- Recibe `orgId`, rango de fechas y lista de métricas solicitadas.
- **Expande dependencias**: si se pide `profit`, agrega automáticamente `revenue`, `fees`, `meta_spend` y `google_spend` a las consultas, aunque el usuario no los haya seleccionado explícitamente. Lo mismo aplica para `meta_cpm`, `google_cpm`, `average_order_value` y `roas`.
- **Queries en paralelo con agregación en PostgreSQL**: las tres fuentes de datos (`store_data`, `meta_ads_data`, `google_ads_data`) se consultan simultáneamente con `Promise.all`. Cada query usa `GROUP BY date + SUM` a nivel de base de datos, por lo que PostgreSQL devuelve solo una fila por fecha en lugar de todas las filas individuales.
- Fusiona los resultados en un `Map` por fecha y calcula las métricas derivadas por día.
- **Persistencia de filtros en URL (Client Component)**: los filtros de organización, fechas y métricas se reflejan en los parámetros de la URL. Esto permite:
  - Mantener el estado de la UI al refrescar la página.
  - Compartir enlaces que reproduzcan exactamente el mismo reporte.
  - Manejar casos de “todas las métricas desmarcadas” con un parámetro especial (`metricsCleared`) para indicar que no se seleccionó ninguna métrica.
  

---

## 4. Probar la API de reportes

La aplicación expone un endpoint para obtener los reportes de métricas por organización y rango de fechas.  
Se puede probar directamente en el navegador o en Postman.

O directamente usando este link (si la app está corriendo localmente):

[Probar endpoint](http://localhost:3000/api/reporting?orgId=2&startDate=2026-02-08&endDate=2026-02-14&metrics=revenue&metrics=orders&metrics=google_spend&metrics=google_impressions&metrics=fees&metrics=average_order_value&metrics=google_cpm&metrics=profit&metrics=meta_spend&metrics=meta_impressions&metrics=roas)

## Stack y librerías principales

| Tecnología | Uso |
|---|---|
| Next.js (App Router) | API routes, Server Components y Client Components. |
| TypeScript | tipado seguro en frontend y backend. |
| Prisma + PostgreSQL | ORM y base de datos relacional para consultas y agregaciones. |
| TanStack Query | fetching, caching y deduplicación de requests en el cliente. |
| shadcn/ui | librería de componentes UI. |
