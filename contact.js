// Contact form: sends the home page form, and opens the same form as a pop-up
// from contact buttons on every page, so visitors never leave where they are.
(function () {
  const KEY = document.currentScript.dataset.key;

  async function send(form, fromPage) {
    const val = n => form.elements[n].value.trim() || null;
    const data = { full_name: val('fullName'), phone: val('phone'), email: val('email'), subject: val('subject'), message: val('message') };
    const res = await fetch('https://ukosuuepdpdnbuavmidd.supabase.co/rest/v1/contact_submissions', {
      method: 'POST',
      headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error('contact form: ' + res.status);
    if (window.siteTrack) window.siteTrack('form_sent');

    // Email Omri. The inquiry is already saved, so a failed email doesn't block the visitor.
    await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        access_key: '5c0edf59-efc2-480e-a13e-a50a99a556f8',
        subject: 'פנייה חדשה מהאתר | עו"ד עומרי דהן ארבל',
        from_name: 'אתר עו"ד עומרי דהן ארבל',
        'שם מלא': data.full_name,
        'טלפון': data.phone,
        'אימייל': data.email || 'לא צוין',
        'נושא': data.subject || 'לא צוין',
        'הודעה': data.message || '',
        ...(fromPage && { 'נשלח מהעמוד': fromPage })
      })
    }).catch(() => {});
  }

  function wire(form, done, fromPage) {
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const btn = form.querySelector('.submit-btn');
      btn.dataset.label ??= btn.textContent;
      btn.textContent = 'שולח...';
      btn.disabled = true;
      try {
        await send(form, fromPage);
      } catch (err) {
        console.error(err);
        btn.textContent = 'שגיאה, נסו שוב';
        btn.disabled = false;
        return;
      }
      btn.textContent = btn.dataset.label;
      btn.disabled = false;
      done();
    });
  }

  const home = document.getElementById('contactForm');
  if (home) wire(home, () => {
    if (!window.HTMLDialogElement) { window.location.href = 'thank-you.html'; return; }
    home.reset();
    if (!dlg) build();
    dlg.showModal();
    showDone();
  });

  // ── Pop-up ──
  let dlg, showDone;
  function build() {
    dlg = document.createElement('dialog');
    dlg.className = 'contact-dialog';
    dlg.setAttribute('aria-labelledby', 'cpTitle');
    dlg.innerHTML = `
      <div class="contact-dialog-inner">
        <button type="button" class="contact-dialog-close" aria-label="סגירה">✕</button>
        <div class="cp-form">
          <h2 id="cpTitle">השאירו פרטים ונחזור אליכם</h2>
          <form>
            <div class="form-row">
              <div class="form-group"><label for="cpName"><span class="req">*</span>שם מלא</label><input type="text" id="cpName" name="fullName" placeholder="ישראל ישראלי" autocomplete="name" required /></div>
              <div class="form-group"><label for="cpPhone"><span class="req">*</span>טלפון</label><input type="tel" id="cpPhone" name="phone" placeholder="050-000-0000" autocomplete="tel" required /></div>
            </div>
            <div class="form-group"><label for="cpEmail">אימייל</label><input type="email" id="cpEmail" name="email" placeholder="your@email.com" autocomplete="email" /></div>
            <div class="form-group"><label for="cpSubject">נושא הפנייה</label>
              <select id="cpSubject" name="subject">
                <option value="">בחרו נושא...</option>
                <option>רכישה / מכירה של נכס</option>
                <option>חוזה שכירות</option>
                <option>העברה בין-דורית</option>
                <option>צוואה / ירושה</option>
                <option>סכסוך מקרקעין</option>
                <option>ליווי חברה</option>
                <option>אחר</option>
              </select></div>
            <div class="form-group"><label for="cpMessage">הודעה</label><textarea id="cpMessage" name="message" placeholder="ספרו לנו בקצרה על הנושא שברצונכם לטפל בו..."></textarea></div>
            <button type="submit" class="submit-btn">שלחו פנייה</button>
            <p class="form-privacy">המידע שנמסר ישמש לצורך חזרה אליכם בלבד. אנו שומרים על פרטיות המידע שלכם ולא נעביר אותו לצד שלישי.</p>
          </form>
        </div>
        <div class="cp-done" hidden tabindex="-1">
          <div class="cp-check" aria-hidden="true">✓</div>
          <h2>תודה על פנייתך!</h2>
          <p>קיבלנו את הפנייה שלך ונחזור אליך בהקדם האפשרי.</p>
          <button type="button" class="btn-primary cp-back">${home ? 'חזרה לאתר' : 'חזרה לקריאה'}</button>
        </div>
      </div>`;
    document.body.append(dlg);
    const form = dlg.querySelector('form'), done = dlg.querySelector('.cp-done'), formBox = dlg.querySelector('.cp-form');
    let started = false;
    form.addEventListener('input', () => {
      if (!started) { started = true; if (window.siteTrack) window.siteTrack('form_start'); }
    });
    showDone = () => { formBox.hidden = true; done.hidden = false; done.focus(); };
    wire(form, () => { form.reset(); showDone(); }, document.title);
    dlg.querySelector('.contact-dialog-close').onclick = dlg.querySelector('.cp-back').onclick = () => dlg.close();
    // Clicking outside closes it; what was typed is kept for next time
    dlg.addEventListener('mousedown', e => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', () => { formBox.hidden = false; done.hidden = true; });
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href="/#contact"], a.btn-primary[href="#contact"]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || !window.HTMLDialogElement) return;
    e.preventDefault();
    if (!dlg) build();
    const subject = dlg.querySelector('#cpSubject');
    if (a.dataset.subject && !subject.value) subject.value = a.dataset.subject;
    dlg.showModal();
  });
})();
