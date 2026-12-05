(function () {
  const C = window.TEST_CONFIG || {};
  const niche = document.body.dataset.niche;
  document.querySelectorAll('[data-brand]').forEach(e => e.textContent = C.brandName);
  const f = document.getElementById('lead'), msg = document.getElementById('msg');
  if (f) f.addEventListener('submit', async e => {
    e.preventDefault();
    const email = f.email.value.trim();
    if (!C.formEmail) { msg.textContent = "L'inscription n'est pas encore branchée."; return; }
    msg.textContent = 'Envoi…';
    try {
      const r = await fetch('https://formsubmit.co/ajax/' + encodeURIComponent(C.formEmail), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ email, niche, _subject: 'Nouvelle inscription – ' + niche, _captcha: 'false', _template: 'table' })
      });
      if (!r.ok) throw 0;
      location.href = 'merci.html';
    } catch (_) { msg.textContent = "Erreur d'envoi, réessaie dans un instant."; }
  });
  const buy = document.getElementById('buy'), url = (C.checkoutUrl || {})[niche];
  if (buy) { if (url) buy.href = url; else buy.style.display = 'none'; }
})();
