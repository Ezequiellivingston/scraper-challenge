# Scraper OEFA - Repositorio Digital

Scraper en TypeScript para extraer resoluciones del Tribunal de Fiscalización Ambiental del [OEFA](https://publico.oefa.gob.pe/repdig/consulta/consultaTfa.xhtml). Navega paginación AJAX (PrimeFaces/JSF), extrae metadatos de documentos y descarga archivos PDF.

## Requisitos

- Node.js >= 18
- npm

## Instalación

```bash
npm install
```

## Configuración

Edita el archivo `.env`:

```env
BASE_URL=https://publico.oefa.gob.pe/repdig/consulta/consultaTfa.xhtml
REQUEST_DELAY_MS=1000
MAX_RETRIES=5
BACKOFF_BASE_MS=2000
DOWNLOAD_PDFS=true
MAX_PDFS=20
```

| Variable | Descripción | Default |
|---|---|---|
| `BASE_URL` | URL del sitio a scrapear | _(requerido)_ |
| `REQUEST_DELAY_MS` | Delay entre requests (ms) | `1000` |
| `MAX_RETRIES` | Reintentos máximos por descarga | `5` |
| `BACKOFF_BASE_MS` | Base del backoff exponencial (ms) | `2000` |
| `DOWNLOAD_PDFS` | Descargar PDFs (`true`/`false`) | `true` |
| `MAX_PDFS` | Cantidad máxima de PDFs a descargar | `20` |

## Uso

```bash
npm run dev
```

Al ejecutar, el script solicita los filtros de búsqueda (opcionales):

```
=== Filtros de busqueda (dejar vacio para omitir) ===

  Numero de expediente: _
  Administrado: _
  Unidad fiscalizable: _
  Sector:
    (1) MINERIA
    (2) ELECTRICIDAD
    (3) HIDROCARBUROS
    (8) PESQUERIA
    (9) INDUSTRIA
  Seleccione sector [1-9]: _
  Nro. Resolucion de Apelacion: _
```

Dejar todos los campos vacíos para obtener todos los documentos.

## Scripts

| Comando | Descripción |
|---|---|
| `npm run dev` | Ejecutar en modo desarrollo |
| `npm run build` | Compilar TypeScript |
| `npm start` | Ejecutar versión compilada |
| `npm run typecheck` | Verificar tipos sin compilar |

## Estructura del Proyecto

```
src/
├── config/env.ts              # Variables de entorno tipadas
├── client/HttpClient.ts       # Wrapper de Axios con manejo de cookies
├── services/
│   ├── SearchService.ts       # Orquestación de scraping + paginación
│   └── PdfDownloader.ts       # Descarga de PDFs con retry
├── parsers/
│   ├── SearchParser.ts        # Parsing de respuestas PrimeFaces/HTML
│   └── DetailParser.ts        # Parsing de páginas de detalle
├── storage/JsonRepository.ts  # Persistencia en JSON
├── retry/Retry.ts             # Backoff exponencial reutilizable
├── logger/Logger.ts           # Logging a consola + archivo
├── models/Document.ts         # Interfaces (Document, SearchFilters, etc.)
├── utils/
│   ├── prompt.ts              # Input interactivo del usuario
│   ├── delay.ts               # Utilidad de espera
│   ├── filename.ts            # Sanitización de nombres de archivo
│   └── constants.ts           # Constantes del proyecto
└── index.ts                   # Punto de entrada
```

## Arquitectura

```
Usuario (filtros)
       │
       ▼
    index.ts
       │
       ▼
 SearchService ──► HttpClient ──► OEFA (PrimeFaces AJAX)
       │
       ▼
 SearchParser ──► Document[]
       │
       ├──► JsonRepository ──► data/documents.json
       │
       ▼
 PdfDownloader ──► Retry ──► HttpClient ──► PDF files
       │
       └──► JsonRepository ──► data/failed.json
```

## Flujo de Scraping

1. **GET** página inicial → extrae `ViewState` y `jsessionid`
2. **POST** formulario de búsqueda (AJAX PrimeFaces) → extrae documentos de la primera página
3. **POST** paginación (AJAX) → recorre todas las páginas restantes
4. **Guarda** documentos en `data/documents.json`
5. **Descarga** PDFs con retry y backoff exponencial
6. **Registra** descargas fallidas en `data/failed.json`

## Archivos Generados

```
data/
├── documents.json    # Metadatos de todos los documentos extraídos
└── failed.json       # Documentos que fallaron al descargar

pdfs/                 # Archivos PDF descargados

logs/                 # Logs con timestamp
```

## Modelo de Datos

```typescript
interface Document {
  id: string;
  title?: string;
  expediente?: string;          // Número de expediente
  administrado?: string;        // Nombre del administrado
  unidadFiscalizable?: string;  // Unidad fiscalizable
  sector?: string;              // Sector (MINERIA, ELECTRICIDAD, etc.)
  resolucionApelacion?: string; // Nro. Resolución de Apelación
  court?: string;               // Tribunal de Fiscalización Ambiental
  pdfUrl?: string;
  downloadParams?: { rowIndex: number; paramUuid: string };
}
```

## Estrategia de Reintentos

| Intento | Espera |
|---------|--------|
| 1 | 2s |
| 2 | 4s |
| 3 | 8s |
| 4 | 16s |
| 5 | 32s |

El scraper **nunca se detiene** por un solo documento fallido. Los errores se registran en `failed.json` y la ejecución continúa.
