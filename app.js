// Panier, filtres et commande WhatsApp de LASHÉO.
// La logique pure (calculs, messages, validation) est dans cart-core.js (testée).
(() => {
  'use strict';
  const C = window.CONFIG;
  const Core = window.CartCore;
  const $ = id => document.getElementById(id);
  const BASE = document.documentElement.dataset.base || '';
  const KEY = 'lasheo_cart';
  const OLD_KEY = 'laco_cart'; // ancienne clé, migrée au premier chargement

  let products = [];
  let cart = {};
  let activeCat = 'Tout';
  let lastFocus = null;

  const readStored = () => {
    try { return JSON.parse(localStorage.getItem(KEY) || localStorage.getItem(OLD_KEY) || '{}'); } catch (e) { return {}; }
  };
  const persist = () => {
    try { localStorage.setItem(KEY, JSON.stringify(cart)); localStorage.removeItem(OLD_KEY); } catch (e) { /* stockage indisponible : le panier reste en mémoire */ }
  };

  const announce = msg => {
    const el = $('status');
    if (!el) return;
    el.textContent = '';
    setTimeout(() => { el.textContent = msg; }, 50);
  };
  const plural = (n, one, many) => `${n} ${n > 1 ? many : one}`;

  // ----- panier -----
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function renderCart() {
    const s = Core.summarize(cart, products);
    $('cartCount').textContent = s.count;
    $('cartTotal').textContent = Core.formatMoney(s.totalCents);
    $('cartItems').innerHTML = s.lines.length
      ? s.lines.map(l => `
        <div class="line">
          <div class="n">${esc(l.name)}<br><small>${Core.formatMoney(l.unitCents)} l’unité</small></div>
          <div class="qty" role="group" aria-label="Quantité de ${esc(l.name)}">
            <button type="button" data-dec="${esc(l.id)}" aria-label="Retirer une unité de ${esc(l.name)}">−</button>
            <span aria-live="off">${l.qty}</span>
            <button type="button" data-inc="${esc(l.id)}" aria-label="Ajouter une unité de ${esc(l.name)}">+</button>
          </div>
          <div class="lt">${Core.formatMoney(l.lineCents)}</div>
        </div>`).join('')
      : '<p class="empty-cart">Votre panier est vide.</p>';
    $('order').disabled = s.count === 0;
    $('clear').hidden = s.count === 0;
    if (lastFocus) {
      const sel = lastFocus.kind === 'inc' ? `[data-inc="${CSS.escape(lastFocus.id)}"]` : `[data-dec="${CSS.escape(lastFocus.id)}"]`;
      const target = $('cartItems').querySelector(sel) || $('cartItems').querySelector('button');
      if (target) target.focus();
      lastFocus = null;
    }
  }
  function updateCart(next, message) {
    cart = next;
    persist();
    renderCart();
    if (message) announce(message);
  }
  const productName = id => (products.find(p => p.id === id) || {}).name || '';

  function addProduct(id) {
    if (!products.length) { announce('Le catalogue est en cours de chargement, réessayez dans un instant.'); return; }
    const next = Core.addToCart(cart, id, products);
    if (next === cart) { announce('Ce produit n’est pas disponible.'); return; }
    const s = Core.summarize(next, products);
    updateCart(next, `${productName(id)} ajouté au panier. Panier : ${plural(s.count, 'article', 'articles')}.`);
  }

  // ----- fenêtre du panier (balise <dialog> : focus piégé, Échap, fond inerte) -----
  const dlg = () => $('cart');
  function openCart() {
    const d = dlg();
    if (!d.open) d.showModal();
    $('orderError').hidden = true;
  }
  function closeCart() { if (dlg().open) dlg().close(); }

  // ----- filtres et recherche -----
  function applyFilters() {
    const grid = $('grid');
    if (!grid) return;
    const query = $('search') ? $('search').value : '';
    const words = Core.normalizeText(query).trim().split(/\s+/).filter(Boolean);
    let shown = 0;
    grid.querySelectorAll('.card').forEach(card => {
      const okCat = activeCat === 'Tout' || card.dataset.cat === activeCat;
      const okText = words.every(w => (card.dataset.search || '').includes(w));
      card.hidden = !(okCat && okText);
      if (!card.hidden) shown++;
    });
    $('empty').hidden = shown > 0;
    if (query || activeCat !== 'Tout') announce(shown ? `${plural(shown, 'produit affiché', 'produits affichés')}.` : 'Aucun produit ne correspond.');
  }

  // ----- commande WhatsApp -----
  function showOrderError(msg, focusId) {
    const e = $('orderError');
    e.textContent = msg;
    e.hidden = false;
    if (focusId) $(focusId).focus();
  }
  function sendOrder() {
    $('orderError').hidden = true;
    const s = Core.summarize(cart, products);
    if (!s.count) return showOrderError('Votre panier est vide.');
    if (!Core.isValidPhone(C.whatsapp)) return showOrderError('La commande par WhatsApp n’est pas encore disponible. Merci de réessayer plus tard ou de nous contacter.');
    const customer = { name: $('custName').value, address: $('custAddress').value, note: $('custNote').value };
    if (!Core.stripText(customer.name, Core.MAX_NAME)) return showOrderError('Indiquez votre nom.', 'custName');
    if (!Core.stripText(customer.address, Core.MAX_ADDRESS)) return showOrderError('Indiquez votre adresse de livraison.', 'custAddress');
    if (!$('consent').checked) return showOrderError('Acceptez les conditions générales de vente pour envoyer la commande.', 'consent');
    const message = Core.buildOrderMessage({ shopName: C.shopName, summary: s, customer, reference: Core.orderReference() });
    const a = document.createElement('a');
    a.href = Core.whatsappUrl(C.whatsapp, message);
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    a.remove();
    announce('WhatsApp s’ouvre avec votre commande. Envoyez le message pour la transmettre à la boutique.');
  }

  // ----- événements -----
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-add],[data-inc],[data-dec],[data-c]');
    if (t) {
      if (t.dataset.add) addProduct(t.dataset.add);
      else if (t.dataset.inc) { lastFocus = { kind: 'inc', id: t.dataset.inc }; const n = Core.addToCart(cart, t.dataset.inc, products); updateCart(n, `Quantité : ${n[t.dataset.inc]}.`); }
      else if (t.dataset.dec) { lastFocus = { kind: 'dec', id: t.dataset.dec }; const n = Core.removeFromCart(cart, t.dataset.dec); updateCart(n, n[t.dataset.dec] ? `Quantité : ${n[t.dataset.dec]}.` : 'Produit retiré du panier.'); }
      else if (t.dataset.c) {
        activeCat = t.dataset.c;
        document.querySelectorAll('#filters .chip').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.c === activeCat)));
        applyFilters();
      }
      return;
    }
    if (e.target === dlg()) closeCart(); // clic sur le fond
  });
  $('cartBtn').addEventListener('click', openCart);
  $('closeCart').addEventListener('click', closeCart);
  $('order').addEventListener('click', sendOrder);
  $('clear').addEventListener('click', () => { if (confirm('Vider le panier ?')) updateCart({}, 'Panier vidé.'); });
  if ($('search')) $('search').addEventListener('input', applyFilters);
  if ($('reset')) $('reset').addEventListener('click', () => {
    if ($('search')) $('search').value = '';
    activeCat = 'Tout';
    document.querySelectorAll('#filters .chip').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.c === 'Tout')));
    applyFilters();
  });

  // ----- chargement du catalogue -----
  async function loadProducts() {
    const res = await fetch(BASE + 'products.json');
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (!data || !Array.isArray(data.products)) throw new Error('Format invalide');
    return data.products;
  }
  function init() {
    if ($('loadError')) $('loadError').hidden = true;
    loadProducts().then(list => {
      products = list;
      cart = Core.sanitizeCart(readStored(), products);
      persist();
      renderCart();
    }).catch(() => {
      if ($('loadError')) $('loadError').hidden = false;
      renderCart();
    });
  }
  if ($('retry')) $('retry').addEventListener('click', init);
  renderCart();
  init();

  // ----- hors ligne -----
  // navigator.serviceWorker n'existe que dans un contexte sécurisé (https ou localhost / 127.0.0.1).
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register(BASE + 'sw.js').catch(() => {});
  }
})();
