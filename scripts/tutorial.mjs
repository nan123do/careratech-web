import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export const tutorial = '/tutorial/';
export const escape = (value) => value
  .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;').replaceAll("'", '&#39;');
export const plain = (value) => value.replaceAll('**', '');
export const format = (value) => escape(value).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
export const link = (href, title, current = false) =>
  `<a href="${escape(href)}"${current ? ' aria-current="page"' : ''}>${escape(title)}</a>`;
export const devices = { hp: 'Ponsel', tablet: 'Tablet' };
const isScreenshot = (name) => /^[a-z0-9-]+\.webp$/.test(name);
const groupId = (title) => title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function readCatalog(input, { requireScreenshots = true } = {}) {
  const categories = [];
  const articles = [];
  const paths = new Set([tutorial]);
  const screenshots = new Map();
  let category;
  let group;

  for (const [index, raw] of input.split(/\r?\n/).entries()) {
    const line = raw.trim();
    if (!line || line.startsWith('//')) continue;
    const [id, title, ...fields] = line.split('|').map((field) => field.trim());
    if (!title) throw new Error(`Judul tutorial kosong pada baris ${index + 1}`);
    if (id === '@') {
      const [name, alt, tabletName, tabletAlt] = fields;
      if (!isScreenshot(name) || !alt || screenshots.has(title) ||
          (tabletName && (!isScreenshot(tabletName) || !tabletAlt))) {
        throw new Error(`Screenshot tutorial tidak valid pada baris ${index + 1}`);
      }
      screenshots.set(title, {
        hp: { name, alt },
        tablet: tabletName ? { name: tabletName, alt: tabletAlt } : undefined,
      });
      continue;
    }
    if (id === '+') {
      if (!category) throw new Error(`Submenu tanpa kategori pada baris ${index + 1}`);
      group = { id: groupId(title), title, articles: [] };
      category.groups.push(group);
      continue;
    }
    const categoryRow = id.startsWith('#');
    const slug = categoryRow ? id.slice(1) : id;
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      throw new Error(`Slug tutorial tidak valid pada baris ${index + 1}`);
    }
    if (!categoryRow && (!category || !group)) {
      throw new Error(`Artikel tanpa kategori atau submenu pada baris ${index + 1}`);
    }
    const path = categoryRow ? `${tutorial}${slug}/` : `${category.path}${slug}/`;
    if (paths.has(path)) throw new Error(`URL tutorial ganda: ${path}`);
    paths.add(path);
    if (categoryRow) {
      const [description] = fields;
      category = { title, path, description, groups: [] };
      categories.push(category);
      group = undefined;
      continue;
    }
    const [summary, instructions, result, screenshotId, related, tabletInstructions] = fields;
    const steps = instructions?.split(' / ').filter(Boolean);
    const tabletSteps = tabletInstructions?.split(' / ').filter(Boolean);
    if (!summary || !result || (requireScreenshots && !screenshotId) || !steps || steps.length < 2 || steps.length > 6 ||
        (tabletSteps && (tabletSteps.length < 2 || tabletSteps.length > 6))) {
      throw new Error(`Artikel tutorial belum lengkap pada baris ${index + 1}`);
    }
    const article = { title, path, category, group: group.title, summary, steps, tabletSteps, result, screenshotId, related };
    group.articles.push(article);
    articles.push(article);
  }
  for (const article of articles) {
    if (article.screenshotId && !screenshots.has(article.screenshotId)) {
      throw new Error(`Screenshot tidak dikenal: ${article.screenshotId}`);
    }
  }
  return { categories, articles, screenshots };
}

export function indexArticleNavigation(sections) {
  const articleNavigation = new Map();
  for (const section of sections) {
    for (const topic of section.topics) {
      for (const group of topic.groups) {
        for (const article of group.articles) {
          if (articleNavigation.has(article.path)) throw new Error(`Artikel muncul dua kali di daftar: ${article.path}`);
          articleNavigation.set(article.path, { section: section.title, topic });
        }
      }
    }
  }
  return articleNavigation;
}

