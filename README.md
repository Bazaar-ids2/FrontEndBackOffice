# FrontEndBackOffice

Aplicacion frontend creada con React y Vite.

Este proyecto usa Vite como herramienta de desarrollo y build. Vite ofrece arranque rapido del servidor local, recarga en caliente (HMR) y un proceso de compilacion optimizado para produccion.

## Requisitos

- Node.js 20.19+ o 22.12+ (recomendado: version LTS actual)
- npm 10+

Para validar versiones:

- node -v
- npm -v

## Instalacion

Desde la raiz del proyecto:

- npm install

Este comando instala todas las dependencias definidas en package.json.

## Levantar en desarrollo

Ejecutar:

- npm run dev

Luego abrir la URL que muestra la terminal (por defecto suele ser http://localhost:5173).

Que hace este comando:

- Inicia el dev server de Vite
- Habilita HMR para ver cambios al instante
- Muestra errores de compilacion en consola y en navegador

## Build de produccion

Ejecutar:

- npm run build

Resultado:

- Genera la carpeta dist con archivos estaticos optimizados
- Minifica JS/CSS y aplica optimizaciones para deploy

## Preview del build

Para probar localmente el build ya generado:

- npm run preview

Esto sirve para validar el comportamiento de produccion antes de desplegar.

## Lint

Ejecutar:

- npm run lint

Usa ESLint para detectar problemas de calidad y estilo de codigo.

## Scripts disponibles

- npm run dev: entorno de desarrollo con Vite
- npm run build: compilacion de produccion
- npm run preview: servidor local para probar dist
- npm run lint: analisis estatico con ESLint

## Estructura del proyecto

Estructura principal:

FrontEndBackOffice/
- public/                # Recursos estaticos sin procesar
- src/                   # Codigo fuente de la aplicacion
- src/assets/            # Imagenes, iconos y recursos importados
- src/main.jsx           # Punto de entrada de React
- src/App.jsx            # Componente raiz
- src/index.css          # Estilos globales
- index.html             # Plantilla HTML base
- vite.config.js         # Configuracion de Vite
- eslint.config.js       # Configuracion de ESLint
- package.json           # Scripts y dependencias

## Dependencias principales

Dependencias de runtime:

- react: libreria para construir interfaces
- react-dom: renderizado de React en el DOM

Dependencias de desarrollo:

- vite: servidor de desarrollo y bundler de build
- @vitejs/plugin-react: soporte oficial para React en Vite
- eslint y plugins: reglas de calidad para React y hooks

## Como usa Vite este proyecto

En desarrollo:

- Vite sirve index.html como punto de entrada
- main.jsx monta App en el nodo root
- Las importaciones ESM se resuelven al vuelo
- HMR actualiza solo los modulos cambiados

En produccion:

- Vite procesa src y genera assets en dist
- Se optimizan bundles y recursos estaticos
- El resultado final se puede publicar en cualquier hosting estatico

## Deploy en Cloudflare Pages

Este frontend se despliega en Cloudflare Pages.

Configuracion principal:

- Production branch: main
- Framework preset: React (Vite)
- Build command: npm run build
- Build output directory: dist

Con esta configuracion, cada merge a main dispara un build y deploy automatico de produccion.

Si el frontend consume APIs externas, configurar variables de entorno en Cloudflare Pages
(por ejemplo VITE_API_BASE_URL) y volver a desplegar para aplicar cambios.

Si tu hosting necesita configuracion de rutas SPA, habilita fallback a index.html.
