const fs = require('fs');
const path = require('path');

const projectDir = __dirname;
const indexPath = path.join(projectDir, 'index.html');
const cancionesDir = path.join(projectDir, 'canciones');

// Read songs.json (if exists) or extract from index.html
let songs;
const songsJsonPath = path.join(projectDir, 'songs.json');
if (fs.existsSync(songsJsonPath)) {
  // If songs.json exists, we need to read the original index.html to get the full lyrics
  // For now, let's check if there's a letras directory with original data
  console.log('Looking for song lyrics data...');
  const letrasDir = path.join(projectDir, 'letras');
  if (fs.existsSync(letrasDir)) {
    const files = fs.readdirSync(letrasDir);
    songs = files.map(file => {
      const content = fs.readFileSync(path.join(letrasDir, file), 'utf-8');
      const lines = content.split('\n');
      const title = lines[0].trim();
      const lyrics = lines.slice(1).join('\n').trim();
      return { title, lyrics };
    });
  } else {
    console.error('No se encontró el directorio letras/ con las canciones');
    process.exit(1);
  }
} else {
  // Try to read from index.html
  const indexHtml = fs.readFileSync(indexPath, 'utf-8');
  const match = indexHtml.match(/<script id="song-data" type="application\/json">([\s\S]*?)<\/script>/);
  if (!match) {
    console.error('No se encontró el script#song-data');
    process.exit(1);
  }
  songs = JSON.parse(match[1]);
}
console.log(`Encontradas ${songs.length} canciones`);

// Create canciones directory
if (!fs.existsSync(cancionesDir)) {
  fs.mkdirSync(cancionesDir, { recursive: true });
  console.log('Creada carpeta canciones/');
}

// CSS del original (extraído del index.html)
const css = `
  :root {
    --blue: #0033A0;
    --blue-dark: #001f6b;
    --gold: #FDB913;
    --bg: #f4f6fb;
    --card: #ffffff;
    --text: #1a1a2e;
    --muted: #5a6275;
    --border: #d9deea;
    --highlight: #fff3b0;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    font-family: "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    background: var(--bg);
    color: var(--text);
    line-height: 1.5;
  }
  header {
    background: linear-gradient(135deg, var(--blue), var(--blue-dark));
    color: #fff;
    padding: 2rem 1.25rem 2.5rem;
    text-align: center;
    border-bottom: 6px solid var(--gold);
  }
  header h1 { margin: 0 0 .25rem; font-size: 1.9rem; }
  header p { margin: 0; opacity: .9; font-size: .95rem; }
  main { max-width: 980px; margin: 0 auto; padding: 1.5rem 1rem 3rem; }
  .back-link {
    display: inline-block;
    margin-bottom: 1.5rem;
    padding: .75rem 1.5rem;
    background: var(--blue);
    color: #fff;
    text-decoration: none;
    border-radius: 8px;
    font-weight: 600;
    transition: background .15s;
  }
  .back-link:hover { background: var(--blue-dark); }
  .breadcrumb {
    font-size: .85rem;
    color: var(--muted);
    margin-bottom: 1rem;
  }
  .breadcrumb a { color: var(--blue); text-decoration: none; }
  .breadcrumb a:hover { text-decoration: underline; }
  .song-title { font-size: 2rem; color: var(--blue); margin: 0 0 .5rem; }
  .song-meta { color: var(--muted); font-size: .9rem; margin-bottom: 1.5rem; }
  .lyrics {
    background: var(--card);
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 1.5rem;
    white-space: pre-wrap;
    font-family: "Consolas", "Courier New", monospace;
    font-size: .95rem;
    line-height: 1.65;
    overflow-x: auto;
  }
  footer { text-align: center; color: var(--muted); font-size: .8rem; padding: 2rem 1rem; }
  @media (max-width: 600px) {
    header h1 { font-size: 1.5rem; }
    .song-title { font-size: 1.5rem; }
  }
`;

// Función para generar slug
function generateSlug(title, existingSlugs) {
  let slug = title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // quitar diacríticos
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '') // solo alfanuméricos, espacios, guiones
    .replace(/\s+/g, '-') // espacios a guiones
    .replace(/-+/g, '-') // colapsar guiones múltiples
    .replace(/^-|-$/g, ''); // quitar guiones al inicio/final
  
  // Manejar duplicados
  let originalSlug = slug;
  let counter = 1;
  while (existingSlugs.has(slug)) {
    slug = `${originalSlug}-${counter}`;
    counter++;
  }
  existingSlugs.add(slug);
  return slug;
}

// Función para escapar HTML
function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// Función para generar excerpt
function generateExcerpt(lyrics, maxLength = 200) {
  const clean = lyrics.replace(/\n+/g, ' ').trim();
  if (clean.length <= maxLength) return clean;
  return clean.substring(0, maxLength).trim() + '...';
}

