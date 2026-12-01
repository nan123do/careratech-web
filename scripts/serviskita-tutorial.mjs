import { buildIllustratedTutorial } from './illustrated-tutorial.mjs';

export function buildServiskitaTutorial(output) {
  return buildIllustratedTutorial(output, {
    source: new URL('./serviskita-tutorial.txt', import.meta.url),
    walkthroughSource: new URL('./serviskita-tutorial-walkthroughs.json', import.meta.url),
    productName: 'ServisKita',
    intro: 'Panduan langkah demi langkah untuk mencatat servis, mengatur pengingat, dan memantau biaya perawatan kendaraan di ServisKita.',
    searchPlaceholder: 'Misalnya ganti oli atau backup',
    privacyUrl: 'https://sites.google.com/view/kebijakanprivasiserviskita',
  });
}
