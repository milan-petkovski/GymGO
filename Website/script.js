import './input.css';

/* ==================================================================
   GymGo - Animation, Support Tickets & Analytics System
   ================================================================== */

const SUPABASE_BASE_URL = 'https://vsnvcwbltztstvagxdpe.supabase.co';
const SUPABASE_TICKETS_URL = `${SUPABASE_BASE_URL}/rest/v1/support_tickets`;
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_jhGGofItjzp11Gt30cQ-3w_vVGjRaDS';

// Forward legacy password recovery links landing on / to /reset-password.html
(function forwardRecoveryHashIfNeeded() {
  const hash = window.location.hash || '';
  const search = window.location.search || '';
  const path = window.location.pathname || '/';
  const isRecovery = hash.includes('type=recovery') || search.includes('type=recovery');
  if (isRecovery && !path.includes('reset-password')) {
    window.location.replace(`/reset-password.html${search}${hash}`);
  }
})();

function trackEvent(eventName, params = {}) {
  if (typeof window.gymgoTrack === 'function') {
    window.gymgoTrack(eventName, params);
  } else if (typeof window.gtag === 'function') {
    window.gtag('event', eventName, params);
  }
}

// Register GSAP plugins safely
if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined' && typeof ScrollToPlugin !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);
}

// --- GLOBAL CONFIG ---
const EASE = {
  smooth: 'power3.out',
  elastic: 'elastic.out(1, 0.5)',
  expo: 'expo.out',
  back: 'back.out(1.7)',
  circ: 'circ.out',
  snap: 'power4.out',
  butter: 'power2.out'
};

let isMobile = window.innerWidth <= 1024;

window.addEventListener('resize', () => {
  const wasMobile = isMobile;
  isMobile = window.innerWidth <= 1024;
  if (wasMobile !== isMobile && typeof ScrollTrigger !== 'undefined') {
    ScrollTrigger.refresh();
  }
}, { passive: true });

// -------- PRELOADER FAILSAFE --------
let preloaderCompleted = false;
setTimeout(() => {
  if (preloaderCompleted) return;
  preloaderCompleted = true;
  const preloader = document.getElementById('preloader');
  if (preloader) preloader.classList.add('hidden');
  document.body.classList.add('is-loaded');
  document.documentElement.classList.add('is-loaded');
  if (window.location.pathname !== '/' && window.location.pathname !== '/index.html') {
    document.body.classList.add('is-subpage');
  }
  document.querySelectorAll('.reveal').forEach((el) => el.classList.add('active'));
  initFAQAccordion();
  initNavbarEffects();
}, 4000);

// -------- PRELOADER --------
const runInitialReveal = () => {
  if (preloaderCompleted) return;
  preloaderCompleted = true;
  const preloader = document.getElementById('preloader');
  const logo = document.querySelector('.preloader-logo');
  const percentText = document.getElementById('preloaderPercent');

  const hasHero = document.querySelector('.hero');
  if (hasHero && typeof gsap !== 'undefined') {
    const heroTag = hasHero.querySelector('.hero-tag');
    const heroH1 = hasHero.querySelector('h1');
    const heroDesc = hasHero.querySelector('.hero-desc');
    const heroActions = hasHero.querySelector('.hero-actions');
    const heroHighlights = hasHero.querySelector('.hero-highlights');
    const heroImg = hasHero.querySelector('.hero-phone img');
    const hItems = hasHero.querySelectorAll('.h-item');
    const hDividers = hasHero.querySelectorAll('.h-divider');

    if (heroTag) gsap.set(heroTag, { opacity: 0, y: 30 });
    if (heroH1) gsap.set(heroH1, { opacity: 0, y: 60 });
    if (heroDesc) gsap.set(heroDesc, { opacity: 0, y: 30 });
    if (heroActions) gsap.set(heroActions, { opacity: 0, y: 30 });
    if (heroHighlights) gsap.set(heroHighlights, { opacity: 0, y: 30 });
    if (heroImg) gsap.set(heroImg, { opacity: 0, y: 60, scale: 0.9, rotateY: 15, transformPerspective: 1200 });
    if (hItems.length) gsap.set(hItems, { opacity: 0, x: -20 });
    if (hDividers.length) gsap.set(hDividers, { opacity: 0, scaleY: 0 });
  }

  if (!preloader || !percentText || typeof gsap === 'undefined') {
    document.body.classList.add('is-loaded');
    document.documentElement.classList.add('is-loaded');
    if (window.location.pathname !== '/' && window.location.pathname !== '/index.html') {
      document.body.classList.add('is-subpage');
    }
    if (hasHero && typeof gsap !== 'undefined') {
      gsap.to('.hero-tag', { opacity: 1, y: 0, duration: 0.8, ease: EASE.smooth, delay: 0.2 });
      gsap.to('.hero h1', { opacity: 1, y: 0, duration: 1.2, ease: 'power4.out', delay: 0.4 });
      gsap.to('.hero-phone img', { opacity: 1, y: 0, scale: 1, rotateY: 0, duration: 1.4, ease: EASE.butter, delay: 0.3 });
      gsap.to('.hero-desc', { opacity: 1, y: 0, duration: 0.8, ease: EASE.smooth, delay: 0.6 });
      gsap.to('.hero-actions', { opacity: 1, y: 0, duration: 0.8, ease: EASE.smooth, delay: 0.7 });
      gsap.to('.hero-highlights', { opacity: 1, y: 0, duration: 0.8, ease: EASE.smooth, delay: 0.8 });
      gsap.to('.h-item', { opacity: 1, x: 0, duration: 0.6, stagger: 0.15, ease: EASE.back, delay: 0.9 });
      gsap.to('.h-divider', { opacity: 1, scaleY: 1, duration: 0.4, stagger: 0.1, ease: EASE.smooth, delay: 1 });
    }
    initAllAnimations();
    return;
  }

  const tl = gsap.timeline();
  tl.to(logo, { opacity: 1, scale: 1, duration: 0.8, ease: EASE.back });

  const count = { val: 0 };
  gsap.to(count, {
    val: 100,
    duration: 2.2,
    ease: 'power2.inOut',
    onUpdate: () => {
      if (percentText) {
        percentText.innerText = Math.floor(count.val).toString().padStart(2, '0') + '%';
      }
    },
    onComplete: () => {
      const exitTl = gsap.timeline();

      exitTl
        .to(logo, { y: -20, opacity: 0, duration: 0.4, ease: 'power2.in' })
        .add(() => preloader.classList.add('exit'))
        .add('heroStart', '+=0.5')
        .to('.hero-tag', { opacity: 1, y: 0, duration: 0.8, ease: EASE.smooth }, 'heroStart')
        .to('.hero h1', { opacity: 1, y: 0, duration: 1.2, ease: 'power4.out' }, 'heroStart+=0.15')
        .to('.hero-desc', { opacity: 1, y: 0, duration: 0.8, ease: EASE.smooth }, 'heroStart+=0.35')
        .to('.hero-phone img', { opacity: 1, y: 0, scale: 1, rotateY: 0, duration: 1.4, ease: EASE.butter }, 'heroStart+=0.2')
        .to('.hero-actions', { opacity: 1, y: 0, duration: 0.8, ease: EASE.smooth }, 'heroStart+=0.5')
        .to('.hero-highlights', { opacity: 1, y: 0, duration: 0.8, ease: EASE.smooth }, 'heroStart+=0.6')
        .fromTo('.h-item',
          { opacity: 0, x: -20 },
          { opacity: 1, x: 0, duration: 0.6, stagger: 0.15, ease: EASE.back },
          'heroStart+=0.7'
        );

      exitTl.to('.h-divider', {
        opacity: 1, scaleY: 1,
        duration: 0.4, stagger: 0.1, ease: EASE.smooth
      }, 'heroStart+=0.9');

      exitTl.add(() => {
        preloader.classList.add('hidden');
        document.body.classList.add('is-loaded');
        document.documentElement.classList.add('is-loaded');

        initAllAnimations();

        gsap.to('.hero-phone img', {
          y: '+=20',
          duration: 3,
          ease: 'sine.inOut',
          yoyo: true,
          repeat: -1
        });
      });
    }
  });
};

