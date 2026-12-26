(() => {
  const hero = document.querySelector('#showcase');
  const selector = hero.querySelector('.selector');
  const stage = hero.querySelector('.stage');
  const image = stage.querySelector('img');
  const choices = Array.from(selector.querySelectorAll('a'));
  const slides = choices.map(choice => document.querySelector(choice.hash));
  if (!slides.length || slides.some(entry => !entry)) return;

  let current = 0;
  const buttons = choices.map((choice, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-controls', 'sorotan-aplikasi');
    button.append(...choice.childNodes);
    button.addEventListener('click', () => show(index));
    choice.replaceWith(button);
    return button;
  });

  // Each field has one shared grid cell. Inactive variants reserve their
  // natural size at the current width, including when the user zooms in.
  const copy = hero.querySelector('.slide-copy');
  copy.querySelector('.slide-label').remove();
  const fields = Array.from(copy.children, original => {
    const slot = document.createElement('div');
    slot.className = 'slide-field';
    original.replaceWith(slot);
    return { slot, original };
  });
  const panels = slides.map(entry => {
    const nodes = fields.map(({ original, slot }) => {
      const node = original.cloneNode(true);
      slot.append(node);
      return node;
    });
    const [heading, summary, actions] = nodes;
    heading.textContent = entry.dataset.title;
    summary.textContent = entry.dataset.summary;
    for (const actionSelector of ['.start-guide', '.play-badge']) {
      const target = actions.querySelector(actionSelector);
      const source = entry.querySelector('.entry-links ' + actionSelector);
      if (source) target.replaceWith(source.cloneNode(true));
      else target.remove();
    }
    return nodes;
  });

  function show(index) {
    current = (index + slides.length) % slides.length;
    const entry = slides[current];
    const data = entry.dataset;
    panels.forEach((nodes, i) => nodes.forEach(node => {
      node.inert = i !== current;
    }));
    stage.dataset.product = entry.id;
    image.src = data.cover;
    image.alt = data.alt;
    const prop = stage.querySelector('.prop');
    prop.replaceChildren();
    const template = entry.querySelector('template');
    if (template) prop.append(template.content.cloneNode(true));
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === current)));
  }

  selector.addEventListener('keydown', event => {
    const i = buttons.indexOf(event.target);
    if (i < 0) return;
    const targets = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: slides.length - 1 };
    if (!Object.hasOwn(targets, event.key)) return;
    event.preventDefault();
    show(targets[event.key]);
    buttons[current].focus({ preventScroll: true });
  });

  let start;
  stage.addEventListener('touchstart', event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  stage.addEventListener('touchcancel', () => { start = null; });
  stage.addEventListener('touchend', event => {
    if (!start) return;
    const dx = event.changedTouches[0].clientX - start.clientX;
    const dy = event.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) show(current + (dx < 0 ? 1 : -1));
    start = null;
  }, { passive: true });

  show(0);
})();