// Función para obtener primera línea
function getFirstLine(lyrics) {
  return lyrics.split('\n')[0].trim();
}

// JSON-LD Schema.org
function generateJsonLd(song, url, excerpt) {
  return {
    "@context": "https://schema.org",
    "@type": ["MusicRecording", "CreativeWork"],
    "name": song.title,
    "description": excerpt,
    "byArtist": {
      "@type": "MusicGroup",
      "name": "La 12 - Hinchada de Boca Juniors"
    },
    "inLanguage": "es",
    "genre": "Canto de hinchada / Fútbol",
    "lyrics": {
      "@type": "CreativeWork",
      "text": song.lyrics
    },
    "url": url
  };
}

// Generar páginas individuales
const existingSlugs = new Set();
const songsJson = [];
const baseUrl = 'https://letrasdeboca.vercel.app';
const today = new Date().toISOString().split('T')[0];

for (const song of songs) {
  const slug = generateSlug(song.title, existingSlugs);
  const fileName = `${slug}.html`;
  const filePath = path.join(cancionesDir, fileName);
  const songUrl = `${baseUrl}/canciones/${fileName}`;
  const excerpt = generateExcerpt(song.lyrics);
  const firstLine = getFirstLine(song.lyrics);
  
  // JSON-LD
  const jsonLd = generateJsonLd(song, songUrl, excerpt);
  
  // HTML de la página individual
  const html = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(song.title)} | Letra - Letras de Boca Juniors</title>
<meta name="description" content="${escapeHtml(excerpt)}">
<meta name="keywords" content="boca juniors, la 12, letra, cancion, ${escapeHtml(song.title.toLowerCase())}, xeneize, bombonera">
<link rel="canonical" href="${songUrl}">

<!-- Open Graph -->
<meta property="og:type" content="music.song">
<meta property="og:title" content="${escapeHtml(song.title)}">
<meta property="og:description" content="${escapeHtml(excerpt)}">
<meta property="og:url" content="${songUrl}">
<meta property="og:site_name" content="Letras de Boca Juniors">

<!-- Twitter -->
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${escapeHtml(song.title)}">
<meta name="twitter:description" content="${escapeHtml(excerpt)}">

<!-- JSON-LD Structured Data -->
<script type="application/ld+json">
${JSON.stringify(jsonLd, null, 2)}
</script>

<!-- Google Analytics -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-PSCX16JFQZ"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'G-PSCX16JFQZ');
</script>

<!-- Vercel Web Analytics -->
<script type="module">
  import { inject } from 'https://cdn.jsdelivr.net/npm/@vercel/analytics@1/dist/index.js';
  inject();
</script>

<style>${css}</style>
</head>
<body>
<header>
  <h1>La 12 - Letras de Boca</h1>
  <p>Canciones de la hinchada xeneize</p>
</header>
<main>
  <nav class="breadcrumb">
    <a href="/">Inicio</a> / <a href="/canciones/">Canciones</a> / ${escapeHtml(song.title)}
  </nav>
  <a href="/" class="back-link">← Volver al inicio</a>
  
  <h1 class="song-title">${escapeHtml(song.title)}</h1>
  <p class="song-meta">Letra de la hinchada de Boca Juniors - La 12</p>
  
  <div class="lyrics">${escapeHtml(song.lyrics)}</div>
</main>
<footer>
  La 12 &mdash; letras de canciones de la hinchada de Boca Juniors
</footer>
</body>
</html>`;

  fs.writeFileSync(filePath, html);
  
  songsJson.push({
    title: song.title,
    slug,
    path: `/canciones/${fileName}`,
    excerpt,
    firstLine
  });
  
  if (songsJson.length % 20 === 0) {
    console.log(`Procesadas ${songsJson.length} canciones...`);
  }
}

console.log(`Generadas ${songsJson.length} páginas HTML en /canciones/`);

// Generar songs.json
fs.writeFileSync(path.join(projectDir, 'songs.json'), JSON.stringify(songsJson, null, 2));
console.log('Generado songs.json');

// Generar sitemap.xml
const sitemapEntries = [
  { url: baseUrl, priority: '1.0' },
  ...songsJson.map(s => ({ url: `${baseUrl}${s.path}`, priority: '0.8' }))
];

const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapEntries.map(entry => `  <url>
    <loc>${entry.url}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>${entry.priority}</priority>
  </url>`).join('\n')}
</urlset>`;

fs.writeFileSync(path.join(projectDir, 'sitemap.xml'), sitemapXml);
console.log('Generado sitemap.xml actualizado');

console.log('¡Completado!');