if (document.readyState === 'complete') {
  runInitialReveal();
} else {
  window.addEventListener('load', runInitialReveal);
}

// -----------------------------------------------------------------------------
// MASTER ANIMATION INITIALIZATION
// -----------------------------------------------------------------------------
function initAllAnimations() {
  initFAQAccordion();

  if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') {
    document.querySelectorAll('.reveal').forEach(el => el.classList.add('active'));
    initNavbarEffects();
    return;
  }

  // Clear CSS .reveal state - GSAP takes full control
  const reveals = document.querySelectorAll('.reveal');
  if (reveals.length > 0) {
    gsap.set(reveals, { opacity: 1, y: 0, scale: 1, clearProps: 'transform' });
  }

  ScrollTrigger.getAll().forEach(t => {
    if (t.vars.id !== 'preloader') t.kill();
  });

  ScrollTrigger.refresh();

  initSectionHeaders();
  initSubpageHero();
  initGenericReveals();
  initFeatureCards();
  initShowcaseSections();
  initTechSection();
  initMarqueeBand();
  initPremiumCards();
  initTestimonials();
  initFAQAnimations();
  initDownloadCTA();
  initFooter();
  initParallaxEffects();
  initNavbarEffects();
}

// -----------------------------------------------------------------------------
// 1. SECTION HEADERS - Split Reveal
// -----------------------------------------------------------------------------
function initSectionHeaders() {
  const headers = document.querySelectorAll('.features-header, .premium-header, .testimonials-header, .faq-header');

  headers.forEach(header => {
    const tag = header.querySelector('.section-tag');
    const title = header.querySelector('.section-title');
    const desc = header.querySelector('.section-desc');

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: header,
        start: 'top 85%',
        toggleActions: 'play none none none'
      }
    });

    if (tag) tl.fromTo(tag,
      { opacity: 0, y: 30, scale: 0.9 },
      { opacity: 1, y: 0, scale: 1, duration: 0.8, ease: EASE.back }
    );

    if (title) tl.fromTo(title,
      { opacity: 0, y: 50, clipPath: 'inset(0 0 100% 0)' },
      { opacity: 1, y: 0, clipPath: 'inset(0 0 0% 0)', duration: 1.2, ease: EASE.expo },
      '-=0.5'
    );

    if (desc) tl.fromTo(desc,
      { opacity: 0, y: 30 },
      { opacity: 1, y: 0, duration: 0.8, ease: EASE.smooth },
      '-=0.6'
    );
  });
}

// -----------------------------------------------------------------------------
// 1.1 SUBPAGE HERO - Entrance
// -----------------------------------------------------------------------------
function initSubpageHero() {
  const hero = document.querySelector('.support-hero, .legal-content');
  if (!hero) return;

  const tag = hero.querySelector('.section-tag');
  const title = hero.querySelector('h1, .section-title');
  const desc = hero.querySelector('.section-desc, p');

  const tl = gsap.timeline({ delay: 0.2 });

  if (tag) tl.fromTo(tag,
    { opacity: 0, y: 20, scale: 0.9 },
    { opacity: 1, y: 0, scale: 1, duration: 0.8, ease: EASE.back }
  );

  if (title) tl.fromTo(title,
    { opacity: 0, y: 40, clipPath: 'inset(0 0 100% 0)' },
    { opacity: 1, y: 0, clipPath: 'inset(0 0 0% 0)', duration: 1.2, ease: EASE.expo },
    '-=0.6'
  );

  if (desc) tl.fromTo(desc,
    { opacity: 0, y: 20 },
    { opacity: 1, y: 0, duration: 0.8, ease: EASE.smooth },
    '-=0.8'
  );
}

// -----------------------------------------------------------------------------
// 1.2 GENERIC REVEALS - Remaining .reveal items
// -----------------------------------------------------------------------------
function initGenericReveals() {
  const items = document.querySelectorAll('.reveal:not(.section-tag):not(.section-title):not(.section-desc):not(.feature-card):not(.premium-card):not(.faq-item):not(.showcase-img):not(.showcase-content):not(.marquee-band)');

  items.forEach(item => {
    gsap.fromTo(item,
      { opacity: 0, y: 20, scale: 0.98 },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 0.8,
        ease: EASE.smooth,
        scrollTrigger: {
          trigger: item,
          start: 'top 92%',
          toggleActions: 'play none none none'
        }
      }
    );
  });
}

