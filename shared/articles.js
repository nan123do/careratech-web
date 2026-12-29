(() => {
  const toolbar = document.querySelector('.article-toolbar');
  const buttons = [...toolbar.querySelectorAll('[data-article-filter]')];
  const cards = [...document.querySelectorAll('.article-grid [data-product]')];
  const count = toolbar.querySelector('.article-count');

  function render() {
    const requested = new URL(location.href).searchParams.get('aplikasi');
    const filter = buttons.some((button) => button.dataset.articleFilter === requested)
      ? requested : 'semua';

    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button.dataset.articleFilter === filter));
    }
    for (const card of cards) {
      card.hidden = filter !== 'semua' && card.dataset.product !== filter;
    }
    count.textContent = `${cards.filter((card) => !card.hidden).length} artikel`;
  }

  for (const button of buttons) {
    button.addEventListener('click', () => {
      if (button.getAttribute('aria-pressed') === 'true') return;
      const url = new URL(location.href);
      const filter = button.dataset.articleFilter;
      if (filter === 'semua') url.searchParams.delete('aplikasi');
      else url.searchParams.set('aplikasi', filter);
      history.pushState(null, '', url);
      render();
    });
  }
  addEventListener('popstate', render);
  render();
  toolbar.hidden = false;
})();
