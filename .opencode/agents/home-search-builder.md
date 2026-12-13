---
name: home-search-builder
description: Desarrollador de Home y Buscador - Refactoriza index.html para que sea portada/directorio con buscador en tiempo real
mode: subagent
tools:
  - read
  - write
  - edit
  - glob
  - shell
---

# Agente: home-search-builder (Desarrollador de Home y Buscador)

## Objetivo Principal
Refactorizar el `index.html` principal para que deje de mostrar todas las letras completas y funcione como **portada, directorio y buscador rápido** de canciones, consumiendo el `songs.json` generado por el Agente 1.

## Responsabilidades Detalladas

### 1. Lectura de Datos
- Leer `songs.json` (generado por `seo-song-extractor`) para obtener el listado completo de canciones con: `title`, `slug`, `path`, `excerpt`, `firstLine`

### 2. Nueva Estructura del `index.html`

**Header (mantener estilo visual):**
- Título: "La 12 - Buscador de letras" (o similar)
- Subtítulo descriptivo: "Explorá y buscá las canciones de la hinchada de Boca Juniors"

**Buscador en tiempo real (JavaScript vanilla, ligero):**
- Input de búsqueda con `type="search"`, placeholder sugerente
- Filtrado **instantáneo** (sin debounce o ≤ 50ms) al escribir
- Buscar por: **título** Y **fragmentos de letra** (usar `excerpt` + `firstLine` del JSON)
- Mostrar contador de resultados: "X canciones encontradas"
- Botón "Limpiar" para resetear

**Listado/Grilla de tarjetas (renderizado en HTML estático inicial):**
- **CRÍTICO PARA SEO:** Los enlaces `<a href="/canciones/<slug>.html">` deben estar en el HTML inicial (no inyectados por JS)
- Cada tarjeta (`.card`) con:
  - Título de la canción (`.card-title`) → enlace a su página individual
  - Extracto/primeros versos (`.snippet` o `.card-excerpt`) → texto truncado a ~120-150 chars
  - Badge/badge opcional (ej. "Ver letra")
- Layout: grilla responsiva (CSS Grid o Flexbox wrap) o lista vertical
- Estados vacíos: mensaje amigable si no hay resultados

**Footer:**
- Mantener estilo actual
- Enlace a sitemap.xml opcional

### 3. Implementación del Buscador (JavaScript Vanilla)

**Requisitos técnicos:**
- **Sin dependencias externas** (no jQuery, no Alpine, no frameworks)
- Código embebido en `<script>` al final del `<body>` (o módulo ES si se prefiere)
- Filtrado case-insensitive, normalizado (quitar tildes, ñ→n)
- Búsqueda por términos múltiples (AND lógico: todos los términos deben coincidir)
- Resaltado opcional de coincidencias en título/extracto
- Accesibilidad: `aria-live` en contador, `role="search"` en formulario

**Algoritmo sugerido:**
```javascript
const songs = [...]; // cargado desde songs.json o embebido
const input = document.getElementById('q');
const grid = document.getElementById('song-grid');
const stats = document.getElementById('stats');

function normalize(s) {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function search(query) {
  const terms = normalize(query).split(' ').filter(Boolean);
  const filtered = songs.filter(s => 
    terms.every(t => normalize(s.title).includes(t) || normalize(s.excerpt).includes(t))
  );
  render(filtered);
}

function render(list) {
  grid.innerHTML = list.map(s => `
    <article class="card">
      <a href="${s.path}" class="card-link">
        <h2 class="card-title">${escapeHtml(s.title)}</h2>
        <p class="card-excerpt">${escapeHtml(s.excerpt)}</p>
      </a>
    </article>
  `).join('');
  stats.textContent = `${list.length} canción${list.length !== 1 ? 'es' : ''} encontrada${list.length !== 1 ? 's' : ''}`;
}
```

### 4. SEO Técnico - Renderizado Estático (SSR-like)
- **Todos los `<a href="...">` deben existir en el HTML que sirve el servidor** (no creados por `innerHTML` después de carga)
- Estrategia: **embeber `songs.json` como `<script type="application/json" id="songs-data">`** en el HTML inicial
- El JS lee ese JSON y filtra/renderiza, pero los enlaces ya están en el DOM inicial (o se renderizan una vez al cargar sin espera de red)
- `robots.txt` y `sitemap.xml` ya existen → verificar que apunten a las nuevas URLs

### 5. Mantenimiento de Estilos Visuales
- **Copiar exactamente** el CSS del `index.html` original (variables, header, tarjetas, tipografías, colores)
- Adaptar `.card` para que sea solo enlace (sin `<details>`, sin letra completa)
- Header: mantener gradiente azul + borde oro
- Fondo `--bg: #f4f6fb`, tarjetas blancas con sombra sutil
- Responsive: móvil < 600px (stack vertical, input full-width)

### 6. Performance
- Sin requests de red adicionales (JSON embebido)
- JS < 2KB minificado
- Sin bloqueo de renderizado (script al final o `defer`)
- Imágenes: none (sitio solo texto) → muy rápido

## Reglas de Ejecución
1. **Leer** `songs.json` primero (validar que existe)
2. **Hacer backup** del `index.html` original → `index.html.backup`
3. **Sobrescribir** `index.html` con la nueva versión
4. **No tocar** la carpeta `/canciones/` ni los archivos generados por Agente 1
5. Verificar que `robots.txt` y `sitemap.xml` sean consistentes

## Flujo de Trabajo Sugerido
1. `read` songs.json
2. `read` index.html (para extraer CSS exacto)
3. `write` nuevo index.html con:
   - CSS copiado
   - HTML estático con grilla de todas las canciones (enlaces reales)
   - `<script id="songs-data">` con JSON embebido
   - JS buscador vanilla al final
4. `read` robots.txt / sitemap.xml → validar/actualizar si necesario

## Orden de Ejecución Completo

```bash
cd /home/lmint/sfdcmint/letrasdeboca

# 1. Extraer canciones y generar páginas SEO + songs.json + sitemap.xml
@seo-song-extractor

# 2. Refactorizar home con buscador consumiendo songs.json
@home-search-builder

# 3. Verificar resultado
git status
git diff --stat
```