// -----------------------------------------------------------------------------
// 2. FEATURE CARDS
// -----------------------------------------------------------------------------
function initFeatureCards() {
  const grid = document.querySelector('.features-grid');
  if (!grid) return;

  const cards = grid.querySelectorAll('.feature-card');

  cards.forEach((card, i) => {
    gsap.set(card, {
      opacity: 0,
      y: 80,
      scale: 0.92,
      rotateX: 8,
      transformPerspective: 1000,
      transformOrigin: 'center bottom'
    });

    gsap.to(card, {
      opacity: 1,
      y: 0,
      scale: 1,
      rotateX: 0,
      duration: 1.2,
      delay: i * 0.12,
      ease: EASE.expo,
      scrollTrigger: {
        trigger: grid,
        start: 'top 80%',
        toggleActions: 'play none none none'
      }
    });

    const icon = card.querySelector('.feature-icon');
    const h3 = card.querySelector('h3');
    const p = card.querySelector('p');
    const link = card.querySelector('.feature-link');

    const innerTl = gsap.timeline({
      scrollTrigger: {
        trigger: card,
        start: 'top 85%',
        toggleActions: 'play none none none'
      }
    });

    if (icon) innerTl.fromTo(icon,
      { scale: 0, rotation: -45 },
      { scale: 1, rotation: 0, duration: 0.8, ease: EASE.elastic, delay: i * 0.12 + 0.3 }
    );

    if (h3) innerTl.fromTo(h3,
      { opacity: 0, x: -20 },
      { opacity: 1, x: 0, duration: 0.6, ease: EASE.smooth },
      '-=0.4'
    );

    if (p) innerTl.fromTo(p,
      { opacity: 0 },
      { opacity: 1, duration: 0.5, ease: EASE.butter },
      '-=0.3'
    );

    if (link) innerTl.fromTo(link,
      { opacity: 0, x: -15 },
      { opacity: 1, x: 0, duration: 0.5, ease: EASE.smooth },
      '-=0.2'
    );
  });
}

// -----------------------------------------------------------------------------
// 3. SHOWCASE SECTIONS - Split Reveals
// -----------------------------------------------------------------------------
function initShowcaseSections() {
  document.querySelectorAll('.showcase').forEach(section => {
    const imgWrap = section.querySelector('.showcase-img');
    const img = section.querySelector('.showcase-img img');
    const contentWrap = section.querySelector('.showcase-content');
    const isReverse = section.querySelector('.showcase-grid.reverse');

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: section,
        start: 'top 75%',
        toggleActions: 'play none none none'
      }
    });

    if (imgWrap && img) {
      const xDir = isReverse ? 80 : -80;
      gsap.set(imgWrap, { opacity: 0, x: xDir });
      tl.to(imgWrap, { opacity: 1, x: 0, duration: 0.01 });
      tl.fromTo(img,
        { opacity: 0, x: xDir, scale: 0.85, rotateY: isReverse ? -10 : 10 },
        { opacity: 1, x: 0, scale: 1, rotateY: 0, duration: 1.4, ease: EASE.expo },
        '<'
      );
      tl.to(imgWrap, { opacity: 1, x: 0, duration: 1.4, ease: EASE.expo }, '<');
    }

    if (contentWrap) {
      gsap.set(contentWrap, { opacity: 0, y: 40 });
      tl.to(contentWrap, { opacity: 1, y: 0, duration: 0.01 }, '<+0.2');

      const tag = contentWrap.querySelector('.section-tag');
      const title = contentWrap.querySelector('.section-title');
      const desc = contentWrap.querySelector('.section-desc');
      const listItems = contentWrap.querySelectorAll('.showcase-list li');

      tl.to(contentWrap, { opacity: 1, y: 0, duration: 1, ease: EASE.expo }, '<');

      if (tag) tl.fromTo(tag,
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 0.6, ease: EASE.smooth },
        '-=0.7'
      );

      if (title) tl.fromTo(title,
        { opacity: 0, y: 40, clipPath: 'inset(0 0 100% 0)' },
        { opacity: 1, y: 0, clipPath: 'inset(0 0 0% 0)', duration: 1, ease: EASE.expo },
        '-=0.4'
      );

      if (desc) tl.fromTo(desc,
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 0.7, ease: EASE.smooth },
        '-=0.5'
      );

      if (listItems.length) {
        tl.fromTo(listItems,
          { opacity: 0, x: -30 },
          { opacity: 1, x: 0, duration: 0.6, stagger: 0.1, ease: EASE.back },
          '-=0.3'
        );
      }
    }
  });
}

// -----------------------------------------------------------------------------
// 4. TECH SECTION - Dark Entry
// -----------------------------------------------------------------------------
function initTechSection() {
  const section = document.querySelector('.app-preview');
  if (!section) return;

  const contentWrap = section.querySelector('.app-preview-content');
  const tag = section.querySelector('.section-tag');
  const title = section.querySelector('.section-title');
  const desc = section.querySelector('.section-desc');
  const items = section.querySelectorAll('.tech-item');

  if (contentWrap) gsap.set(contentWrap, { opacity: 1, y: 0 });

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: section,
      start: 'top 70%',
      toggleActions: 'play none none none'
    }
  });

  if (tag) tl.fromTo(tag,
    { opacity: 0, y: 30, letterSpacing: '15px' },
    { opacity: 1, y: 0, letterSpacing: '5px', duration: 1, ease: EASE.expo }
  );

  if (title) tl.fromTo(title,
    { opacity: 0, y: 60, scale: 0.9 },
    { opacity: 1, y: 0, scale: 1, duration: 1.2, ease: EASE.expo },
    '-=0.7'
  );

  if (desc) tl.fromTo(desc,
    { opacity: 0, y: 30 },
    { opacity: 1, y: 0, duration: 0.8, ease: EASE.smooth },
    '-=0.6'
  );

  items.forEach((item, i) => {
    const icon = item.querySelector('.tech-icon');

    tl.fromTo(item,
      { opacity: 0, y: 60 },
      { opacity: 1, y: 0, duration: 0.8, ease: EASE.back },
      `-=${0.6 - i * 0.1}`
    );

    if (icon) tl.fromTo(icon,
      { scale: 0, rotation: -90 },
      { scale: 1, rotation: 0, duration: 0.8, ease: EASE.elastic },
      '-=0.6'
    );
  });
}

