# Reporting Dashboard — Prueba Técnica

Este proyecto es un **Dashboard de Reporting Multi-Canal** construido con Next.js, diseñado para visualizar métricas publicitarias (Meta Ads, Google Ads) y de ventas (Store) en una aplicación multi-tenant.

---

## 🚀 Para Empezar

### 1. Instalación de Dependencias

Cloná el repositorio y ejecutá el siguiente comando para instalar las dependencias necesarias:

```bash
npm install
```

### 2. Configuración de la Base de Datos

Asegurate de tener PostgreSQL instalado y en ejecución.

1. Creá una base de datos local (por ejemplo, `escalafy_test`).
2. Configura las variables de entorno: crea un archivo `.env` en la raíz del proyecto y añadí tu "Connection String" a la base de datos:
   ```env
   DATABASE_URL="postgres://tu_usuario:tu_password@localhost:5432/tu_base_de_datos"
   ```
3. Ejecutá el script de seed para inyectar todas las tablas y datos necesarios. Hay **dos formas de hacerlo**:

**Opción A: Automática con Node (Recomendada y más fácil)**

```bash
npm run db:seed
```

**Opción B: Manual usando la terminal de PostgreSQL (psql)**

```bash
psql -U tu_usuario -d tu_base_de_datos -f database/seed.sql
```

### 3. Iniciar el Servidor de Desarrollo

Una vez con la base de datos en pie, ejecutá la aplicación en modo desarrollo:

```bash
npm run dev
```

Abri tu navegador en [http://localhost:3000](http://localhost:3000) para interactuar con la aplicación en vivo.

---

## 🏗 Arquitectura y Decisiones Clave

### 1. Agregación en Base de Datos (CTE Series y Joins)

La agregación pesada de los registros de las 3 fuentes de datos se realiza **directamente en PostgreSQL** a través de `drizzle-orm`.

- **Relleno de Gaps de Fechas:** Se utiliza una estructura `WITH date_series AS (SELECT generate_series(...))` para garantizar que el motor devuelva filas contiguas por todos los días del rango solicitado. Si no hubo ventas o impresiones en un día específico, los `LEFT JOIN` a los sub-queries preagrupados devuelven `0` mediante `COALESCE`, previniendo huecos lógicos en la tabla o en el gráfico lineal.

### 2. Arquitectura de Next.js (Server & Client Boundaries)

- **Server-Side Rendering (First Contentful Paint):** La página base (`app/page.tsx`) llama **directamente al Servicio de Reporting** (`fetchReportingData()`) en el servidor para el montaje inicial con los últimos 30 días, evitando un HTTP fetch adicional para el primer renderizado, logrando una carga instantánea y optimizada para SEO.
- **REST API para Interacción del Cliente:** Toda hidratación y re-fetching tras la manipulación de controles por el usuario recae sobre `dashboard-client.tsx`, enviando requests al endpoint `/api/reporting` para recargar porciones sin recargar el DOM completo.

### 3. Sincronización de Filtros mediante URL (con `nuqs`)

Implementé el estado de los filtros (Rango de Fechas y Métricas Seleccionadas) directamente en los Parámetros de Búsqueda (URL Search Params) a traves de la librería `nuqs`.

- **Beneficio:** Permite que el estado sea fácilmente compartible entre múltiples usuarios (copiando y pegando el enlace) y sobrevive sin problemas a un _page-refresh_.
- **Soporte Bilingüe:** El estado del idioma (Español o Inglés) también se administra nativamente por URL (`?lang=en` o `?lang=es`). Los componentes se re-renderizan instantáneamente traduciendo toda la interfaz, el selector de métricas e incluso los Tooltips/Ejes del gráfico mediante un sistema de traducción centralizado, sin parpadeos ni recargas innecesarias de la página.

### 4. Precisión Matemática

Los totales agregados se calculan siempre combinando primero el monto total consumido / vendido de la semana versus las impresiones / compras totales absolutas de la semana antes de someterlas a la división matemática final

### 5. Definición Eficiente de Datos y UI interactiva

- **Base de Datos (Drizzle ORM):** El archivo `lib/db/schema.ts` se estructuró con **Índices Compuestos** (ej. `[account_id, date]`)

- **UI Extra (Recharts):** Integré `recharts` para ofrecer un desglose visual complementario que ayuda a entender tendencias a un simple vistazo.

---
