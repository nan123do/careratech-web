import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  escape, indexArticleNavigation, link, listArticles, plain, readCatalog, renderArticleContent,
  renderIndex, renderScreenshot, renderSteps, tutorial, writeTutorialPages,
} from './tutorial.mjs';

function validMark(mark) {
  if (!Array.isArray(mark) || mark.length !== 4 || !mark.every(Number.isFinite)) return false;
  const [x, y, width, height] = mark;
  return x >= 0 && y >= 0 && width > 0 && height > 0 && x + width <= 100 && y + height <= 100;
}

export async function buildIllustratedTutorial(output, {
  source, walkthroughSource, productName, intro, searchPlaceholder, privacyUrl, receiptWord,
  hasPlans = true, termsUrl,
}) {
  const site = {
    brand: `<img class="app-icon" src="/assets/app-icon.webp" width="36" height="36" alt="">${escape(productName)}`,
    searchPlaceholder,
    receiptWord,
    hasPlans,
    footer: [
      ['/', productName],
      ...(hasPlans ? [['/#paket', `Paket ${productName}`]] : []),
      [privacyUrl, 'Kebijakan Privasi'],
      ...(termsUrl ? [[termsUrl, 'Ketentuan Layanan']] : []),
      ['/#bantuan', 'Bantuan'],
    ],
  };
  const { categories, articles, screenshots } = readCatalog(await readFile(source, 'utf8'), {
    requireScreenshots: false,
  });
  const sections = categories.map((category) => ({
    title: category.title,
    topics: category.groups.map((group) => ({
      title: group.title,
      path: `${category.path}#${group.id}`,
      groups: [group],
    })),
  }));
  const navigation = indexArticleNavigation(sections);
  const byPath = new Map(articles.map((article) => [article.path, article]));
  const walkthroughs = JSON.parse(await readFile(walkthroughSource, 'utf8'));
  const stepShotsByPath = new Map();
  const imageNames = new Set([...screenshots.values()].map(({ hp }) => hp.name));
  for (const article of articles) {
    const shots = walkthroughs[article.path];
    if (!Array.isArray(shots) || shots.length !== article.steps.length) {
      throw new Error(`Setiap langkah tutorial ${productName} membutuhkan gambar: ${article.path}`);
    }
    stepShotsByPath.set(article.path, shots.map((shot, index) => {
      if (!shot || !/^[a-z0-9-]+\.webp$/.test(shot.image) || typeof shot.alt !== 'string' || !shot.alt.trim() ||
          !Array.isArray(shot.marks) || !shot.marks.length || !shot.marks.every(validMark)) {
        throw new Error(`Gambar atau penanda tidak valid: ${article.path} langkah ${index + 1}`);
      }
      imageNames.add(shot.image);
      return { name: shot.image, alt: shot.alt, marks: shot.marks };
    }));
  }
  if (Object.keys(walkthroughs).length !== articles.length) {
    throw new Error(`Daftar gambar langkah tutorial ${productName} memuat artikel yang tidak dikenal.`);
  }
  await Promise.all([...imageNames].map((name) => readFile(join(output, 'assets/tutorial', name))));

  const searchIndex = articles.map((article) => ({
    title: article.title,
    path: article.path,
    section: navigation.get(article.path).section,
    topic: article.group,
    summary: plain(article.summary),
    text: plain([...article.steps, article.result].join(' ')),
  }));
  await writeFile(join(output, 'tutorial', 'index.json'), JSON.stringify(searchIndex));

  const title = `Tutorial ${productName}`;
  const pages = [{
    currentPath: tutorial,
    title,
    description: intro,
    content: `<h1>${title}</h1><p class="tutorial-lead">${intro}</p>
      ${renderIndex(sections)}`,
  }];
  for (const category of categories) {
    pages.push({
      currentPath: category.path,
      title: `${category.title} · ${title}`,
      description: category.description,
      breadcrumb: link(tutorial, 'Tutorial'),
      content: `<h1>${escape(category.title)}</h1><p class="tutorial-lead">${escape(category.description)}</p>
        ${category.groups.map(listArticles).join('\n')}`,
    });
  }
  for (const article of articles) {
    const { topic } = navigation.get(article.path);
    const shot = screenshots.get(article.screenshotId)?.hp;
    const stepShots = stepShotsByPath.get(article.path);
    const related = (article.related ?? '').split(' ').filter(Boolean).map((path) => {
      const target = byPath.get(path);
      if (!target) throw new Error(`Tautan tutorial ${productName} tidak dikenal: ${path}`);
      return `<p class="tutorial-related">${link(path, target.title)}</p>`;
    }).join('\n');
    pages.push({
      currentPath: article.path,
      title: `${article.title} · ${title}`,
      description: article.summary,
      breadcrumb: `${link(tutorial, 'Tutorial')} / ${link(article.category.path, article.category.title)} / ${link(topic.path, topic.title)}`,
      content: renderArticleContent(article, renderSteps(article.steps, stepShots), shot ? renderScreenshot(shot) : '', related),
    });
  }
  await writeTutorialPages(output, pages, sections, site);
}
