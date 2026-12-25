import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import {
  devices, escape, format, indexArticleNavigation, link, listArticles, plain, readCatalog,
  renderArticleContent, renderIndex, renderScreenshot, renderSteps, tutorial, writeTutorialPages,
} from './tutorial.mjs';

const source = new URL('./notakita-tutorial.txt', import.meta.url);
const walkthroughSource = new URL('./notakita-tutorial-walkthroughs.json', import.meta.url);
const starterComparisonPath = '/tutorial/paket-pembayaran/pilih-paket/';
const starterPurchasePath = '/tutorial/paket-pembayaran/perpanjang-starter/';
const sandboxSource = new URL('./notakita-tutorial-sandbox.json', import.meta.url);
const portalGuides = new Set([
  starterPurchasePath,
  '/tutorial/cabang-tim-perangkat/tambah-cabang/',
  '/tutorial/paket-pembayaran/ketersediaan-pembayaran/',
  '/tutorial/paket-pembayaran/riwayat-tagihan/',
]);
const starterSandboxPath = '/tutorial/paket-pembayaran/uji-pembelian-starter/';
const support = 'https://wa.me/6285179936532?text=Halo%20Carera%20Tech%2C%20saya%20ingin%20bertanya%20tentang%20NotaKita.';
const site = {
  htmlClass: 'notakita',
  brand: '<img src="/assets/logo.svg" width="139" height="28" alt="NotaKita">',
  devicePicker: true,
  searchPlaceholder: 'Misalnya cetak nota atau stok habis',
  footer: [
    ['/', 'NotaKita'],
    ['/panduan/', 'Panduan Paket'],
    ['/privacy/', 'Kebijakan Privasi'],
    ['/terms/', 'Ketentuan Pembelian'],
  ],
};

function tutorialSections(categories) {
  const bySlug = new Map(categories.map((category) => [category.path.split('/')[2], category]));
  const select = (slug, ids) => {
    const category = bySlug.get(slug);
    if (!category) throw new Error(`Kategori tutorial tidak dikenal: ${slug}`);
    const groups = ids ? ids.map((id) => {
      const group = category.groups.find((candidate) => candidate.id === id);
      if (!group) throw new Error(`Submenu tutorial tidak dikenal: ${slug} / ${id}`);
      return group;
    }) : category.groups;
    return { category, groups };
  };
  const topic = (slug, { title, ids } = {}) => {
    const { category, groups } = select(slug, ids);
    return {
      title: title ?? category.title,
      path: ids ? `${category.path}#${groups[0].id}` : category.path,
      groups,
      showGroups: true,
    };
  };
  const separate = (slug, ids) => {
    const { category, groups } = select(slug, ids);
    return groups.map((group) => ({
      title: group.title,
      path: `${category.path}#${group.id}`,
      groups: [group],
      showGroups: false,
    }));
  };
  const sections = [
    ['Pendaftaran & Mulai Pakai', separate('mulai-pakai')],
    ['Transaksi', [topic('penjualan'), topic('pembelian')]],
    ['Produk & Kontak', [
      topic('barang-stok', {
        title: 'Data Barang & Jasa',
        ids: ['kelola-barang-jasa', 'kategori-barang', 'satuan-barang', 'harga-dan-satuan'],
      }),
      topic('pelanggan-supplier'),
    ]],
    ['Stok & Titipan', [
      { title: 'Stok awal saat tambah barang', path: `${tutorial}barang-stok/tambah-barang/#stok-awal-hp`, groups: [] },
      ...separate('barang-stok', [
        'perubahan-dan-cek-stok', 'transfer-stok', 'barang-titipan', 'kebijakan-dan-pengingat-stok',
      ]),
    ]],
    ['Mode Kafe', separate('mode-kafe')],
    ['Keuangan', separate('kas-keuangan')],
    ['Laporan', separate('laporan')],
    ['Paket & Pembayaran', separate('paket-pembayaran')],
    ['Pengaturan & Bantuan', [
      topic('cabang-tim-perangkat'),
      topic('pengaturan-bantuan', { title: 'Pengaturan aplikasi & bantuan' }),
    ]],
  ].map(([title, topics]) => ({ title, topics }));
  return { sections, articleNavigation: indexArticleNavigation(sections) };
}

