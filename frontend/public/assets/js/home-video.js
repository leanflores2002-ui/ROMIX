(() => {
  'use strict';

  const section = document.querySelector('[data-home-video]');
  if (!section) return;
  const viewport = section.querySelector('[data-hero-viewport]');
  const slides = Array.from(section.querySelectorAll('[data-hero-slide]'));
  const videoSlide = section.querySelector('[data-hero-kind="video"]');
  const video = section.querySelector('video');
  const button = section.querySelector('[data-video-toggle]');
  const prevButton = section.querySelector('[data-hero-prev]');
  const nextButton = section.querySelector('[data-hero-next]');
  const progress = section.querySelector('[data-hero-progress]');
  const label = button?.querySelector('.sr-only');
  if (!viewport || !slides.length || !video || !button || !progress) return;

  const duration = 6500;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = window.matchMedia('(max-width: 960px)');
  let current = 0;
  let timer = null;
  let inView = true;
  let ready = document.readyState === 'complete';
  let failed = false;
  const saveData = Boolean(navigator.connection?.saveData);
  let isPaused = reduced.matches || saveData;
  let wantsPlayback = !reduced.matches && !saveData;
  let touchStartX = 0;
  let touchStartY = 0;
  const progressButtons = [];

  video.muted = true;
  video.defaultMuted = true;

  function isVideoSlide() { return slides[current] === videoSlide; }

  function updateButton() {
    const playing = !isPaused;
    button.hidden = failed;
    button.dataset.playing = String(playing);
    const text = playing ? 'Pausar anuncios' : 'Reproducir anuncios';
    if (label) label.textContent = text;
    button.setAttribute('aria-label', text);
  }

  function ensureVideoSource() {
    if (video.getAttribute('src')) return;
    const size = mobile.matches ? 'mobile' : 'desktop';
    video.poster = video.dataset[size + 'Poster'];
    video.src = video.dataset[size + 'Src'];
    video.load();
  }

  async function syncVideo() {
    if (!isVideoSlide() || !ready || !inView || document.hidden || !wantsPlayback || isPaused || failed) {
      video.pause();
      return;
    }
    ensureVideoSource();
    try {
      await video.play();
      if (!isVideoSlide() || !inView || document.hidden || !wantsPlayback || isPaused) video.pause();
      updateButton();
    } catch (error) {
      if (error?.name === 'NotAllowedError') wantsPlayback = false;
      updateButton();
    }
  }

  function render() {
    slides.forEach((slide, index) => {
      const active = index === current;
      slide.classList.toggle('is-active', active);
      slide.setAttribute('aria-hidden', active ? 'false' : 'true');
      const link = slide.querySelector('a[href]');
      if (link) link.tabIndex = active ? 0 : -1;
    });
    progressButtons.forEach((progressButton, index) => {
      const active = index === current;
      progressButton.classList.toggle('is-active', active);
      if (active) progressButton.setAttribute('aria-current', 'true');
      else progressButton.removeAttribute('aria-current');
    });
    section.classList.toggle('unified-hero--lycra', slides[current].classList.contains('video-hero__slide--lycra'));
    section.classList.toggle('unified-hero--kids', slides[current].classList.contains('video-hero__slide--kids'));
    section.classList.toggle('unified-hero--offers', slides[current].classList.contains('video-hero__slide--offers'));
    updateButton();
    void syncVideo();
  }

  function resetProgress() {
    progress.classList.remove('is-running');
    progress.classList.toggle('is-paused', isPaused);
    progress.style.setProperty('--hero-duration', duration + 'ms');
    void progress.offsetWidth;
    if (!isPaused && !reduced.matches) progress.classList.add('is-running');
  }

  function stopAutoplay() {
    if (timer) {
      window.clearTimeout(timer);
      timer = null;
    }
    resetProgress();
  }

  function goTo(index) {
    current = (index + slides.length) % slides.length;
    render();
    if (!isPaused) startAutoplay();
  }

  function startAutoplay() {
    stopAutoplay();
    if (isPaused || reduced.matches || slides.length < 2) return;
    resetProgress();
    timer = window.setTimeout(() => goTo(current + 1), duration);
  }

  slides.forEach((slide, index) => {
    const progressButton = document.createElement('button');
    progressButton.type = 'button';
    progressButton.className = 'video-hero__progress-item' + (index === 0 ? ' is-active' : '');
    progressButton.setAttribute('aria-label', 'Mostrar anuncio ' + (index + 1));
    progressButton.innerHTML = '<span aria-hidden="true"></span>';
    progressButton.addEventListener('click', () => goTo(index));
    progress.appendChild(progressButton);
    progressButtons.push(progressButton);
  });

  button.hidden = false;
  button.addEventListener('click', () => {
    isPaused = !isPaused;
    wantsPlayback = true;
    updateButton();
    if (isPaused) {
      stopAutoplay();
      video.pause();
    } else {
      startAutoplay();
      void syncVideo();
    }
  });

  prevButton?.addEventListener('click', () => goTo(current - 1));
  nextButton?.addEventListener('click', () => goTo(current + 1));

  viewport.addEventListener('touchstart', (event) => {
    const touch = event.changedTouches?.[0];
    if (!touch) return;
    touchStartX = touch.clientX;
    touchStartY = touch.clientY;
  }, { passive: true });
  viewport.addEventListener('touchend', (event) => {
    const touch = event.changedTouches?.[0];
    if (!touch) return;
    const deltaX = touch.clientX - touchStartX;
    const deltaY = touch.clientY - touchStartY;
    if (Math.abs(deltaX) < 36 || Math.abs(deltaX) <= Math.abs(deltaY)) return;
    goTo(deltaX < 0 ? current + 1 : current - 1);
  }, { passive: true });

  video.addEventListener('playing', () => {
    section.classList.add('has-video-frame');
    updateButton();
  });
  video.addEventListener('pause', updateButton);
  video.addEventListener('error', () => {
    if (!video.error) return;
    failed = true;
    video.pause();
    section.classList.remove('has-video-frame');
    updateButton();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopAutoplay();
    else if (!isPaused) startAutoplay();
    void syncVideo();
  });

  const onReducedMotionChange = () => {
    if (reduced.matches) {
      isPaused = true;
      stopAutoplay();
    }
    updateButton();
    void syncVideo();
  };
  if (typeof reduced.addEventListener === 'function') reduced.addEventListener('change', onReducedMotionChange);
  else if (typeof reduced.addListener === 'function') reduced.addListener(onReducedMotionChange);

  const onViewportChange = () => {
    if (!video.getAttribute('src')) return;
    video.pause();
    video.removeAttribute('src');
    video.load();
    failed = false;
    button.hidden = false;
    section.classList.remove('has-video-frame');
    updateButton();
    void syncVideo();
  };
  if (typeof mobile.addEventListener === 'function') mobile.addEventListener('change', onViewportChange);
  else if (typeof mobile.addListener === 'function') mobile.addListener(onViewportChange);

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      inView = entries[0].isIntersecting;
      void syncVideo();
    }, { threshold: 0.1 });
    observer.observe(section);
  }

  const start = () => {
    ready = true;
    if ('requestIdleCallback' in window) window.requestIdleCallback(() => { void syncVideo(); }, { timeout: 1000 });
    else window.setTimeout(() => { void syncVideo(); }, 0);
    startAutoplay();
  };

  render();
  updateButton();
  if (ready) start();
  else window.addEventListener('load', start, { once: true });
})();