function directory(sections, currentPath) {
  const articleLinks = (group) => group.articles.map((article) =>
    link(article.path, article.title, article.path === currentPath)).join('\n');
  const articleIsCurrent = (group) => group.articles.some((article) => article.path === currentPath);
  return `<nav class="tutorial-directory" id="daftar-tutorial" aria-label="Daftar Tutorial">
    ${link(tutorial, 'Semua Tutorial', currentPath === tutorial)}
    ${sections.map((section, index) => `<section class="tutorial-directory-section" aria-labelledby="daftar-kelompok-${index}">
      <h2 id="daftar-kelompok-${index}">${escape(section.title)}</h2>
      ${section.topics.map((topic) => {
        if (!topic.groups.length) return link(topic.path, topic.title);
        const active = currentPath === topic.path || topic.groups.some(articleIsCurrent);
        return `<details${active ? ' open' : ''}>
        <summary>${escape(topic.title)}</summary>
        ${topic.showGroups ? `${link(topic.path, 'Semua topik', currentPath === topic.path)}
        ${topic.groups.map((group) => `<details${articleIsCurrent(group) ? ' open' : ''}>
          <summary>${escape(group.title)}</summary>
          ${articleLinks(group)}
        </details>`).join('\n')}` : articleLinks(topic.groups[0])}
      </details>`;
      }).join('\n')}
    </section>`).join('\n')}
  </nav>`;
}

export function listArticles(group) {
  return `<section class="tutorial-group" id="${group.id}">
    <h2>${escape(group.title)}</h2>
    <ul>${group.articles.map((article) => `<li>${link(article.path, article.title)}</li>`).join('\n')}</ul>
  </section>`;
}

export function renderScreenshot({ name, alt, marks }) {
  const image = `<img src="/assets/tutorial/${name}" alt="${escape(alt)}" loading="lazy" decoding="async">`;
  const highlights = marks?.map(([x, y, width, height]) =>
    `<span class="tutorial-shot-mark" aria-hidden="true" style="left:${x}%;top:${y}%;width:${width}%;height:${height}%"></span>`
  ).join('');
  return `<figure class="tutorial-figure">
      <a href="/assets/tutorial/${name}" aria-label="Buka tangkapan layar dalam ukuran penuh"${highlights ? ' class="tutorial-marked-shot"' : ''}>
        ${image}${highlights ?? ''}
      </a>
      <figcaption>${escape(alt)} · Data contoh</figcaption>
    </figure>`;
}

function devicePicker() {
  return `<fieldset class="tutorial-devices" aria-label="Tampilan tutorial" hidden>
    ${Object.entries(devices).map(([key, label]) => `<label>
      <input type="radio" name="perangkat" value="${key}"${key === 'hp' ? ' checked' : ''}>
      <span><i class="tutorial-device-icon tutorial-device-icon-${key}" aria-hidden="true"></i>${label}</span>
    </label>`).join('\n')}
  </fieldset>`;
}