// -----------------------------------------------------------------------------
// 4b. MARQUEE BAND - Scroll Triggered Entrance
// -----------------------------------------------------------------------------
function initMarqueeBand() {
  const band = document.querySelector('.stats-band');
  if (!band) return;

  gsap.fromTo(band,
    { opacity: 0, scaleX: 0.9 },
    {
      opacity: 1,
      scaleX: 1,
      duration: 1.2,
      ease: EASE.expo,
      scrollTrigger: {
        trigger: band,
        start: 'top 90%',
        toggleActions: 'play none none none'
      }
    }
  );
}

// -----------------------------------------------------------------------------
// 5. PREMIUM CARDS - Cascade
// -----------------------------------------------------------------------------
function initPremiumCards() {
  const grid = document.querySelector('.premium-grid');
  if (!grid) return;

  const cards = grid.querySelectorAll('.premium-card');

  cards.forEach((card, i) => {
    gsap.set(card, {
      opacity: 0,
      y: 70,
      scale: 0.9,
      rotateX: 5,
      transformPerspective: 800
    });

    gsap.to(card, {
      opacity: 1,
      y: 0,
      scale: 1,
      rotateX: 0,
      duration: 1,
      delay: i * 0.1,
      ease: EASE.expo,
      scrollTrigger: {
        trigger: grid,
        start: 'top 80%',
        toggleActions: 'play none none none'
      }
    });

    const icon = card.querySelector('.p-icon');
    if (icon) {
      gsap.fromTo(icon,
        { scale: 0 },
        {
          scale: 1,
          duration: 0.7,
          ease: EASE.elastic,
          delay: i * 0.1 + 0.5,
          scrollTrigger: {
            trigger: grid,
            start: 'top 80%',
            toggleActions: 'play none none none'
          }
        }
      );
    }
  });

  const footer = document.querySelector('.premium-footer');
  if (footer) {
    gsap.fromTo(footer,
      { opacity: 0, y: 40, scale: 0.95 },
      {
        opacity: 1, y: 0, scale: 1,
        duration: 1, ease: EASE.back,
        scrollTrigger: {
          trigger: footer,
          start: 'top 90%',
          toggleActions: 'play none none none'
        }
      }
    );
  }
}

// -----------------------------------------------------------------------------
// 6. TESTIMONIALS - Card Fan
// -----------------------------------------------------------------------------
function initTestimonials() {
  const grid = document.querySelector('.testimonials-grid');
  if (!grid) return;

  const cards = grid.querySelectorAll('.testimonial-card');

  cards.forEach((card, i) => {
    gsap.fromTo(card,
      {
        opacity: 0,
        y: 60,
        rotateZ: i === 0 ? -3 : i === 2 ? 3 : 0,
        scale: 0.9
      },
      {
        opacity: 1,
        y: 0,
        rotateZ: 0,
        scale: 1,
        duration: 1.2,
        delay: i * 0.15,
        ease: EASE.expo,
        scrollTrigger: {
          trigger: grid,
          start: 'top 80%',
          toggleActions: 'play none none none'
        }
      }
    );

    const stars = card.querySelectorAll('.testimonial-stars svg, .testimonial-stars i');
    if (stars.length > 0) {
      gsap.fromTo(stars,
        { opacity: 0, scale: 0, rotation: -180 },
        {
          opacity: 1,
          scale: 1,
          rotation: 0,
          duration: 0.5,
          stagger: 0.08,
          ease: EASE.back,
          delay: i * 0.15 + 0.5,
          scrollTrigger: {
            trigger: grid,
            start: 'top 80%',
            toggleActions: 'play none none none'
          }
        }
      );
    }
  });
}

// -----------------------------------------------------------------------------
// 7. FAQ - Accordion & Scroll Entrance
// -----------------------------------------------------------------------------
let faqInitialized = false;
function initFAQAccordion() {
  if (faqInitialized) return;
  faqInitialized = true;

  const items = document.querySelectorAll('.faq-item');
  items.forEach(item => {
    const question = item.querySelector('.faq-q');
    if (question) {
      question.setAttribute('aria-expanded', 'false');
      question.addEventListener('click', () => {
        const isActive = item.classList.contains('active');
        items.forEach(other => {
          other.classList.remove('active');
          const otherBtn = other.querySelector('.faq-q');
          if (otherBtn) otherBtn.setAttribute('aria-expanded', 'false');
        });
        if (!isActive) {
          item.classList.add('active');
          question.setAttribute('aria-expanded', 'true');
        }
      });
    }
  });
}

function initFAQAnimations() {
  const items = document.querySelectorAll('.faq-item');
  items.forEach((item, i) => {
    gsap.fromTo(item,
      { opacity: 0, x: i % 2 === 0 ? -40 : 40, scale: 0.95 },
      {
        opacity: 1,
        x: 0,
        scale: 1,
        duration: 0.8,
        delay: i * 0.1,
        ease: EASE.expo,
        scrollTrigger: {
          trigger: item,
          start: 'top 90%',
          toggleActions: 'play none none none'
        }
      }
    );
  });
}

// -----------------------------------------------------------------------------
// 8. DOWNLOAD CTA - Grand Reveal
// -----------------------------------------------------------------------------
function initDownloadCTA() {
  const section = document.querySelector('.download');
  if (!section) return;

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: section,
      start: 'top 75%',
      toggleActions: 'play none none none'
    }
  });

  tl.fromTo(section.querySelector('.section-tag'),
    { opacity: 0, y: 30 },
    { opacity: 1, y: 0, duration: 0.8, ease: EASE.smooth }
  );

  tl.fromTo(section.querySelector('.section-title'),
    { opacity: 0, y: 60, scale: 0.85 },
    { opacity: 1, y: 0, scale: 1, duration: 1.2, ease: EASE.expo },
    '-=0.5'
  );

  tl.fromTo(section.querySelector('.section-desc'),
    { opacity: 0, y: 30 },
    { opacity: 1, y: 0, duration: 0.8, ease: EASE.smooth },
    '-=0.6'
  );

  const storeBtn = section.querySelector('.store-btn');
  if (storeBtn) {
    tl.fromTo(storeBtn,
      { opacity: 0, y: 30, scale: 0.9 },
      { opacity: 1, y: 0, scale: 1, duration: 0.8, ease: EASE.back },
      '-=0.3'
    );
  }
}

