import { buildIllustratedTutorial } from './illustrated-tutorial.mjs';

export function buildReceiptKeeperTutorial(output) {
  return buildIllustratedTutorial(output, {
    source: new URL('./receipt-keeper-tutorial.txt', import.meta.url),
    walkthroughSource: new URL('./receipt-keeper-tutorial-walkthroughs.json', import.meta.url),
    productName: 'Receipt Keeper',
    intro: 'Panduan langkah demi langkah untuk menyimpan struk, mencatat garansi, dan menemukan kembali bukti pembelian di Receipt Keeper.',
    searchPlaceholder: 'Misalnya scan struk atau tambah garansi',
    privacyUrl: 'https://sites.google.com/view/receiptkeeper-pp',
    receiptWord: 'struk',
  });
}