function renderWalkthrough(article, guide, { portal, sandbox = false }) {
  const image = (shot) => shot?.image
    ? renderScreenshot({ name: `${shot.image}.webp`, alt: shot.alt, marks: shot.marks })
    : '';
  const links = (items, device) => items?.length
    ? `<ul class="tutorial-step-links">${items.map(({ path, label, step }) =>
      `<li>${link(`${path}?perangkat=${device}${step ? `#${step}-${device}` : ''}`, label)}</li>`
    ).join('')}</ul>`
    : '';
  const stepContent = (step, key) => `
          ${[step.text, step[key]?.text].filter(Boolean).map((value) => `<p>${format(value)}</p>`).join('\n')}
          ${step.workbook ? `<p><a class="tutorial-download" href="/assets/tutorial/${step.workbook}" download>Unduh contoh Excel (.xlsx)</a></p>` : ''}
          ${image(step[key])}
          ${links(step.links, key)}`;
  const portalAction = !portalGuides.has(article.path) ? '' : portal
    ? `<p class="tutorial-related"><a class="button" href="${escape(portal.href)}">Buka Portal Pemilik</a></p>`
    : sandbox
      ? '<p class="tutorial-start">Portal Sandbox belum tersedia.</p>'
      : '<p class="tutorial-start">Portal Pemilik tersedia saat layanan pembayaran dibuka.</p>';
  const sandboxVideo = sandbox ? `<section class="tutorial-sandbox-video" aria-labelledby="video-checkout">
      <h2 id="video-checkout">Video uji checkout Starter</h2>
      <p>Lihat cara membuka Midtrans Snap, membayar di QRIS Simulator, dan memastikan tagihan Lunas. Durasi 1 menit 10 detik.</p>
      <video controls playsinline preload="none" width="1440" height="900"
        poster="/assets/tutorial/starter-sandbox-checkout.webp" aria-labelledby="video-checkout">
        <source src="/assets/tutorial/starter-sandbox-checkout.mp4" type="video/mp4">
        <a href="/assets/tutorial/starter-sandbox-checkout.mp4">Buka video uji checkout Starter</a>
      </video>
    </section>` : '';
  const starterPrices = !sandbox && [starterComparisonPath, starterPurchasePath].includes(article.path)
    ? `<section class="tutorial-group" aria-labelledby="harga-starter">
        <h2 id="harga-starter">Harga promo Starter per cabang</h2>
        <ul>
          <li>30 hari · Harga normal <s>Rp50.000</s> · <strong>Rp39.000</strong></li>
          <li>365 hari · Harga normal <s>Rp500.000</s> · <strong>Rp390.000</strong></li>
        </ul>
      </section>`
    : '';
  return `<article class="tutorial-walkthrough">
    <h1>${escape(article.title)}</h1>
    <p class="tutorial-lead">${format(article.summary)}</p>
    ${starterPrices}
    ${portalAction}
    ${sandboxVideo}
    ${Object.entries(devices).map(([key, label]) => `<div class="tutorial-device-panel" data-device="${key}">
      <h2 class="tutorial-device-heading">Langkah di ${label}</h2>
      <p class="tutorial-start">${format(guide.start[key])}</p>
      <ol class="tutorial-steps">
        ${guide.steps.filter((step) => !step.onlyOn || step.onlyOn === key).map((step) => `<li>
          <h3${step.id ? ` id="${step.id}-${key}"` : ''}>${escape(step.title)}</h3>
          ${stepContent(step, key)}
          ${step.optional ? `<details class="tutorial-optional">
            <summary>${escape(step.optional.title)}</summary>
            ${stepContent(step.optional, key)}
            ${step.optional.steps?.length ? `<ol class="tutorial-steps">
              ${step.optional.steps.map((item) => `<li>
                <h4>${escape(item.title)}</h4>
                ${stepContent(item, key)}
              </li>`).join('\n')}
            </ol>` : ''}
          </details>` : ''}
        </li>`).join('\n')}
      </ol>
      <h2>Hasilnya</h2>
      <p class="tutorial-result">${format(article.result)}</p>
      ${image(guide.receipt?.[key])}
      ${links(guide.endLinks, key)}
    </div>`).join('\n')}
    ${renderArticleRelated(article)}
  </article>`;
}

function walkthroughSections(guide) {
  return guide.steps.flatMap((step) => step.optional
    ? [step, step.optional, ...(step.optional.steps ?? [])]
    : [step]);
}

function renderItemMasterIndex(article) {
  const groups = article.category.groups.filter(({ id }) => ['kategori-barang', 'satuan-barang'].includes(id));
  const shots = {
    hp: { name: 'tambah-barang-ponsel-isi.webp', alt: 'Kolom Kategori dan Satuan pada form barang di ponsel' },
    tablet: { name: 'tambah-barang-tablet-isi.webp', alt: 'Kolom Kategori dan Satuan pada form barang di tablet' },
  };
  return `<article>
    <h1>${escape(article.title)}</h1>
    <p class="tutorial-lead">${format(article.summary)}</p>
    ${groups.map((group) => `<section class="tutorial-group">
      <h2>${escape(group.title)}</h2>
      <ul>${group.articles.map((item) => `<li>${link(item.path, item.title)}</li>`).join('\n')}</ul>
    </section>`).join('\n')}
    <h2>Letak kolom di form barang</h2>
    ${Object.entries(shots).map(([key, shot]) =>
      `<div data-device="${key}"${key === 'tablet' ? ' hidden' : ''}>${renderScreenshot(shot)}</div>`
    ).join('\n')}
  </article>`;
}

function renderArticleRelated(article) {
  const relatedLinks = {
    plans: [['/panduan/', 'Baca Panduan Paket']],
    starter: [['/panduan/#starter', 'Lihat rincian Starter']],
    expiry: [['/panduan/#masa-aktif', 'Lihat panduan saat masa aktif berakhir']],
    help: [[support, 'Hubungi bantuan lewat WhatsApp']],
    contact: [
      ['/tutorial/pengaturan-bantuan/laporkan-masalah/', 'Kirim laporan masalah dari aplikasi'],
      ['/#bantuan', 'Baca pertanyaan umum NotaKita'],
      [support, 'Chat WhatsApp'],
      ['mailto:nandocarera1221@gmail.com', 'Email bantuan'],
    ],
    deletion: [['/privacy/', 'Baca Kebijakan Privasi']],
  };
  return (relatedLinks[article.related] ?? [])
    .map((target) => `<p class="tutorial-related">${link(...target)}</p>`).join('\n');
}

function renderArticle(article, screenshots) {
  if (article.related === 'item-masters') return renderItemMasterIndex(article);
  const shots = screenshots.get(article.screenshotId);
  const steps = article.tabletSteps
    ? `<div data-device="hp">${renderSteps(article.steps)}</div>
         <div data-device="tablet" hidden>${renderSteps(article.tabletSteps)}</div>`
    : renderSteps(article.steps);
  const figures = Object.keys(devices).map((key) =>
    `<div data-device="${key}"${key === 'tablet' ? ' hidden' : ''}>${renderScreenshot(shots[key])}</div>`
  ).join('\n');
  return renderArticleContent(article, steps, figures, renderArticleRelated(article));
}

export async function buildNotakitaTutorial(output, { portal, stagingPortal } = {}) {
  const { categories, articles, screenshots } = readCatalog(await readFile(source, 'utf8'));
  const { sections, articleNavigation } = tutorialSections(categories);
  const walkthroughs = JSON.parse(await readFile(walkthroughSource, 'utf8'));
  const sandboxGuide = JSON.parse(await readFile(sandboxSource, 'utf8'));
  const articlePaths = new Set(articles.map((article) => article.path));
  for (const article of articles) {
    if (!articleNavigation.has(article.path)) throw new Error(`Artikel belum masuk daftar: ${article.path}`);
    if (!walkthroughs[article.path] && !screenshots.get(article.screenshotId).tablet) {
      throw new Error(`Tambahkan tangkapan layar tablet untuk ${article.path}`);
    }
  }
  const assetNames = new Set([...screenshots.values()].flatMap((shots) =>
    Object.values(shots).filter(Boolean).map(({ name }) => name)));
  for (const [path, guide] of [...Object.entries(walkthroughs), [starterSandboxPath, sandboxGuide]]) {
    if (path !== starterSandboxPath && !articlePaths.has(path)) {
      throw new Error(`Artikel tutorial tidak dikenal: ${path}`);
    }
    const ids = guide.steps.flatMap((step) => step.id ? [step.id] : []);
    if (ids.some((id) => !/^[a-z0-9-]+$/.test(id)) || new Set(ids).size !== ids.length) {
      throw new Error(`ID langkah tutorial tidak valid: ${path}`);
    }
    const sections = walkthroughSections(guide);
    for (const step of guide.steps.filter((step) => step.onlyOn)) {
      if (!Object.hasOwn(devices, step.onlyOn) || !step[step.onlyOn]?.image) {
        throw new Error(`Langkah khusus perangkat tidak valid: ${path}`);
      }
    }
    for (const step of sections.filter((step) => step.workbook)) {
      if (!/^[a-z0-9-]+\.xlsx$/.test(step.workbook)) {
        throw new Error(`File contoh Excel tidak valid: ${path}`);
      }
      assetNames.add(step.workbook);
    }
    for (const related of [...sections.flatMap((step) => step.links ?? []), ...(guide.endLinks ?? [])]) {
      if (!related.label || !articlePaths.has(related.path) ||
          (related.step && !walkthroughs[related.path]?.steps.some((step) => step.id === related.step && !step.onlyOn))) {
        throw new Error(`Tautan panduan tidak valid: ${path} ke ${related.path}`);
      }
    }
    for (const key of Object.keys(devices)) {
      const shots = [...sections.map((step) => step[key]), guide.receipt?.[key]]
        .filter((shot) => shot?.image);
      if (shots.length === 0) {
        throw new Error(`Tambahkan tangkapan layar ${devices[key].toLowerCase()} untuk ${path}`);
      }
      for (const shot of shots) {
        if (!/^[a-z0-9-]+$/.test(shot.image) || !shot.alt) {
          throw new Error(`Tangkapan layar tutorial tidak valid: ${path}`);
        }
        if (shot.marks !== undefined && (!Array.isArray(shot.marks) || shot.marks.some((mark) => {
          if (!Array.isArray(mark) || mark.length !== 4 || !mark.every(Number.isFinite)) return true;
          const [left, top, width, height] = mark;
          return left < 0 || top < 0 || width <= 0 || height <= 0 || left + width > 100 || top + height > 100;
        }))) {
          throw new Error(`Penanda tangkapan layar tutorial tidak valid: ${path}`);
        }
        assetNames.add(`${shot.image}.webp`);
      }
    }
  }
  await Promise.all([...assetNames].map((name) => readFile(join(output, 'assets/tutorial', name))));
  const searchIndex = articles.map(({ title, path, category, group, summary, steps, tabletSteps, result }) => {
    const guide = walkthroughs[path];
    const instructions = guide ? [
      ...Object.values(guide.start),
      ...walkthroughSections(guide).flatMap((step) => [step.title, step.text, step.hp?.text, step.tablet?.text]),
      ...(guide.searchTerms ?? []),
    ] : [...steps, ...(tabletSteps ?? [])];
    const { section, topic } = articleNavigation.get(path);
    return {
      title, path, category: category.title, group, section, topic: topic.title, summary: plain(summary),
      text: plain([...instructions, result].filter(Boolean).join(' ')),
    };
  });
  await writeFile(join(output, 'tutorial', 'index.json'), JSON.stringify(searchIndex));
  const intro = 'Panduan langkah demi langkah untuk menyiapkan usaha, memakai kasir, dan membaca laporan di NotaKita.';
  const pages = [{
    currentPath: tutorial,
    title: 'Tutorial NotaKita',
    description: intro,
    content: `<h1>Tutorial NotaKita</h1><p class="tutorial-lead">${intro}</p>
      ${renderIndex(sections)}
      <p class="tutorial-related"><a href="/panduan/">Buka Panduan Paket</a></p>`,
  }];
  for (const category of categories) {
    pages.push({
      currentPath: category.path,
      title: `${category.title} · Tutorial NotaKita`,
      description: category.description,
      breadcrumb: link(tutorial, 'Tutorial'),
      content: `<h1>${escape(category.title)}</h1><p class="tutorial-lead">${escape(category.description)}</p>
        ${category.groups.map((group) => listArticles(group)).join('\n')}`,
    });
  }
  for (const article of articles) {
    const { section, topic } = articleNavigation.get(article.path);
    pages.push({
      currentPath: article.path,
      title: `${article.title} · Tutorial NotaKita`,
      description: article.summary,
      breadcrumb: `${link(tutorial, 'Tutorial')} / ${escape(section)} / ${link(topic.path, topic.title)}`,
      content: walkthroughs[article.path]
        ? renderWalkthrough(article, walkthroughs[article.path], { portal })
        : renderArticle(article, screenshots),
    });
    if (article.path === starterPurchasePath) {
      const sandboxArticle = {
        ...article,
        title: 'Uji pembelian Starter',
        summary: 'Gunakan akun Pemilik Staging. Pembayaran uji memakai Midtrans Sandbox.',
        result: 'Setelah tagihan Lunas di Sandbox, periksa masa aktif di aplikasi Staging pada perangkat utama Pemilik.',
      };
      pages.push({
        currentPath: starterSandboxPath,
        title: `${sandboxArticle.title} · Tutorial NotaKita`,
        description: sandboxArticle.summary,
        sandbox: true,
        content: renderWalkthrough(sandboxArticle, sandboxGuide, {
          portal: stagingPortal,
          sandbox: true,
        }),
      });
    }
  }

  await writeTutorialPages(output, pages, sections, site);
}
