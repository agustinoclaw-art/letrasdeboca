const fs = require('fs');
const path = require('path');

const projectDir = '/home/lmint/sfdcmint/letrasdeboca';
const indexPath = path.join(projectDir, 'index.html');
const songsJsonPath = path.join(projectDir, 'songs.json');

// Backup original index.html
const backupPath = path.join(projectDir, 'index.html.backup');
fs.copyFileSync(indexPath, backupPath);
console.log('Backup creado: index.html.backup');

// Read songs.json
const songs = JSON.parse(fs.readFileSync(songsJsonPath, 'utf-8'));
console.log(`Cargadas ${songs.length} canciones desde songs.json`);

// Read original index.html to extract CSS
const originalHtml = fs.readFileSync(indexPath, 'utf-8');

// Extract CSS from original
const cssMatch = originalHtml.match(/<style>([\s\S]*?)<\/style>/);
const originalCss = cssMatch ? cssMatch[1] : '';

// Generate the new index.html
const today = new Date().toISOString().split('T')[0];

// Build static song cards HTML (for SEO - links in initial HTML)
const songCardsHtml = songs.map(song => `
    <article class="card">
      <a href="${song.path}" class="card-link">
        <h2 class="card-title">${song.title}</h2>
        <p class="card-excerpt">${song.excerpt}</p>
      </a>
    </article>
  `).join('\n');

// Embed songs data as JSON for the search JS
const songsDataJson = JSON.stringify(songs);

const newIndexHtml = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Letras de Boca Juniors | Canciones de La 12</title>
<meta name="description" content="Buscá y consultá las letras de canciones de Boca Juniors y los cantitos de La 12. Recopilación completa de letras de la hinchada xeneize.">
<meta name="keywords" content="boca juniors, la 12, letras de boca, canciones de boca, barra brava, xeneize, bombonera">
<meta name="author" content="La 12 - Boca Juniors">

<!-- Open Graph / Social Media -->
<meta property="og:type" content="website">
<meta property="og:title" content="Letras de Boca Juniors | Canciones de La 12">
<meta property="og:description" content="Buscá y consultá las letras de canciones de Boca Juniors y los cantitos de La 12. Recopilación completa de letras de la hinchada xeneize.">
<meta property="og:url" content="https://letrasdeboca.vercel.app/">

<!-- Twitter -->
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="Letras de Boca Juniors | Canciones de La 12">
<meta name="twitter:description" content="Buscá y consultá las letras de canciones de Boca Juniors y los cantitos de La 12. Recopilación completa de letras de la hinchada xeneize.">

<!-- JSON-LD Structured Data for WebSite -->
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "WebSite",
  "name": "Letras de Boca Juniors",
  "url": "https://letrasdeboca.vercel.app/",
  "description": "Buscador de letras de canciones de Boca Juniors y La 12",
  "potentialAction": {
    "@type": "SearchAction",
    "target": {
      "@type": "EntryPoint",
      "urlTemplate": "https://letrasdeboca.vercel.app/?q={search_term_string}"
    },
    "query-input": "required name=search_term_string"
  }
}
</script>

<!-- Google Analytics -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-PSCX16JFQZ"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'G-PSCX16JFQZ');
</script>

<style>
${originalCss}

/* Additional styles for home page */
.card-link {
  display: block;
  text-decoration: none;
  color: inherit;
  padding: 0;
}
.card-link:hover .card-title {
  text-decoration: underline;
}
.card-excerpt {
  padding: .6rem 1rem;
  color: var(--muted);
  font-size: .85rem;
  border-top: 1px dashed var(--border);
  margin: 0;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.card-head {
  cursor: pointer;
}
#song-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 1rem;
}
@media (max-width: 600px) {
  #song-grid {
    grid-template-columns: 1fr;
  }
}
.empty {
  text-align: center;
  color: var(--muted);
  padding: 2rem;
  grid-column: 1 / -1;
}
</style>
</head>
<body>
<header>
  <h1>La 12 - Buscador de letras</h1>
  <p>Canciones de la hinchada de Boca Juniors. Explorá el directorio o buscá por título o fragmento de letra.</p>
</header>
<main>
  <div class="search-box" role="search" aria-label="Buscar canciones">
    <div class="search-row">
      <input id="q" type="search" placeholder="Ej: vamo a salir campeones..." autofocus autocomplete="off" aria-label="Buscar por título o letra">
      <button id="clear" type="button" aria-label="Limpiar búsqueda">Limpiar</button>
    </div>
    <div class="stats" id="stats" aria-live="polite" aria-atomic="true"></div>
  </div>
  <div id="song-grid" role="list">
${songCardsHtml}
  </div>
</main>
<footer>
  La 12 &mdash; letras de canciones de la hinchada de Boca Juniors | 
  <a href="/sitemap.xml" style="color: var(--muted);">Sitemap</a>
</footer>

<!-- Songs data embedded for client-side search -->
<script id="songs-data" type="application/json">${songsDataJson}</script>

<script>
const songs = JSON.parse(document.getElementById('songs-data').textContent);

function norm(s) {
  return (s || '').toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').replace(/\\s+/g, ' ').trim();
}

function escapeHtml(s) {
  return (s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

const q = document.getElementById('q');
const grid = document.getElementById('song-grid');
const stats = document.getElementById('stats');
const clearBtn = document.getElementById('clear');

let debounceTimer = null;

function search() {
  const raw = q.value;
  const query = norm(raw);
  
  if (!query) {
    // Show all songs
    render(songs);
    stats.textContent = songs.length + ' canciones en el directorio. Escribí para filtrar.';
    return;
  }

  const terms = query.split(' ').filter(Boolean);
  const matches = songs.filter(song => {
    const nTitle = norm(song.title);
    const nExcerpt = norm(song.excerpt);
    return terms.every(t => nTitle.includes(t) || nExcerpt.includes(t));
  });

  render(matches);
  
  stats.textContent = matches.length === 0
    ? 'Sin resultados.'
    : (matches.length + ' coincidencia' + (matches.length === 1 ? '' : 's') + '.');
}

function render(list) {
  grid.innerHTML = list.map(song => \`
    <article class="card" role="listitem">
      <a href="\${song.path}" class="card-link">
        <h2 class="card-title">\${escapeHtml(song.title)}</h2>
        <p class="card-excerpt">\${escapeHtml(song.excerpt)}</p>
      </a>
    </article>
  \`).join('');
  
  if (list.length === 0) {
    grid.innerHTML = '<div class="empty">No se encontró ninguna canción con ese término. Probá con menos palabras.</div>';
  }
}

// Real-time search with minimal debounce
q.addEventListener('input', () => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(search, 30);
});

clearBtn.addEventListener('click', () => {
  q.value = '';
  q.focus();
  search();
});

// Initial render
search();
</script>
</body>
</html>`;

fs.writeFileSync(indexPath, newIndexHtml);
console.log('Nuevo index.html generado');

// Verify robots.txt exists and is OK
const robotsPath = path.join(projectDir, 'robots.txt');
const robotsContent = fs.readFileSync(robotsPath, 'utf-8');
console.log('robots.txt actual:');
console.log(robotsContent);

console.log('¡Refactorización del home completada!');