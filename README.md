# Bazaar — Backoffice Web

Panel de administración del marketplace **Bazaar**. Permite gestionar usuarios, moderar productos, visualizar órdenes y consultar métricas del sistema.

## Stack

- **React 19** + **TypeScript** + **Vite**
- **MUI v6** (Material UI) — Design System
- **MUI X** — DataGrid, Charts, DatePickers
- **TanStack Query** — Data fetching y cache
- **Zustand** — Estado global (auth, UI)
- **React Hook Form + Zod** — Formularios y validación
- **Fetch nativo** — HTTP client (sin axios)
- **Vitest + Testing Library + MSW** — Testing

## Setup local

```bash
# Instalar dependencias
npm install

# Configurar variables de entorno
cp .env.example .env

# Levantar en desarrollo (http://localhost:3000)
npm run dev
```

## Scripts

| Comando | Acción |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Build de producción |
| `npm run lint` | ESLint (incluye plugin de seguridad) |
| `npm run test` | Tests con Vitest |
| `npm run test:coverage` | Tests + reporte de cobertura (≥70%) |

## Docker

```bash
# Producción
docker-compose up backoffice

# Desarrollo con hot-reload
docker-compose --profile dev up backoffice-dev
```

## Estructura

```
src/
├── components/     # UI reutilizables, layout, feedback
├── config/         # Variables de entorno, query client
├── constants/      # Categorías, estados de orden, rutas
├── hooks/          # Custom hooks (useAuth, useUsers, useProducts...)
├── lib/            # HTTP client (fetchClient)
├── pages/          # Vistas por sección (auth, dashboard, users...)
├── routes/         # Router + rutas protegidas
├── services/       # Capa de comunicación con API
├── stores/         # Estado global (Zustand)
├── styles/         # Theme MUI + CSS global
├── tests/          # Setup de tests + mocks MSW
├── types/          # TypeScript interfaces
└── utils/          # Helpers y utilidades
```
