// Logique pure du panier : sans DOM, testable avec `node --test`.
// Les montants sont calculés en centimes entiers pour éviter les erreurs d'arrondi.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CartCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const MAX_QTY = 99;
  const MAX_NAME = 60;
  const MAX_ADDRESS = 240;
  const PLACEHOLDER_PHONE = '33600000000';

  const toCents = price => {
    const n = typeof price === 'string' ? parseFloat(price.replace(',', '.')) : price;
    return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null;
  };

  const formatMoney = cents => {
    const v = (cents / 100).toFixed(2).replace('.', ',');
    return v.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' €';
  };

  // Normalise un numéro : garde les chiffres, retire le 00 / + initial.
  const cleanPhone = raw => String(raw ?? '').replace(/\D/g, '').replace(/^00/, '');
  const isValidPhone = raw => {
    const p = cleanPhone(raw);
    return /^\d{8,15}$/.test(p) && p !== PLACEHOLDER_PHONE;
  };

  // Nettoie un panier venu du stockage local : ids connus, entiers 1..99.
  const sanitizeCart = (raw, products) => {
    const out = {};
    if (!raw || typeof raw !== 'object') return out;
    const known = new Map(products.map(p => [p.id, p]));
    for (const [id, q] of Object.entries(raw)) {
      const p = known.get(id);
      if (!p || p.available === false) continue;
      const n = Number(q);
      if (Number.isInteger(n) && n > 0) out[id] = Math.min(n, MAX_QTY);
    }
    return out;
  };

  const addToCart = (cart, id, products) => {
    const p = products.find(x => x.id === id);
    if (!p || p.available === false) return cart;
    const q = Math.min((cart[id] || 0) + 1, MAX_QTY);
    return { ...cart, [id]: q };
  };

  const removeFromCart = (cart, id) => {
    if (!cart[id]) return cart;
    const next = { ...cart };
    if (--next[id] <= 0) delete next[id];
    return next;
  };

  const summarize = (cart, products) => {
    const lines = [];
    let totalCents = 0, count = 0;
    for (const [id, qty] of Object.entries(cart)) {
      const p = products.find(x => x.id === id);
      const unit = p ? toCents(p.price) : null;
      if (!p || unit === null) continue;
      const lineCents = unit * qty;
      totalCents += lineCents; count += qty;
      lines.push({ id, name: p.name, qty, unitCents: unit, lineCents });
    }
    return { lines, totalCents, count };
  };

  const stripText = (s, max) => String(s ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

  const orderReference = (date = new Date(), rnd = Math.random) => {
    const d = date.toISOString().slice(2, 10).replace(/-/g, '');
    const r = Math.floor(rnd() * 36 ** 4).toString(36).toUpperCase().padStart(4, '0');
    return `CMD-${d}-${r}`;
  };

  // Message WhatsApp : retours à la ligne autorisés, champs saisis nettoyés.
  const buildOrderMessage = ({ shopName, summary, customer, reference, shippingNote }) => {
    const lines = summary.lines.map(l => `• ${l.qty} × ${l.name} – ${formatMoney(l.lineCents)}`);
    const parts = [
      `Bonjour ${shopName}, je souhaite commander (réf. ${reference}) :`,
      ...lines,
      `Total articles : ${formatMoney(summary.totalCents)}`
    ];
    if (shippingNote) parts.push(shippingNote);
    const name = stripText(customer.name, MAX_NAME);
    const address = stripText(customer.address, MAX_ADDRESS);
    const note = stripText(customer.note, MAX_ADDRESS);
    if (name) parts.push(`Nom : ${name}`);
    if (address) parts.push(`Adresse de livraison : ${address}`);
    if (note) parts.push(`Remarque : ${note}`);
    parts.push('J’ai lu et j’accepte les conditions générales de vente.');
    return parts.join('\n');
  };

  const whatsappUrl = (phone, message) => `https://wa.me/${cleanPhone(phone)}?text=${encodeURIComponent(message)}`;

  const normalizeText = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  const matchesQuery = (product, query) => {
    const q = normalizeText(query).trim();
    if (!q) return true;
    const hay = normalizeText([product.name, product.desc, product.category].join(' '));
    return q.split(/\s+/).every(word => hay.includes(word));
  };

  return {
    MAX_QTY, MAX_NAME, MAX_ADDRESS, PLACEHOLDER_PHONE,
    toCents, formatMoney, cleanPhone, isValidPhone,
    sanitizeCart, addToCart, removeFromCart, summarize,
    stripText, orderReference, buildOrderMessage, whatsappUrl,
    normalizeText, matchesQuery
  };
});
