import { cp, mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const products = {
  notaku: 'NotaKu',
  notakita: 'NotaKita',
  serviskita: 'ServisKita',
  receipt_keeper: 'Receipt Keeper',
};

// New articles go before older ones. Each article keeps its original product URL.
const articles = [
  {
    product: 'notaku',
    slug: 'tunda-penjualan',
    title: 'Tunda dan lanjutkan penjualan',
    summary: 'Simpan keranjang saat pelanggan belum siap membayar, lalu buka kembali dari Data Tunda.',
    thumbnail: 'artikel-tunda-penjualan.webp',
    video: true,
  },
  {
    product: 'notakita',
    slug: 'baca-kartu-stok',
    title: 'Telusuri perubahan stok satu barang',
    summary: 'Cocokkan stok awal, barang masuk dan keluar, serta saldo akhir di Kartu Stok.',
    thumbnail: 'artikel-baca-kartu-stok.webp',
    video: true,
  },
  {
    product: 'serviskita',
    slug: 'catat-biaya-ganti-oli',
    title: 'Catat biaya ganti oli dan jasa bengkel',
    summary: 'Masukkan harga oli dan jasa sebagai dua item agar total biaya servis dihitung otomatis.',
    thumbnail: 'artikel-catat-biaya-ganti-oli.webp',
    video: true,
  },
  {
    product: 'receipt_keeper',
    slug: 'filter-tanggal-struk',
    title: 'Filter struk berdasarkan tanggal belanja',
    summary: 'Pilih periode belanja dan urutkan struk dari tanggal terbaru atau terlama.',
    thumbnail: 'artikel-filter-tanggal-struk.webp',
    video: true,
  },
  {
    product: 'notaku',
    slug: 'retur-penjualan',
    title: 'Catat retur penjualan dari nota asal',
    summary: 'Pilih nota, isi jumlah barang yang kembali, lalu periksa nilai retur.',
    thumbnail: 'artikel-retur-penjualan.webp',
    video: true,
  },
  {
    product: 'notakita',
    slug: 'atur-ukuran-teks',
    title: 'Perbesar teks aplikasi di ponsel',
    summary: 'Atur ukuran huruf di NotaKita dan cek keterbacaan angka sebelum menyimpan.',
    thumbnail: 'artikel-atur-ukuran-teks.webp',
    video: true,
  },
  {
    product: 'serviskita',
    slug: 'lampirkan-foto-nota-bengkel',
    title: 'Lampirkan foto nota bengkel',
    summary: 'Simpan foto nota bersama catatan servis agar mudah ditemukan di Riwayat.',
    thumbnail: 'artikel-lampirkan-foto-nota-bengkel.webp',
    video: true,
  },
  {
    product: 'receipt_keeper',
    slug: 'tandai-struk-favorit',
    title: 'Tandai struk favorit agar mudah ditemukan',
    summary: 'Gunakan bintang dan filter Favorit saja untuk membuka kembali struk penting.',
    thumbnail: 'artikel-tandai-struk-favorit.webp',
    video: true,
  },
  {
    product: 'notaku',
    slug: 'cek-stok-fisik',
    title: 'Cek stok fisik dan tinjau selisih',
    summary: 'Cocokkan hasil hitung di toko dengan persediaan yang tercatat di aplikasi.',
    thumbnail: 'artikel-cek-stok-fisik.webp',
    video: true,
  },
  {
    product: 'notakita',
    slug: 'pratinjau-nota-a4',
    title: 'Lihat pratinjau nota A4 sebelum mencetak',
    summary: 'Periksa nama usaha, tabel barang, dan total pada contoh nota A4.',
    thumbnail: 'artikel-pratinjau-nota-a4.webp',
    video: true,
  },
  {
    product: 'serviskita',
    slug: 'ekspor-satu-catatan-servis',
    title: 'Bagikan satu catatan servis sebagai PDF',
    summary: 'Pilih satu pekerjaan bengkel berdasarkan tanggal, kilometer, dan biaya.',
    thumbnail: 'artikel-ekspor-satu-catatan-servis.webp',
    video: true,
  },
  {
    product: 'receipt_keeper',
    slug: 'aktifkan-pengingat-garansi',
    title: 'Aktifkan pengingat garansi per produk',
    summary: 'Nyalakan notifikasi garansi di Premium dan pilih produk yang ingin dipantau.',
    thumbnail: 'artikel-aktifkan-pengingat-garansi.webp',
    video: true,
  },
  {
    product: 'notaku',
    slug: 'atur-notifikasi-stok-menipis',
    title: 'Atur notifikasi stok menipis',
    summary: 'Tetapkan stok minimal per barang dan aktifkan pengingat persediaan.',
    thumbnail: 'artikel-atur-notifikasi-stok-menipis.webp',
    video: true,
  },
  {
    product: 'notakita',
    slug: 'tambah-kasir-dan-atur-akses-cabang',
    title: 'Tambah kasir dan atur akses cabang',
    summary: 'Pilih peran dan cabang kerja, lalu siapkan kasir untuk masuk pertama kali.',
    thumbnail: 'artikel-tambah-kasir-dan-atur-akses-cabang.webp',
    video: true,
  },
  {
    product: 'serviskita',
    slug: 'arsipkan-dan-pulihkan-kendaraan',
    title: 'Arsipkan dan pulihkan kendaraan',
    summary: 'Kelola kendaraan aktif sambil menyimpan riwayat servis dan pengingatnya.',
    thumbnail: 'artikel-arsipkan-dan-pulihkan-kendaraan.webp',
    video: true,
  },
  {
    product: 'receipt_keeper',
    slug: 'catat-struk-belanja-manual',
    title: 'Catat struk belanja secara manual',
    summary: 'Isi tanggal, toko, dan item belanja lalu cek total sebelum menyimpan.',
    thumbnail: 'artikel-catat-struk-belanja-manual.webp',
    video: true,
  },
  {
    product: 'notaku',
    slug: 'cetak-struk-bluetooth-notaku',
    title: 'Cetak struk pertama lewat Bluetooth',
    summary: 'Sambungkan printer thermal, uji cetak, lalu cetak nota penjualan dari HP.',
    thumbnail: 'artikel-cetak-struk-bluetooth-notaku.webp',
    video: true,
  },
  {
    product: 'notakita',
    slug: 'buat-usaha-dan-penjualan-pertama',
    title: 'Buat usaha dan catat penjualan pertama',
    summary: 'Siapkan cabang utama, tambahkan barang, lalu simpan penjualan tunai.',
    thumbnail: 'artikel-buat-usaha-dan-penjualan-pertama.webp',
    video: true,
  },
  {
    product: 'serviskita',
    slug: 'perbarui-kilometer-dan-cek-pengingat',
    title: 'Perbarui kilometer dan cek pengingat servis',
    summary: 'Catat odometer terbaru dan periksa target servis kendaraan.',
    thumbnail: 'artikel-perbarui-kilometer-dan-cek-pengingat.webp',
    video: true,
  },
  {
    product: 'receipt_keeper',
    slug: 'cari-struk-lama',
    title: 'Temukan struk lama dengan cepat',
    summary: 'Cari dengan nama toko, filter tanggal, dan simpan struk penting sebagai favorit.',
    thumbnail: 'artikel-cari-struk-lama.webp',
    video: true,
  },
  {
    product: 'receipt_keeper',
    slug: 'bagikan-bukti-pembelian-pdf',
    title: 'Bagikan bukti pembelian sebagai PDF',
    summary: 'Temukan struk yang tepat dan buat PDF yang siap dibagikan.',
    thumbnail: 'artikel-bagikan-bukti-pembelian-pdf.webp',
    video: true,
  },
  {
    product: 'serviskita',
    slug: 'lihat-riwayat-biaya-servis',
    title: 'Lihat riwayat dan biaya servis',
    summary: 'Periksa biaya satu kali servis atau total pengeluaran tiap kendaraan.',
    thumbnail: 'maskot-riwayat-servis.webp',
    video: true,
  },
  {
    product: 'notaku',
    slug: 'backup-sebelum-ganti-hp',
    title: 'Cadangkan data NotaKu sebelum ganti HP',
    summary: 'Buat cadangan, pindahkan ke HP baru, lalu periksa barang, stok, dan nota.',
    thumbnail: 'artikel-backup-sebelum-ganti-hp.webp',
    video: true,
  },
  {
    product: 'notakita',
    slug: 'jual-per-dus-dan-satuan',
    title: 'Jual barang per dus dan satuan',
    summary: 'Atur harga eceran dan per dus dengan stok yang tetap tercatat pada satu barang.',
    thumbnail: 'artikel-jual-per-dus-dan-satuan.webp',
    video: true,
  },
  {
    product: 'receipt_keeper',
    slug: 'simpan-struk-dan-cek-garansi',
    title: 'Simpan struk belanja dan cek garansi',
    summary: 'Simpan foto struk dan lihat kapan garansi tiap barang berakhir.',
    thumbnail: 'maskot-garansi-barang.webp',
  },
  {
    product: 'serviskita',
    slug: 'catat-servis-dan-pengingat-ganti-oli',
    title: 'Catat servis motor dan atur pengingat ganti oli',
    summary: 'Buat pengingat servis berdasarkan tanggal atau kilometer kendaraan.',
    thumbnail: 'maskot-pengingat.webp',
  },
  {
    product: 'notakita',
    slug: 'pindah-notaku-ke-notakita',
    title: 'Siapkan data sebelum pindah ke NotaKita',
    summary: 'Pindahkan cadangan NotaKu dan periksa data usaha sebelum mulai jualan.',
    thumbnail: 'artikel-pindah-notaku-ke-notakita.webp',
  },
  {
    product: 'notaku',
    slug: 'penjualan-stok-warung-notaku',
    title: 'Catat penjualan dan stok warung',
    summary: 'Ikuti contoh penjualan tunai dan cara memeriksa sisa stok barang.',
    thumbnail: 'artikel-penjualan-stok-warung.webp',
  },
];

export function addArticleNavigation(html, isCurrent) {
  const item = `<a href="/artikel/"${isCurrent ? ' aria-current="page"' : ''}>Artikel</a>`;
  return html.replace(/(<div class="nav-links">)([\s\S]*?)(<\/div>)/, (_, start, links, end) => {
    const tutorial = /<a\b[^>]*>Tutorial<\/a>/;
    const position = tutorial.test(links) ? tutorial : /<a\b[^>]*>[\s\S]*?<\/a>/;
    return start + links.replace(position, (link) => `${link}\n      ${item}`) + end;
  });
}

function renderCard(article, site, origins, index) {
  const { product, slug, title, summary, thumbnail, video } = article;
  const allProducts = site === 'careratech';
  const href = `${allProducts ? origins[product] : ''}/artikel/${slug}/`;
  const cover = allProducts ? `/assets/articles/${product}-${thumbnail}` : `/assets/${thumbnail}`;
  return `<li data-product="${product}">
      <a class="article-card" href="${href}" aria-labelledby="judul-${slug}">
        <div class="article-cover">
          <img src="${cover}" width="640" height="360" alt="" decoding="async"${index >= 3 ? ' loading="lazy"' : ''}>
          ${video ? '<span class="article-video-label">Ada video</span>' : ''}
        </div>
        <div class="article-card-body">
          ${allProducts ? `<span class="article-product">${products[product]}</span>` : ''}
          <h2 id="judul-${slug}">${title}</h2>
          <p>${summary}</p>
        </div>
      </a>
    </li>`;
}

export async function buildArticles(site, output, root, origins) {
  const allProducts = site === 'careratech';
  const product = products[site];
  const availableProducts = Object.keys(products).filter((key) => origins[key]);
  const items = articles.filter((article) => allProducts
    ? availableProducts.includes(article.product) : article.product === site);
  const heading = allProducts ? 'Artikel' : `Artikel ${product}`;
  const intro = allProducts
    ? 'Temukan panduan praktis untuk aplikasi Carera Tech yang kamu gunakan.'
    : `Temukan panduan dan contoh untuk memakai ${product} sehari-hari.`;
  const icon = allProducts ? 'careratech-mark.webp' : 'app-icon.webp';
  const brand = site === 'notakita'
    ? '<img src="/assets/logo.svg" width="139" height="28" alt="NotaKita">'
    : `<img class="app-icon" src="/assets/${icon}" width="36" height="36" alt="">${product ?? '<span class="wordmark">Carera <span>Tech</span></span>'}`;
  const filters = ['semua', ...availableProducts].map((key) => `
      <button type="button" data-article-filter="${key}" aria-pressed="${key === 'semua'}">${products[key] ?? 'Semua'}</button>`);

  if (allProducts) {
    const assets = resolve(output, 'assets/articles');
    await mkdir(assets, { recursive: true });
    await Promise.all(items.map(({ product, thumbnail }) =>
      cp(resolve(root, product, 'assets', thumbnail), resolve(assets, `${product}-${thumbnail}`))));
  }

  const html = `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#0d1516">
  <meta name="description" content="${intro}">
  <title>${heading} — Carera Tech</title>
  <!-- canonical -->
  <link rel="icon" href="/assets/${icon}">
  <link rel="stylesheet" href="/assets/site.css">
  <link rel="stylesheet" href="/assets/articles.css">
  ${allProducts ? '<script src="/assets/articles.js" defer></script>' : ''}
</head>
<body>
<a class="skip" href="#utama">Lewati ke konten</a>
<header class="site-header">
  <nav class="container site-nav" aria-label="Navigasi utama">
    <a class="brand" href="/">${brand}</a>
    <div class="nav-links">
      ${allProducts ? '<a href="/#produk">Aplikasi</a>' : '<a href="/">Beranda</a>\n      <a href="/tutorial/">Tutorial</a>\n      <a href="/#bantuan">Bantuan</a>'}
    </div>
    ${allProducts ? '' : '<!-- catalog-nav -->'}
  </nav>
</header>
<main class="container article-directory" id="utama" tabindex="-1">
  <header class="article-directory-heading">
    <h1>${heading}</h1>
    <p class="lead">${intro}</p>
  </header>
  ${allProducts ? `<div class="article-toolbar" hidden>
    <div class="article-filters" role="group" aria-label="Filter menurut aplikasi">
      ${filters.join('')}
    </div>
    <p class="article-count" role="status" aria-atomic="true">${items.length} artikel</p>
  </div>` : ''}
  <ul class="article-grid">
    ${items.map((article, index) => renderCard(article, site, origins, index)).join('\n    ')}
  </ul>
</main>
<footer>
  <div class="container footer-row">
    <span>© Carera Tech</span>
    ${allProducts ? '<a href="/#produk">Semua aplikasi</a>' : `<div class="footer-links">
      <a href="/tutorial/">Tutorial ${product}</a>
      <a href="${origins.careratech}/artikel/">Semua artikel Carera Tech</a>
    </div>`}
  </div>
</footer>
</body>
</html>
`;
  const directory = resolve(output, 'artikel');
  await mkdir(directory, { recursive: true });
  await writeFile(resolve(directory, 'index.html'), html);
}
