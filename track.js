// Anonymous heatmap tracking: which parts are read, and where people click.
// Never records anything typed into the form.
(function () {
  var URL_ = 'https://ukosuuepdpdnbuavmidd.supabase.co/rest/v1/site_events';
  window.siteTrack = function () {};
  if (window.top !== window.self || navigator.webdriver) return; // dashboard preview, bots
  if (!/(^|\.)omri-adv\.co\.il$/.test(location.hostname)) return; // local testing
  var sid, vid;
  try {
    if (localStorage.getItem('noTrack') === '1') return;
    sid = sessionStorage.getItem('sid');
    vid = localStorage.getItem('vid') || sid;
  } catch (e) {}
  if (!sid) return;

  var KEY = document.currentScript.dataset.key;
  var device = /mobile|android|iphone|ipad/i.test(navigator.userAgent) ? 'mobile' : 'desktop';

  var home = !!document.getElementById('contactForm'); // the heatmap covers the home page only

  function send(type, extra) {
    var row = { session_id: sid, visitor_id: vid, device: device, type: type };
    for (var k in extra) row[k] = extra[k];
    fetch(URL_, {
      method: 'POST', keepalive: true,
      headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(row)
    }).catch(function () {});
  }
  window.siteTrack = send;
  send('start');

  // ── Clicks ──
  // Positions are stored relative to the clicked element (e.g. "hero#3"), so they
  // line up on every screen size. dashboard.html uses the same PARTS list.
  var PARTS = 'a,button,input,select,textarea,h1,h2,h3,p,.service-card,.about-tag,.hero-portrait';
  function zoneOf(el) {
    var z = el.closest('nav, section[id], footer');
    if (!z) return null;
    var name = z.id || z.tagName.toLowerCase(), part = el.closest(PARTS);
    var i = part && z.contains(part) ? Array.prototype.indexOf.call(z.querySelectorAll(PARTS), part) : -1;
    return i < 0 ? { el: z, name: name } : { el: part, name: name + '#' + i };
  }
  function nameOf(el) {
    var a = el.closest('a, button, input, select, textarea, label');
    if (!a) return null;
    var href = a.getAttribute('href') || '';
    if (/^tel:/.test(href)) return 'phone';
    if (/wa\.me/.test(href)) return 'whatsapp';
    if (/^mailto:/.test(href)) return 'email';
    if (/maps\.google/.test(href)) return 'map';
    if (a.closest('.a11y-panel, .fab-a11y')) return 'accessibility';
    if (a.matches('input, select, textarea, label')) return 'form field';
    return (a.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60) || null;
  }
  document.addEventListener('click', function (e) {
    if (!(e.target instanceof Element)) return;
    var out = { target: nameOf(e.target) }, z = home && zoneOf(e.target);
    if (!home && !/^(phone|whatsapp|email)$/.test(out.target)) return;
    if (z && e.detail > 0) { // detail 0 = keyboard, no position
      var r = z.el.getBoundingClientRect();
      out.zone = z.name;
      out.x = Math.min(1, Math.max(0, +((e.clientX - r.left) / r.width).toFixed(4)));
      out.y = Math.min(1, Math.max(0, +((e.clientY - r.top) / r.height).toFixed(4)));
    }
    if (out.target || out.zone) send('click', out);
  }, true);

  var form = document.getElementById('contactForm'), started = false;
  if (form) form.addEventListener('input', function () {
    if (!started) { started = true; send('form_start'); }
  });

  // ── Reading time: every section is split into 10 bands; each second adds
  //    to the bands currently on screen. Pauses after 30s without activity. ──
  var bands = {}, secs = 0, sentOnce = false, last = Date.now();
  ['scroll', 'pointermove', 'pointerdown', 'keydown', 'touchmove'].forEach(function (ev) {
    addEventListener(ev, function () { last = Date.now(); }, { passive: true });
  });
  if (!home) return;
  var zones = document.querySelectorAll('section[id], footer');
  setInterval(function () {
    if (document.hidden || Date.now() - last > 30000) return;
    secs++;
    zones.forEach(function (z) {
      var r = z.getBoundingClientRect();
      for (var i = 0; i < 10; i++) {
        var y = r.top + r.height * (i + 0.5) / 10;
        if (y > 0 && y < innerHeight) {
          var k = (z.id || 'footer') + ':' + i;
          bands[k] = (bands[k] || 0) + 1;
        }
      }
    });
    // Sent during the visit too: requests made while a page closes can get lost.
    if (secs >= (sentOnce ? 15 : 4)) flush();
  }, 1000);
  function flush() {
    if (!secs) return;
    send('read', { secs: secs, bands: bands });
    bands = {}; secs = 0; sentOnce = true;
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) flush(); });
  addEventListener('pagehide', flush);
})();