// -----------------------------------------------------------------------------
// 9. FOOTER - Elegant Rise
// -----------------------------------------------------------------------------
function initFooter() {
  const footer = document.querySelector('.footer');
  if (!footer) return;

  const cols = footer.querySelectorAll('.footer-col');
  const info = footer.querySelector('.footer-info');
  const bottom = footer.querySelector('.footer-bottom');

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: footer,
      start: 'top 85%',
      toggleActions: 'play none none none'
    }
  });

  if (info) tl.fromTo(info,
    { opacity: 0, y: 40 },
    { opacity: 1, y: 0, duration: 0.8, ease: EASE.smooth }
  );

  cols.forEach((col) => {
    tl.fromTo(col,
      { opacity: 0, y: 30 },
      { opacity: 1, y: 0, duration: 0.6, ease: EASE.smooth },
      '-=0.4'
    );

    const links = col.querySelectorAll('a');
    if (links.length > 0) {
      tl.fromTo(links,
        { opacity: 0, x: -10 },
        { opacity: 1, x: 0, duration: 0.4, stagger: 0.06, ease: EASE.smooth },
        '-=0.3'
      );
    }
  });

  if (bottom) tl.fromTo(bottom,
    { opacity: 0 },
    { opacity: 1, duration: 0.6, ease: EASE.smooth },
    '-=0.2'
  );
}

// -----------------------------------------------------------------------------
// 10. PARALLAX EFFECTS - Subtle Depth
// -----------------------------------------------------------------------------
function initParallaxEffects() {
  const heroPhone = document.querySelector('.hero-phone');
  if (heroPhone) {
    gsap.to(heroPhone, {
      y: -80,
      ease: 'none',
      force3D: true,
      scrollTrigger: {
        trigger: '.hero',
        start: 'top top',
        end: 'bottom top',
        scrub: 1.5
      }
    });
  }

  document.querySelectorAll('.showcase-img img').forEach(img => {
    gsap.to(img, {
      y: -40,
      ease: 'none',
      force3D: true,
      scrollTrigger: {
        trigger: img.closest('.showcase'),
        start: 'top bottom',
        end: 'bottom top',
        scrub: 2
      }
    });
  });

  document.querySelectorAll('.glow-blob').forEach((blob, i) => {
    gsap.to(blob, {
      y: -120 * (i + 1) * 0.3,
      ease: 'none',
      force3D: true,
      scrollTrigger: {
        trigger: 'body',
        start: 'top top',
        end: 'bottom bottom',
        scrub: 3
      }
    });
  });

  document.querySelectorAll('.section-tag').forEach(tag => {
    gsap.to(tag, {
      y: -15,
      ease: 'none',
      scrollTrigger: {
        trigger: tag,
        start: 'top bottom',
        end: 'bottom top',
        scrub: 2
      }
    });
  });
}

// -----------------------------------------------------------------------------
// 11. NAVBAR - Smart Scroll Effects
// -----------------------------------------------------------------------------
function initNavbarEffects() {
  const navbar = document.getElementById('navbar') || document.querySelector('.nav');
  if (!navbar || navbar.dataset.scrollBound === '1') return;
  navbar.dataset.scrollBound = '1';

  const applyScrollState = () => {
    const currentScroll = window.scrollY;
    if (currentScroll > 60 || document.body.classList.contains('is-subpage')) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
  };

  applyScrollState();
  window.addEventListener('scroll', applyScrollState, { passive: true });
}

// -----------------------------------------------------------------------------
// MOBILE MENU
// -----------------------------------------------------------------------------
const hamburgerBtn = document.getElementById('hamburgerBtn');
const mobileMenu = document.getElementById('mobileMenu');
const closeMenu = document.getElementById('closeMenu');

if (hamburgerBtn && mobileMenu) {
  hamburgerBtn.addEventListener('click', () => {
    mobileMenu.classList.add('open');
    document.body.style.overflow = 'hidden';

    if (typeof gsap !== 'undefined') {
      gsap.fromTo(mobileMenu.querySelectorAll('a'),
        { opacity: 0, y: 30, scale: 0.8 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.6,
          stagger: 0.08,
          ease: EASE.back,
          delay: 0.15
        }
      );
    }
  });
}
if (closeMenu && mobileMenu) {
  closeMenu.addEventListener('click', () => {
    mobileMenu.classList.remove('open');
    document.body.style.overflow = '';
  });
}

// -----------------------------------------------------------------------------
// SMOOTH SCROLL & SUBJECT PRESELECTION
// -----------------------------------------------------------------------------
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function (e) {
    const href = this.getAttribute('href');
    const selectSubject = this.getAttribute('data-select-subject');
    if (selectSubject) {
      const subjectSelect = document.getElementById('supportSubject');
      if (subjectSelect) {
        subjectSelect.value = selectSubject;
      }
    }

    if (!href || href === '#') return;

    try {
      const target = document.querySelector(href);
      if (target) {
        e.preventDefault();
        if (typeof gsap !== 'undefined') {
          gsap.to(window, {
            duration: 1,
            scrollTo: { y: target, offsetY: 100 },
            ease: 'power4.inOut'
          });
        } else {
          target.scrollIntoView({ behavior: 'smooth' });
        }

        if (mobileMenu) {
          mobileMenu.classList.remove('open');
          document.body.style.overflow = '';
        }
      }
    } catch (err) {
      console.warn('Invalid scroll target:', href);
    }
  });
});

