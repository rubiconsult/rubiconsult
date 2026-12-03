(() => {
  'use strict';
  const one = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const html = document.documentElement;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  html.classList.add('js');

  const nav = one('#main-nav');
  const menu = one('.menu-button');
  function closeMenu() {
    nav.classList.remove('open');
    menu.setAttribute('aria-expanded', 'false');
    menu.setAttribute('aria-label', 'Abrir menu');
  }
  menu.addEventListener('click', () => {
    if (nav.classList.contains('open')) return closeMenu();
    nav.classList.add('open');
    menu.setAttribute('aria-expanded', 'true');
    menu.setAttribute('aria-label', 'Fechar menu');
  });
  document.addEventListener('click', event => {
    if (nav.classList.contains('open') && (!event.target.closest('.masthead') || event.target.closest('a'))) closeMenu();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      closeMenu();
      menu.focus();
    }
  });
  matchMedia('(min-width: 761px)').addEventListener('change', event => {
    if (event.matches) closeMenu();
  });

  const directory = one('#diretorio');
  const directoryLink = one('#open-directory');
  const search = one('#client-search');
  const brands = all('[data-client]', directory);
  directoryLink.setAttribute('role', 'button');
  directoryLink.setAttribute('aria-controls', directory.id);
  directoryLink.setAttribute('aria-expanded', 'false');
  function normalize(value) {
    return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR').trim();
  }
  function filterBrands() {
    const query = normalize(search.value);
    let count = 0;
    for (const brand of brands) {
      brand.hidden = !normalize(brand.dataset.client).includes(query);
      if (!brand.hidden) count++;
    }
    one('#client-count').textContent = count ? count + (count === 1 ? ' marca' : ' marcas') : 'Nenhuma marca encontrada.';
  }
  function showDirectory(open) {
    directory.open = open;
    directoryLink.setAttribute('aria-expanded', String(open));
    directoryLink.textContent = open ? 'Recolher as marcas' : 'Ver todas as marcas';
    if (open) {
      directory.scrollIntoView({ block: 'start', behavior: reduceMotion.matches ? 'instant' : 'smooth' });
      search.focus({ preventScroll: true });
    } else {
      search.value = '';
      filterBrands();
      directoryLink.focus({ preventScroll: true });
      one('#clientes').scrollIntoView({ block: 'start', behavior: reduceMotion.matches ? 'instant' : 'smooth' });
    }
  }
  directoryLink.addEventListener('click', event => {
    event.preventDefault();
    showDirectory(!directory.open);
  });
  directoryLink.addEventListener('keydown', event => {
    if (event.key === ' ') {
      event.preventDefault();
      directoryLink.click();
    }
  });
  search.addEventListener('input', filterBrands);
  one('.close-directory').addEventListener('click', () => showDirectory(false));

  const tabs = all('.tabs [role="tab"]');
  const panels = all('.media-panel');
  function activateTab(tab, focus = false) {
    tabs.forEach(item => {
      const current = item === tab;
      item.setAttribute('aria-selected', String(current));
      item.tabIndex = current ? 0 : -1;
      document.getElementById(item.getAttribute('aria-controls')).hidden = !current;
    });
    if (focus) tab.focus();
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activateTab(tab));
    tab.addEventListener('keydown', event => {
      let next;
      if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
      else if (event.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = tabs.length - 1;
      else return;
      event.preventDefault();
      activateTab(tabs[next], true);
    });
  });
  panels.forEach(panel => {
    const cards = all('.media-item', panel);
    const button = one('.more', panel);
    const list = one('.media-grid', panel);
    const noun = panel.dataset.noun;
    const label = noun === 'fotos' ? 'Ver todas as 6 fotos' : 'Ver todos os 18 vídeos';
    list.id = panel.id + '-lista';
    button.setAttribute('aria-controls', list.id);
    function expand(expanded) {
      cards.forEach((card, index) => { card.hidden = !expanded && index >= 3; });
      button.setAttribute('aria-expanded', String(expanded));
      button.textContent = expanded ? 'Mostrar menos ' + noun : label;
    }
    expand(false);
    button.addEventListener('click', () => {
      const expanded = button.getAttribute('aria-expanded') !== 'true';
      expand(expanded);
      const target = expanded ? one('.media-link', cards[3]) : button;
      target.focus({ preventScroll: true });
      if (expanded) cards[3].scrollIntoView({ block: 'nearest', behavior: reduceMotion.matches ? 'instant' : 'smooth' });
    });
  });
  activateTab(tabs[0]);

  const viewer = one('#viewer');
  const stage = one('#viewer-stage');
  const closeButton = one('#close-viewer');
  const originLink = one('#viewer-original');
  let group = [];
  let position = 0;
  let opener = null;

  function clearMedia() {
    const video = one('video', stage);
    if (video) {
      video.pause();
      video.removeAttribute('src');
      video.load();
    }
    stage.replaceChildren();
  }
  function renderMedia() {
    clearMedia();
    const item = group[position];
    const { kind, title, alt, source, origin } = item.dataset;
    const isPhoto = kind === 'foto';
    one('#viewer-title').textContent = title;
    one('#viewer-type').textContent = isPhoto ? 'Fotografia' : 'Vídeo · ' + origin;
    one('#viewer-position').textContent = (position + 1) + ' / ' + group.length;
    originLink.href = item.href;
    originLink.removeAttribute('download');
    originLink.textContent = isPhoto ? 'Abrir foto original' : (kind === 'youtube' ? 'Assistir no YouTube' : 'Abrir vídeo original');
    if (isPhoto) {
      const image = new Image();
      image.src = item.href;
      image.alt = alt;
      stage.append(image);
      if (item.href.startsWith('data:')) {
        originLink.download = title + '.webp';
        originLink.textContent = 'Baixar foto';
      }
      return;
    }
    if (kind === 'youtube') {
      if (location.protocol === 'file:' || location.protocol === 'data:') {
        const direct = document.createElement('a');
        direct.className = 'button button-ruby';
        direct.href = item.href;
        direct.target = '_blank';
        direct.rel = 'noopener noreferrer';
        direct.textContent = 'Reproduzir no YouTube';
        stage.append(direct);
      } else {
        const iframe = document.createElement('iframe');
        iframe.src = source + '?rel=0';
        iframe.title = title;
        iframe.referrerPolicy = 'strict-origin-when-cross-origin';
        iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
        iframe.allowFullscreen = true;
        stage.append(iframe);
      }
      return;
    }
    const video = document.createElement('video');
    video.controls = true;
    video.playsInline = true;
    video.preload = 'metadata';
    video.poster = one('img', item).src;
    video.setAttribute('aria-label', title);
    video.addEventListener('error', () => {
      if (!video.isConnected || one('.playback-note',stage)) return;
      const note = document.createElement('p');
      note.className = 'playback-note';
      note.textContent = 'Não foi possível carregar o vídeo. Você pode tentar pelo link “Abrir vídeo original”.';
      stage.append(note);
    });
    stage.append(video);
    video.src = source;
  }
  function stepMedia(change) {
    position = (position + group.length + change) % group.length;
    renderMedia();
  }
  if (typeof viewer.showModal === 'function') {
    all('.media-link').forEach(item => item.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = item;
      group = all('.media-link', item.closest('.media-panel'));
      position = group.indexOf(item);
      renderMedia();
      viewer.showModal();
      document.body.classList.add('viewing');
      closeButton.focus({ preventScroll: true });
    }));
  }
  closeButton.addEventListener('click', () => viewer.close());
  one('#viewer-prev').addEventListener('click', () => stepMedia(-1));
  one('#viewer-next').addEventListener('click', () => stepMedia(1));
  viewer.addEventListener('click', event => {
    if (event.target !== viewer) return;
    const rect = viewer.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) viewer.close();
  });
  viewer.addEventListener('keydown', event => {
    if (event.target.closest('video,iframe')) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      stepMedia(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  viewer.addEventListener('close', () => {
    clearMedia();
    document.body.classList.remove('viewing');
    if (opener) opener.focus({ preventScroll: true });
  });

  // Preserve old section fragments for visitors coming from the previous page.
  const previousSections = {
    'a-nossos-objetivos': 'sobre', 'a-areas': 'atuacao', 'a-videos': 'acervo',
    'a-fotos': 'acervo', 'a-clientes': 'clientes', 'a-contato': 'contato'
  };
  function followFragment() {
    const key = location.hash.slice(1);
    if (key === 'diretorio' && !directory.open) showDirectory(true);
    if (!Object.hasOwn(previousSections, key)) return;
    if (key === 'a-videos' || key === 'a-fotos') activateTab(one(key === 'a-videos' ? '#tab-videos' : '#tab-fotos'));
    document.getElementById(previousSections[key]).scrollIntoView({ block: 'start' });
  }
  window.addEventListener('hashchange', followFragment);
  followFragment();

  const heroFigure = one('.hero-figure');
  const heroCaption = one('#shot-caption');
  const slides = all('.hero-slide');
  const dots = all('.shot-dot');
  let slideIndex = 0;
  let slideTimer;
  let slideRequest = 0;

  function scheduleSlide() {
    window.clearTimeout(slideTimer);
    if (heroFigure.dataset.running === 'true') {
      slideTimer = window.setTimeout(() => selectSlide((slideIndex + 1) % slides.length, true), 6000);
    }
  }
  async function selectSlide(index, automatic = false) {
    const request = ++slideRequest;
    const image = one('img', slides[index]);
    if (image.decode && !image.complete) {
      try { await image.decode(); } catch { scheduleSlide(); return; }
    }
    if (request !== slideRequest || (automatic && heroFigure.dataset.running !== 'true')) return;
    slideIndex = index;
    slides.forEach((slide, i) => {
      const active = i === index;
      slide.classList.toggle('is-active', active);
      slide.setAttribute('aria-hidden', String(!active));
      dots[i].setAttribute('aria-pressed', String(active));
    });
    heroCaption.textContent = slides[index].dataset.caption;
    scheduleSlide();
  }
  dots.forEach((dot, i) => dot.addEventListener('click', () => selectSlide(i)));

  const marquee = one('.marquee');
  const rail = one('.marquee-track', marquee);
  const duplicate = one('.logo-strip', rail).cloneNode(true);
  duplicate.setAttribute('aria-hidden', 'true');
  duplicate.setAttribute('inert', '');
  all('img', duplicate).forEach(image => { image.alt = ''; });
  rail.append(duplicate);
  marquee.classList.add('is-looping');

  let keyboardNavigation = false;
  document.addEventListener('keydown', () => { keyboardNavigation = true; }, true);
  document.addEventListener('pointerdown', () => { keyboardNavigation = false; }, true);

  function manageAutoplay(area, hoverSurface, toggle, description, onChange) {
    let paused = false;
    let hovered = false;
    let keyboardFocus = false;
    let visible = !('IntersectionObserver' in window);
    function sync() {
      const running = !paused && !hovered && !keyboardFocus && visible && !document.hidden && !reduceMotion.matches;
      const label = (paused ? 'Reproduzir ' : 'Pausar ') + description;
      toggle.setAttribute('aria-label', label);
      toggle.title = label;
      toggle.classList.toggle('is-paused', paused);
      if (area.dataset.running !== String(running)) {
        area.dataset.running = String(running);
        onChange(running);
      }
    }
    toggle.addEventListener('click', () => {
      paused = !paused;
      keyboardFocus = false;
      sync();
    });
    hoverSurface.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse') { hovered = true; sync(); }
    });
    hoverSurface.addEventListener('pointerleave', () => { hovered = false; sync(); });
    area.addEventListener('focusin', event => {
      keyboardFocus = keyboardNavigation && event.target !== toggle;
      sync();
    });
    area.addEventListener('focusout', event => {
      if (!area.contains(event.relatedTarget)) { keyboardFocus = false; sync(); }
    });
    if ('IntersectionObserver' in window) {
      const visibility = new window.IntersectionObserver(entries => {
        visible = entries[entries.length - 1].isIntersecting;
        sync();
      }, { threshold: 0 });
      visibility.observe(area);
    }
    document.addEventListener('visibilitychange', sync);
    reduceMotion.addEventListener('change', sync);
    sync();
  }
  manageAutoplay(heroFigure, one('.hero-photo'), one('#alternar-fotos'), 'carrossel de fotos', running => {
    heroCaption.setAttribute('aria-live', running ? 'off' : 'polite');
    scheduleSlide();
  });
  const logoWindow = one('.marquee-window');
  manageAutoplay(marquee, logoWindow, one('#alternar-marcas'), 'faixa de marcas', () => {});
  function updateMarqueeAccess() {
    logoWindow.tabIndex = reduceMotion.matches ? 0 : -1;
    logoWindow.scrollLeft = 0;
  }
  reduceMotion.addEventListener('change', updateMarqueeAccess);
  updateMarqueeAccess();
  html.classList.add('motion-ready');

  // The text always stays on its own surface. Only the supporting photograph changes.
  const services = all('.service[data-program]');
  const programImages = all('.program-photo');
  const programCaption = one('#program-caption');
  const layout = one('.program-layout');
  const aboutVisual = one('.about-visual');
  let currentProgram = services[0].dataset.program;
  let frame = 0;
  function markProgram(name) {
    if (name === currentProgram) return;
    currentProgram = name;
    services.forEach(card => card.classList.toggle('is-current', card.dataset.program === name));
    programImages.forEach(photo => {
      const active = photo.dataset.program === name;
      photo.classList.toggle('is-current', active);
      if (active) programCaption.textContent = photo.dataset.caption;
    });
  }
  function drawScroll() {
    frame = 0;
    const height = window.innerHeight;
    const scene = layout.getBoundingClientRect();
    if (scene.top < height && scene.bottom > 0) {
      const guide = height * .48;
      let nearest = services[0];
      let distance = Infinity;
      services.forEach(card => {
        const box = card.getBoundingClientRect();
        const gap = Math.max(box.top - guide, guide - box.bottom, 0);
        if (gap < distance) { distance = gap; nearest = card; }
      });
      markProgram(nearest.dataset.program);
    }
    if (reduceMotion.matches) return;
    const images = aboutVisual.getBoundingClientRect();
    if (images.top < height && images.bottom > 0) {
      const phase = Math.max(-1, Math.min(1, (height - images.top * 2 - images.height) / (height + images.height)));
      aboutVisual.style.setProperty('--photo-shift', (phase * 11).toFixed(2) + 'px');
      aboutVisual.style.setProperty('--inset-shift', (phase * -16).toFixed(2) + 'px');
    }
  }
  function queueScroll() {
    if (!frame) frame = window.requestAnimationFrame(drawScroll);
  }
  if (typeof window.requestAnimationFrame === 'function') {
    window.addEventListener('scroll', queueScroll, { passive: true });
    window.addEventListener('resize', queueScroll, { passive: true });
    window.addEventListener('pageshow', queueScroll);
    reduceMotion.addEventListener('change', queueScroll);
    if (document.fonts) document.fonts.ready.then(queueScroll);
    queueScroll();
  }
  if ('IntersectionObserver' in window) {
    const entrance = new window.IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        if (!reduceMotion.matches && !el.matches(':focus-within')) {
          el.classList.add('reveal-' + el.dataset.entrance);
        }
        entrance.unobserve(el);
      });
    }, { rootMargin: '0px 0px -3% 0px' });
    const targets = {
      heading: '.services .section-title,.about-copy h2,.archive-bar .section-title,.contact-intro .section-title',
      image: '.media-frame,.about-main,.program-mobile-photo',
      card: '.service,.about-copy > p:not(.eyebrow),.contact-card,.footer-inner'
    };
    for (const [effect, selector] of Object.entries(targets)) {
      all(selector).forEach(el => { el.dataset.entrance = effect; entrance.observe(el); });
    }
  }
})();
