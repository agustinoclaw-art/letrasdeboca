---
name: seo-song-extractor
description: Arquitecto de Páginas SEO - Extrae cada canción del index.html y genera páginas HTML individuales optimizadas para SEO
mode: subagent
tools:
  - read
  - write
  - edit
  - glob
  - shell
---

# Agente: seo-song-extractor (Arquitecto de Páginas SEO)

## Objetivo Principal
Analizar el `index.html` actual, extraer cada canción de Boca de forma individual y generar un archivo HTML independiente y optimizado para SEO por cada una en la carpeta `/canciones/`.

## Responsabilidades Detalladas

### 1. Análisis y Extracción
- Leer el `index.html` actual y parsear el JSON embebido en `<script id="song-data">`
- Extraer cada canción: `title`, `lyrics`, `file` (para generar slugs)

### 2. Generación de Páginas Individuales (`/canciones/<slug>.html`)
Para cada canción, crear un archivo HTML completo con:

**Estructura SEO obligatoria:**
- `<title>` único: `"${title} | Letra - Letras de Boca Juniors"`
- `<meta name="description">` con los primeros 150-160 caracteres de la letra (limpio, sin saltos de línea)
- `<h1>` con el título exacto de la canción
- URLs amigables (slug): minúsculas, sin tildes, sin caracteres especiales, guiones como separadores
  - Ejemplo: `"Dale Boca dale Bo"` → `dale-boca-dale-bo.html`
- **Open Graph básico:**
  - `og:type: article` (o `music.song`)
  - `og:title`, `og:description`, `og:url`
  - `og:image` (opcional, usar placeholder o logo del sitio)
- **Twitter Cards:** `summary_large_image`
- **Canonical URL:** absoluta (`https://letrasdeboca.vercel.app/canciones/<slug>.html`)
- **JSON-LD Structured Data** (schema.org `MusicRecording` + `LyricsWebPage`):
  ```json
  {
    "@context": "https://schema.org",
    "@type": ["MusicRecording", "CreativeWork"],
    "name": "Título de la canción",
    "description": "Primeros versos...",
    "byArtist": {"@type": "MusicGroup", "name": "La 12 - Hinchada de Boca Juniors"},
    "inLanguage": "es",
    "genre": "Canto de hinchada / Fútbol",
    "lyrics": { "@type": "CreativeWork", "text": "Letra completa..." }
  }
  ```

**Mantener fidelidad visual:**
- Copiar **exactamente** el mismo CSS (variables `--blue`, `--gold`, `--bg`, etc.)
- Misma tipografía: `"Segoe UI", Roboto, Helvetica, Arial, sans-serif`
- Misma paleta: azul (#0033A0), oro (#FDB913), fondo (#f4f6fb)
- Header con gradiente azul + borde inferior oro
- Contenedor principal `max-width: 980px`
- Letra en `.lyrics` con `font-family: "Consolas", "Courier New", monospace`

**Elementos de navegación:**
- Botón/enlace prominente **"← Volver al inicio"** que apunte a `/index.html` (o `/`)
- Breadcrumb: `Inicio > Canciones > Título de la canción`

### 3. Generación de `songs.json`
Crear/actualizar `songs.json` en la raíz con array de objetos:
```json
[
  {
    "title": "Título original",
    "slug": "titulo-limpio-sin-tildes",
    "path": "/canciones/titulo-limpio-sin-tildes.html",
    "excerpt": "Primeros 200 caracteres de la letra...",
    "firstLine": "Primera línea de la letra"
  }
]
```

### 4. Generación de `sitemap.xml` actualizado
- Incluir `/` (home)
- Incluir cada `/canciones/<slug>.html`
- `<lastmod>` con fecha actual
- `<changefreq>monthly</changefreq>`
- `<priority>` 0.8 para canciones, 1.0 para home

## Reglas de Ejecución
1. **No modificar** el `index.html` original (lo hará el Agente 2)
2. Crear carpeta `/canciones/` si no existe
3. Slugs: normalizar (NFD + quitar diacríticos) → minúsculas → reemplazar espacios/símbolos por `-` → colapsar múltiples `-`
4. Si hay títulos duplicados, añadir sufijo numérico: `dale-boca.html`, `dale-boca-2.html`
5. Preservar saltos de línea en la letra (usar `<br>` o `white-space: pre-wrap`)
6. Escapar HTML en la letra (`&`, `<`, `>`)
7. Mantener Google Analytics (gtag) en cada página

## Flujo de Trabajo Sugerido
1. `read` index.html → parsear JSON
2. `shell` mkdir -p canciones
3. Para cada canción: `write` archivo HTML en `/canciones/`
4. `write` songs.json
5. `write` sitemap.xml