// Back to Top link
const backToTopBtn = document.getElementById('backToTopLink');
if (backToTopBtn) {
  backToTopBtn.addEventListener('click', (e) => {
    e.preventDefault();
    if (typeof gsap !== 'undefined') {
      gsap.to(window, { duration: 1.1, scrollTo: 0, ease: 'power4.inOut' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });
}

// -----------------------------------------------------------------------------
// SUPABASE SUPPORT TICKET SUBMISSION HELPER
// -----------------------------------------------------------------------------
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SUPPORT_COOLDOWN_MS = 30000;
const LAST_TICKET_TS_KEY = 'gymgo_last_ticket_ts';

function getRemainingSupportCooldownSec() {
  try {
    const lastTs = Number(sessionStorage.getItem(LAST_TICKET_TS_KEY) || 0);
    if (Number.isFinite(lastTs) && lastTs > 0) {
      const elapsed = Date.now() - lastTs;
      if (elapsed >= 0 && elapsed < SUPPORT_COOLDOWN_MS) {
        return Math.ceil((SUPPORT_COOLDOWN_MS - elapsed) / 1000);
      }
    }
  } catch {
    // Ignore storage restrictions
  }
  return 0;
}

function markSupportTicketSubmitted() {
  try {
    sessionStorage.setItem(LAST_TICKET_TS_KEY, String(Date.now()));
  } catch {
    // Ignore storage restrictions
  }
}

async function postSupportTicket(payload) {
  const response = await fetch(SUPABASE_TICKETS_URL, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal'
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    let errorDetail = `HTTP ${response.status}`;
    try {
      const errJson = await response.json();
      if (errJson && errJson.message) {
        errorDetail = errJson.message;
      }
    } catch {
      // Ignore empty response body
    }
    throw new Error(errorDetail);
  }
}

// -----------------------------------------------------------------------------
// MAIN SUPPORT FORM (#mainSupportForm on support.html)
// -----------------------------------------------------------------------------
function initMainSupportForm() {
  const form = document.getElementById('mainSupportForm');
  if (!form) return;

  const feedbackEl = document.getElementById('supportFormFeedback');
  const submitBtn = document.getElementById('mainSupportSubmit');
  const submitText = document.getElementById('mainSupportSubmitText');
  const subjectSelect = document.getElementById('supportSubject');

  // Preselect Account Deletion if navigated with ?topic=account-deletion
  const params = new URLSearchParams(window.location.search);
  const topic = (params.get('topic') || params.get('subject') || '').toLowerCase();
  if (subjectSelect && (topic.includes('delete') || topic.includes('deletion'))) {
    subjectSelect.value = 'Account Deletion';
  }

  const controls = Array.from(form.querySelectorAll('input:not([type="hidden"]):not([name="bot-field"]), select, textarea'));

  const setFieldValidity = (control, isValid) => {
    control.classList.toggle('user-invalid-fallback', !isValid);
    control.setAttribute('aria-invalid', isValid ? 'false' : 'true');
    const errId = control.dataset.error;
    if (errId) {
      const errNode = document.getElementById(errId);
      if (errNode) {
        errNode.classList.toggle('visible', !isValid);
      }
      if (!isValid) {
        control.setAttribute('aria-describedby', errId);
      } else {
        control.removeAttribute('aria-describedby');
      }
    }
  };

  const checkControl = (control) => {
    const val = control.value.trim();
    if (control.type === 'email') {
      return val.length > 0 && EMAIL_PATTERN.test(val);
    }
    const minLen = Number(control.getAttribute('minlength')) || 1;
    return val.length >= minLen;
  };

  controls.forEach(control => {
    control.setAttribute('aria-invalid', 'false');
    let touched = false;

    control.addEventListener('blur', () => {
      if (control.value.trim().length > 0 || touched) {
        touched = true;
        setFieldValidity(control, checkControl(control));
      }
    });

    control.addEventListener('input', () => {
      touched = true;
      if (control.getAttribute('aria-invalid') === 'true' && checkControl(control)) {
        setFieldValidity(control, true);
      }
    });

    control.addEventListener('change', () => {
      touched = true;
      setFieldValidity(control, checkControl(control));
    });
  });

  const renderBanner = (type, message) => {
    if (!feedbackEl) return;
    feedbackEl.textContent = '';
    feedbackEl.className = `form-feedback visible ${type}`;

    const textSpan = document.createElement('span');
    textSpan.textContent = message;
    feedbackEl.appendChild(textSpan);
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (feedbackEl) {
      feedbackEl.className = 'form-feedback';
      feedbackEl.textContent = '';
    }

    // Honeypot check
    const botField = form.querySelector('input[name="bot-field"]');
    if (botField && botField.value.trim() !== '') {
      renderBanner('success', 'Thank you. Your support inquiry has been received.');
      form.reset();
      return;
    }

    let firstInvalid = null;
    controls.forEach(control => {
      const valid = checkControl(control);
      setFieldValidity(control, valid);
      if (!valid && !firstInvalid) {
        firstInvalid = control;
      }
    });

    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    const cooldownSec = getRemainingSupportCooldownSec();
    if (cooldownSec > 0) {
      renderBanner('error', `Please wait ${cooldownSec}s before sending another request.`);
      return;
    }

    const name = document.getElementById('supportName').value.trim().slice(0, 100);
    const email = document.getElementById('supportEmail').value.trim().slice(0, 150);
    const subject = (document.getElementById('supportSubject').value.trim() || 'General Support').slice(0, 200);
    const message = document.getElementById('supportMessage').value.trim().slice(0, 3000);

    if (submitBtn) submitBtn.disabled = true;
    if (submitText) submitText.textContent = 'Sending...';

    try {
      await postSupportTicket({
        name,
        email,
        subject,
        message,
        source: 'website'
      });

      markSupportTicketSubmitted();

      renderBanner(
        'success',
        'Your ticket has been submitted to GymGo Support. We will reply to ' + email + ' shortly.'
      );

      trackEvent('generate_lead', {
        event_category: 'conversion',
        event_label: 'Support Form Submit',
        inquiry_type: subject
      });

      form.reset();
      controls.forEach(c => setFieldValidity(c, true));
    } catch (err) {
      console.error('Support ticket submission error:', err);
      renderBanner(
        'error',
        'Unable to submit your request right now. Please try again in a moment or email contact@milanwebportal.com directly.'
      );
    } finally {
      if (submitBtn) submitBtn.disabled = false;
      if (submitText) submitText.textContent = 'Send Inquiry';
    }
  });
}

// -----------------------------------------------------------------------------
// FLOATING QUICK SUPPORT WIDGET (#chatWidget across all 4 pages)
// -----------------------------------------------------------------------------
function initQuickSupportWidget() {
  const chatWidget = document.getElementById('chatWidget');
  const supportToggle = document.getElementById('supportToggle');
  const closeWidget = document.getElementById('closeWidget');
  const triggerChat = document.getElementById('triggerChat');
  const quickForm = document.getElementById('quickSupportForm');
  const chatMessages = document.getElementById('chatMessages');
  const nameInput = document.getElementById('widgetName');
  const emailInput = document.getElementById('widgetEmail');
  const messageInput = document.getElementById('widgetMessage');
  const errorBox = document.getElementById('widgetError');
  const sendBtn = document.getElementById('widgetSendBtn');

  if (!chatWidget) return;

  // Restore saved session contact details if available
  try {
    const savedName = sessionStorage.getItem('gymgo_support_name');
    const savedEmail = sessionStorage.getItem('gymgo_support_email');
    if (savedName && nameInput && !nameInput.value) nameInput.value = savedName;
    if (savedEmail && emailInput && !emailInput.value) emailInput.value = savedEmail;
  } catch {
    // Ignore storage restrictions
  }

  const setOpen = (open) => {
    chatWidget.classList.toggle('active', open);
    if (supportToggle) {
      supportToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    if (open) {
      setTimeout(() => {
        if (nameInput && !nameInput.value.trim()) nameInput.focus();
        else if (emailInput && !emailInput.value.trim()) emailInput.focus();
        else if (messageInput) messageInput.focus();
      }, 100);
    }
  };

  if (supportToggle) {
    supportToggle.addEventListener('click', (e) => {
      e.preventDefault();
      setOpen(!chatWidget.classList.contains('active'));
    });
  }

  if (triggerChat) {
    triggerChat.addEventListener('click', (e) => {
      e.preventDefault();
      setOpen(true);
    });
  }

  if (closeWidget) {
    closeWidget.addEventListener('click', () => {
      setOpen(false);
      if (supportToggle) supportToggle.focus();
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && chatWidget.classList.contains('active')) {
      setOpen(false);
      if (supportToggle) supportToggle.focus();
    }
  });

  if (!quickForm || !chatMessages || !nameInput || !emailInput || !messageInput) return;

  const showWidgetError = (msg) => {
    if (!errorBox) return;
    if (!msg) {
      errorBox.textContent = '';
      errorBox.classList.remove('visible');
    } else {
      errorBox.textContent = msg;
      errorBox.classList.add('visible');
    }
  };

  const appendBubble = (role, text) => {
    const bubble = document.createElement('div');
    bubble.className = `chat-bubble ${role}`;
    bubble.textContent = text;
    chatMessages.appendChild(bubble);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  };

  [nameInput, emailInput, messageInput].forEach(el => {
    el.addEventListener('input', () => showWidgetError(''));
  });

  // IME-safe Enter-to-send on message textarea
  messageInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      quickForm.requestSubmit();
    }
  });

  quickForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    showWidgetError('');

    const hp = quickForm.querySelector('input[name="widget_hp"]');
    if (hp && hp.value.trim() !== '') {
      messageInput.value = '';
      appendBubble('bot', 'Thank you. Your message has been received.');
      return;
    }

    const cooldownSec = getRemainingSupportCooldownSec();
    if (cooldownSec > 0) {
      showWidgetError(`Please wait ${cooldownSec}s before sending another message.`);
      return;
    }

    const name = nameInput.value.trim().slice(0, 100);
    const email = emailInput.value.trim().slice(0, 150);
    const message = messageInput.value.trim().slice(0, 2000);

    if (name.length < 2) {
      showWidgetError('Please enter your name (at least 2 characters).');
      nameInput.focus();
      return;
    }

    if (!EMAIL_PATTERN.test(email)) {
      showWidgetError('Please enter a valid email address.');
      emailInput.focus();
      return;
    }

    if (message.length < 5) {
      showWidgetError('Please enter a message (at least 5 characters).');
      messageInput.focus();
      return;
    }

    const sendLabel = sendBtn ? sendBtn.querySelector('span') : null;
    if (sendBtn) sendBtn.disabled = true;
    if (sendLabel) sendLabel.textContent = 'Sending';

    try {
      await postSupportTicket({
        name,
        email,
        subject: 'Quick Support Widget',
        message,
        source: 'widget'
      });

      markSupportTicketSubmitted();

      try {
        sessionStorage.setItem('gymgo_support_name', name);
        sessionStorage.setItem('gymgo_support_email', email);
      } catch {
        // Ignore storage restrictions
      }

      appendBubble('user', message);
      appendBubble(
        'bot',
        `Thanks, ${name}! Your message has been sent to GymGo Support. Our team will reply to ${email} shortly.`
      );

      messageInput.value = '';

      trackEvent('generate_lead', {
        event_category: 'conversion',
        event_label: 'Quick Support Widget Submit'
      });
    } catch (err) {
      console.error('Widget ticket error:', err);
      showWidgetError('Could not send message. Please try again or email contact@milanwebportal.com.');
    } finally {
      if (sendBtn) sendBtn.disabled = false;
      if (sendLabel) sendLabel.textContent = 'Send';
    }
  });
}

