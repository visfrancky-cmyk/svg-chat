(function () {
  const C = window.TEST_CONFIG || {};
  const niche = document.body.dataset.niche;
  document.querySelectorAll('[data-brand]').forEach(e => e.textContent = C.brandName);
  const f = document.getElementById('lead'), msg = document.getElementById('msg');
  f.addEventListener('submit', async e => {
    e.preventDefault();
    const email = f.email.value.trim();
    if (C.formEndpoint) {
      try {
        const r = await fetch(C.formEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, niche }) });
        if (!r.ok) throw 0;
        msg.className = 'ok'; msg.textContent = 'Merci ! Vérifie ta boîte mail.'; f.reset();
      } catch (_) { msg.textContent = "Erreur d'envoi, réessaie dans un instant."; }
    } else if (C.contactEmail) {
      location.href = 'mailto:' + C.contactEmail + '?subject=' + encodeURIComponent('Kit gratuit – ' + niche) + '&body=' + encodeURIComponent('Je veux recevoir le kit gratuit. Mon email : ' + email);
    } else {
      msg.textContent = "L'inscription n'est pas encore branchée (config.js).";
    }
  });
  const buy = document.getElementById('buy'), url = (C.checkoutUrl || {})[niche];
  if (buy) { if (url) buy.href = url; else buy.style.display = 'none'; }
})();
