import { buildIllustratedTutorial } from './illustrated-tutorial.mjs';

export function buildNotakuTutorial(output) {
  return buildIllustratedTutorial(output, {
    source: new URL('./notaku-tutorial.txt', import.meta.url),
    walkthroughSource: new URL('./notaku-tutorial-walkthroughs.json', import.meta.url),
    productName: 'NotaKu',
    intro: 'Ikuti langkah bergambar untuk memakai NotaKu, mulai dari menyiapkan data usaha hingga mencatat transaksi, membaca laporan, dan mencadangkan data.',
    searchPlaceholder: 'Misalnya penjualan tunai, saldo awal, atau backup',
    privacyUrl: '/privacy/',
    termsUrl: '/terms/',
    hasPlans: false,
  });
}