function renderPage({ title, description, breadcrumb, currentPath, sections, content, styleHref, sandbox = false }, site) {
  return `<!doctype html>
<html lang="id"${site.htmlClass ? ` class="${site.htmlClass}"` : ''}>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#0d1516">
  <meta name="description" content="${escape(plain(description))}">
  ${sandbox ? '<meta name="robots" content="noindex">' : ''}
  <title>${escape(title)}</title>
  <!-- canonical -->
  <link rel="icon" href="/assets/app-icon.webp">
  <link rel="stylesheet" href="/assets/site.css">
  <link rel="stylesheet" href="/assets/product-site.css">
  <link rel="stylesheet" href="${styleHref}">
  <script type="module" src="/tutorial/tutorial.js"></script>
</head>
<body>
<a class="skip" href="#utama">Lewati ke konten</a>
<header class="site-header">
  <nav class="container site-nav" aria-label="Navigasi utama">
    <a class="brand" href="/">${site.brand}</a>
    <div class="nav-links">
      <a href="/#fitur">Fitur</a>
      ${site.hasPlans === false ? '' : '<a href="/#paket">Paket</a>'}
      <a href="/tutorial/" aria-current="page">Tutorial</a>
      <a href="/#bantuan">Bantuan</a>
    </div>
    <!-- catalog-nav -->
  </nav>
</header>
<div class="container tutorial-layout">
  <aside class="tutorial-sidebar">
    ${site.devicePicker ? devicePicker() : ''}
    <button class="tutorial-toggle" type="button" aria-controls="daftar-tutorial" aria-expanded="false" hidden>Daftar Tutorial</button>
    ${directory(sections, currentPath)}
  </aside>
  <main id="utama" class="tutorial-content" tabindex="-1">
    <section class="tutorial-search" aria-label="Pencarian tutorial"${site.receiptWord ? ` data-receipt-word="${escape(site.receiptWord)}"` : ''} hidden>
      <label for="cari-tutorial">Cari tutorial</label>
      <div class="tutorial-search-field">
        <span class="tutorial-search-icon" aria-hidden="true"></span>
        <input id="cari-tutorial" type="search" placeholder="${escape(site.searchPlaceholder)}"
          autocomplete="off" enterkeyhint="search" aria-controls="hasil-tutorial">
        <button class="tutorial-search-clear" type="button" aria-label="Hapus kata pencarian" hidden>×</button>
      </div>
      <div class="tutorial-search-results" id="hasil-tutorial" hidden>
        <p role="status"></p>
        <ul aria-label="Hasil pencarian tutorial"></ul>
        <button class="tutorial-search-more" type="button" hidden>Lihat semua hasil</button>
      </div>
    </section>
    ${breadcrumb ? `<nav class="tutorial-breadcrumb" aria-label="Jejak navigasi">${breadcrumb}</nav>` : ''}
    ${content}
  </main>
</div>
<footer class="site-footer"><div class="container footer-links">
  ${site.footer.map(([href, label]) => link(href, label)).join('\n  ')}
</div></footer>
<script>
  const toggle = document.querySelector('.tutorial-toggle');
  const topics = document.getElementById('daftar-tutorial');
  const narrow = matchMedia('(max-width: 760px)');
  function showTopics(open) {
    topics.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
  }
  function syncTopics() {
    toggle.hidden = !narrow.matches;
    showTopics(!narrow.matches);
  }
  syncTopics();
  narrow.addEventListener('change', syncTopics);
  toggle.addEventListener('click', () => showTopics(topics.hidden));
  toggle.parentElement.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && narrow.matches && !topics.hidden) {
      showTopics(false);
      toggle.focus();
    }
  });
</script>
</body>
</html>
`;
}

export function renderIndex(sections) {
  return `<div class="tutorial-index">${sections.map((section) => `<section class="tutorial-index-section">
        <h2>${escape(section.title)}</h2>
        <ul class="tutorial-categories">${section.topics.map((topic) => `<li>${link(topic.path, topic.title)}</li>`).join('\n')}</ul>
      </section>`).join('\n')}</div>`;
}

export function renderSteps(steps, screenshots = {}) {
  return `<ol class="tutorial-steps">${steps.map((step, index) => {
    const screenshot = screenshots[index];
    return `<li>${format(step)}${screenshot ? renderScreenshot(screenshot) : ''}</li>`;
  }).join('\n')}</ol>`;
}

export function renderArticleContent(article, steps, supplement = '', related = '') {
  return `<article>
    <h1>${escape(article.title)}</h1>
    <p class="tutorial-lead">${format(article.summary)}</p>
    ${steps}
    ${supplement}
    <p class="tutorial-result">${format(article.result)}</p>
    ${related}
  </article>`;
}

export async function writeTutorialPages(output, pages, sections, site) {
  const style = await readFile(join(output, 'tutorial', 'style.css'));
  const revision = createHash('sha256').update(style).digest('hex').slice(0, 12);
  const styleHref = `/tutorial/style.css?v=${revision}`;
  await Promise.all(pages.map(async (page) => {
    const folder = join(output, page.currentPath);
    await mkdir(folder, { recursive: true });
    await writeFile(join(folder, 'index.html'), renderPage({ ...page, sections, styleHref }, site));
  }));
}
