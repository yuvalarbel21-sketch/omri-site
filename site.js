// Page view tracking
(function() {
  const SUPABASE_URL = 'https://ukosuuepdpdnbuavmidd.supabase.co';
  const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVrb3N1dWVwZHBkbmJ1YXZtaWRkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODAyMjExODQsImV4cCI6MjA5NTc5NzE4NH0.lLc2UFKT5aCHW9myPb8FUymYwhdSACgfyg7uZLWaXjo';

  if (!/(^|\.)omri-adv\.co\.il$/.test(location.hostname)) return; // local preview

  // Browsers that logged into the dashboard don't count as visitors
  try { if (localStorage.getItem('noTrack') === '1') return; } catch (e) {}

  // Generate or retrieve session ID (per tab)
  let sessionId = sessionStorage.getItem('sid');
  if (!sessionId) {
    sessionId = Math.random().toString(36).substr(2, 9);
    sessionStorage.setItem('sid', sessionId);
  }

  // Generate or retrieve visitor ID (persists across visits, for unique visitors)
  let visitorId = sessionId;
  try {
    visitorId = localStorage.getItem('vid');
    if (!visitorId) {
      visitorId = Math.random().toString(36).substr(2, 12);
      localStorage.setItem('vid', visitorId);
    }
  } catch (e) {}

  const ua = navigator.userAgent;
  const device = /mobile|android|iphone|ipad/i.test(ua) ? 'mobile' : 'desktop';
  const browser = /chrome/i.test(ua) ? 'Chrome' : /firefox/i.test(ua) ? 'Firefox' : /safari/i.test(ua) ? 'Safari' : 'Other';

  fetch(`${SUPABASE_URL}/rest/v1/page_views`, {
    method: 'POST',
    headers: {
      'apikey': SUPABASE_KEY,
      'Authorization': `Bearer ${SUPABASE_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      page: window.location.pathname || '/',
      referrer: document.referrer || 'direct',
      device,
      browser,
      session_id: sessionId,
      visitor_id: visitorId
    })
  }).catch(() => {});
})();

// Accessibility widget
function toggleA11y() {
  document.getElementById('a11yPanel').classList.toggle('open');
}
document.addEventListener('click', function(e) {
  const panel = document.getElementById('a11yPanel');
  if (!panel.contains(e.target) && !e.target.closest('.fab-a11y')) {
    panel.classList.remove('open');
  }
});
function toggleClass(cls) {
  document.body.classList.toggle(cls);
  document.getElementById('btn' + cls.replace('a11y-','').charAt(0).toUpperCase() + cls.replace('a11y-','').slice(1)).classList.toggle('active');
}
function setSize(size) {
  document.body.classList.remove('a11y-large','a11y-xlarge');
  document.querySelectorAll('#sizeNormal,#sizeLarge,#sizeXlarge').forEach(b => b.classList.remove('active'));
  if (size === 'large') { document.body.classList.add('a11y-large'); document.getElementById('sizeLarge').classList.add('active'); }
  else if (size === 'xlarge') { document.body.classList.add('a11y-xlarge'); document.getElementById('sizeXlarge').classList.add('active'); }
  else { document.getElementById('sizeNormal').classList.add('active'); }
}
function resetA11y() {
  document.body.classList.remove('a11y-large','a11y-xlarge','a11y-contrast','a11y-grayscale','a11y-links');
  document.querySelectorAll('.a11y-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('sizeNormal').classList.add('active');
}
document.getElementById('sizeNormal').classList.add('active');

// Scroll-reveal
const observer = new IntersectionObserver((entries) => {
  entries.forEach(el => {
    if (el.isIntersecting) {
      el.target.classList.add('visible');
      observer.unobserve(el.target);
    }
  });
}, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

document.querySelectorAll('.reveal').forEach(el => observer.observe(el));

// Parallax (home page only)
const heroBg = document.querySelector('.hero-bg');
if (heroBg) window.addEventListener('scroll', () => {
  heroBg.style.transform = `translateY(${window.scrollY * 0.35}px)`;
}, { passive: true });

// Highlight the menu link of the section on screen (home page only)
const spyLinks = [...document.querySelectorAll('.nav-links a[href^="#"]')];
if (spyLinks.length) {
  const spySections = document.querySelectorAll('section[id]');
  const spy = () => {
    let current = 'hero';
    spySections.forEach(s => { if (spyLinks.some(a => a.getAttribute('href') === '#' + s.id) && window.scrollY >= s.offsetTop - 100) current = s.id; });
    spyLinks.forEach(a => a.classList.toggle('current', a.getAttribute('href') === '#' + current));
  };
  window.addEventListener('scroll', spy, { passive: true });
  spy();
}

// Mobile menu
(function () {
  const btn = document.querySelector('.nav-toggle'), menu = document.getElementById('navLinks');
  if (!btn || !menu) return;
  const set = open => {
    menu.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', open);
    btn.setAttribute('aria-label', open ? 'סגירת תפריט' : 'פתיחת תפריט');
  };
  btn.addEventListener('click', () => set(!menu.classList.contains('open')));
  document.addEventListener('click', e => { if (e.target.closest('#navLinks a, .nav-brand') || !e.target.closest('nav')) set(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.classList.contains('open')) { set(false); btn.focus(); }
  });
})();