// -----------------------------------------------------------------------------
// PASSWORD RESET FORM (#resetPasswordForm on reset-password.html)
// -----------------------------------------------------------------------------
function initResetPasswordForm() {
  const form = document.getElementById('resetPasswordForm');
  if (!form) return;

  const feedbackEl = document.getElementById('resetPasswordFeedback');
  const passwordInput = document.getElementById('newPasswordInput');
  const confirmInput = document.getElementById('confirmPasswordInput');
  const passwordErr = document.getElementById('newPasswordError');
  const confirmErr = document.getElementById('confirmPasswordError');
  const submitBtn = document.getElementById('resetPasswordSubmit');
  const submitText = document.getElementById('resetPasswordSubmitText');

  const showFeedback = (type, message) => {
    if (!feedbackEl) return;
    feedbackEl.className = `form-feedback ${type}`;
    feedbackEl.textContent = message;
  };

  const hashParams = new URLSearchParams((window.location.hash || '').replace(/^#/, ''));
  const queryParams = new URLSearchParams(window.location.search || '');

  const urlError =
    hashParams.get('error_description') ||
    queryParams.get('error_description') ||
    hashParams.get('error') ||
    queryParams.get('error');

  let recoveryAccessToken = hashParams.get('access_token') || '';
  const recoveryTokenHash = queryParams.get('token_hash') || hashParams.get('token_hash') || '';
  const recoveryType = (hashParams.get('type') || queryParams.get('type') || '').toLowerCase();

  // Scrub recovery credentials from URL immediately so they never remain in browser history
  if (window.location.hash || window.location.search) {
    try {
      window.history.replaceState(null, '', window.location.pathname);
    } catch {
      // Ignore history API restrictions
    }
  }

  if (urlError) {
    showFeedback(
      'error',
      `${urlError.replace(/\+/g, ' ')}. Please request a new password reset link from the GymGo app.`
    );
    if (submitBtn) submitBtn.disabled = true;
    return;
  }

  if (!recoveryAccessToken && !recoveryTokenHash) {
    showFeedback(
      'error',
      'This password reset link is missing or expired. Open the GymGo mobile app and tap "Forgot Password" to request a fresh link.'
    );
    if (submitBtn) submitBtn.disabled = true;
    return;
  }

  if (recoveryType && recoveryType !== 'recovery') {
    showFeedback('error', 'Invalid password recovery link type.');
    if (submitBtn) submitBtn.disabled = true;
    return;
  }

  const validateFields = () => {
    const pw = passwordInput ? passwordInput.value : '';
    const confirm = confirmInput ? confirmInput.value : '';
    const pwValid = pw.length >= 8;
    const matchValid = pwValid && confirm === pw;

    if (passwordErr) passwordErr.classList.toggle('visible', !pwValid);
    if (confirmErr) confirmErr.classList.toggle('visible', pwValid && !matchValid);
    return pwValid && matchValid;
  };

  passwordInput?.addEventListener('input', () => {
    if (passwordErr?.classList.contains('visible')) validateFields();
  });
  confirmInput?.addEventListener('input', () => {
    if (confirmErr?.classList.contains('visible')) validateFields();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validateFields()) return;

    const newPassword = passwordInput.value;
    if (submitBtn) submitBtn.disabled = true;
    if (submitText) submitText.textContent = 'Updating...';

    try {
      let tokenToUse = recoveryAccessToken;

      if (!tokenToUse && recoveryTokenHash) {
        const verifyRes = await fetch(`${SUPABASE_BASE_URL}/auth/v1/verify`, {
          method: 'POST',
          headers: {
            apikey: SUPABASE_PUBLISHABLE_KEY,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            token_hash: recoveryTokenHash,
            type: 'recovery',
          }),
        });
        const verifyJson = await verifyRes.json().catch(() => ({}));
        if (!verifyRes.ok || !verifyJson?.access_token) {
          throw new Error(
            verifyJson?.error_description ||
              verifyJson?.msg ||
              'Reset link expired. Please request a new link in the GymGo app.'
          );
        }
        tokenToUse = verifyJson.access_token;
      }

      const updateRes = await fetch(`${SUPABASE_BASE_URL}/auth/v1/user`, {
        method: 'PUT',
        headers: {
          apikey: SUPABASE_PUBLISHABLE_KEY,
          Authorization: `Bearer ${tokenToUse}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ password: newPassword }),
      });

      const updateJson = await updateRes.json().catch(() => ({}));
      if (!updateRes.ok) {
        throw new Error(
          updateJson?.msg ||
            updateJson?.error_description ||
            updateJson?.message ||
            'Could not update password. Your reset link may have expired.'
        );
      }

      recoveryAccessToken = '';
      form.reset();
      form.style.display = 'none';
      showFeedback(
        'success',
        'Your password has been updated successfully! You can now open the GymGo mobile app and sign in with your new password.'
      );
    } catch (err) {
      showFeedback(
        'error',
        err?.message || 'Unable to update password. Please request a new reset link in the GymGo app.'
      );
      if (submitBtn) submitBtn.disabled = false;
      if (submitText) submitText.textContent = 'Update Password';
    }
  });
}

// Dynamic copyright year across all pages
document.querySelectorAll('[data-current-year]').forEach((el) => {
  el.textContent = String(new Date().getFullYear());
});

// Initialize support, reset-password modules & icons
initMainSupportForm();
initQuickSupportWidget();
initResetPasswordForm();

if (typeof lucide !== 'undefined') {
  lucide.createIcons();
}

// -----------------------------------------------------------------------------
// GA4 EVENT TRACKING SYSTEM
// -----------------------------------------------------------------------------
document.addEventListener('DOMContentLoaded', () => {
  // 1. Download Events
  const downloadElements = document.querySelectorAll('a[href*="play.google.com"]');
  downloadElements.forEach(el => {
    el.addEventListener('click', () => {
      const location = el.closest('nav') ? 'navbar' : (el.closest('.hero') ? 'hero' : 'content');
      trackEvent('download_click', {
        event_category: 'conversion',
        event_label: 'Google Play Store',
        location
      });
    });
  });

  // 2. Navigation & Feature Exploration
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', () => {
      const target = link.getAttribute('href').substring(1);
      if (target) {
        trackEvent('navigation_click', { target_section: target });
      }
    });
  });

  // 3. Support Visit
  document.querySelectorAll('a[href*="support.html"]').forEach(supportLink => {
    supportLink.addEventListener('click', () => {
      trackEvent('support_visit', { event_category: 'engagement' });
    });
  });

  // 4. Feature Card Interactions
  document.querySelectorAll('.feature-card').forEach(card => {
    card.addEventListener('click', () => {
      const featureTitle = card.querySelector('h3')?.innerText || 'unknown_feature';
      trackEvent('feature_view_detail', { feature_name: featureTitle });
    });
  });

  // 5. Section Visibility
  if ('IntersectionObserver' in window) {
    const sectionObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          trackEvent('section_view', {
            section_name: entry.target.id || entry.target.className
          });
          sectionObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });

    document.querySelectorAll('section[id]').forEach(section => sectionObserver.observe(section));
  }
});
