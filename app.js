const C = window.CONFIG;
let PRODUCTS = [], cat = 'Tout', query = '';
let cart = (() => { try { return JSON.parse(localStorage.getItem('laco_cart') || '{}'); } catch (e) { return {}; } })(); // { variantId: qty }
const $ = id => document.getElementById(id);
const money = n => n.toFixed(2).replace('.', ',') + ' €';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

async function load() { return (await fetch('products.json').then(r => r.json())).products; }

function renderFilters() {
  const cats = ['Tout', ...new Set(PRODUCTS.map(p => p.category))];
  $('filters').innerHTML = cats.map(c => `<button class="chip ${c === cat ? 'on' : ''}" data-c="${esc(c)}">${esc(c)}</button>`).join('');
}
function renderGrid() {
  const q = query.toLowerCase();
  const list = PRODUCTS.filter(p => (cat === 'Tout' || p.category === cat) && (p.name + p.desc + p.category).toLowerCase().includes(q));
  $('empty').hidden = list.length > 0;
  $('grid').innerHTML = list.map(p => `
    <article class="card">
      <div class="pic">${p.image ? `<img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy">` : '🛍'}</div>
      <span class="cat">${esc(p.category)}</span>
      <h3>${esc(p.name)}</h3><p>${esc(p.desc)}</p>
      <span class="price">${money(p.price)}</span>
      ${p.available === false ? '<button class="btn" disabled>Épuisé</button>' : `<button class="btn" data-add="${esc(p.id)}">Ajouter au panier</button>`}
    </article>`).join('');
}
function save() { try { localStorage.setItem('laco_cart', JSON.stringify(cart)); } catch (e) {} renderCart(); }
function renderCart() {
  let total = 0, count = 0;
  const rows = Object.entries(cart).map(([id, q]) => {
    const p = PRODUCTS.find(x => x.id === id); if (!p) return '';
    total += p.price * q; count += q;
    return `<div class="line"><span class="n">${esc(p.name)}<br><small>${money(p.price)}</small></span>
      <span class="qty"><button data-dec="${esc(id)}">−</button> ${q} <button data-add="${esc(id)}">+</button></span></div>`;
  }).join('');
  $('cartItems').innerHTML = rows || '<p class="empty">Votre panier est vide.</p>';
  $('cartTotal').textContent = money(total);
  $('cartCount').textContent = count;
  updateOrder();
}
function toggleCart(open) {
  $('cart').classList.toggle('open', open);
  $('cart').setAttribute('aria-hidden', !open);
  $('overlay').hidden = !open;
}
document.addEventListener('click', e => {
  const t = e.target;
  if (t.dataset.c) { cat = t.dataset.c; renderFilters(); renderGrid(); }
  if (t.dataset.add) { cart[t.dataset.add] = (cart[t.dataset.add] || 0) + 1; save(); }
  if (t.dataset.dec) { if (--cart[t.dataset.dec] <= 0) delete cart[t.dataset.dec]; save(); }
});
$('search').addEventListener('input', e => { query = e.target.value; renderGrid(); });
$('cartBtn').onclick = () => toggleCart(true);
$('closeCart').onclick = $('overlay').onclick = () => toggleCart(false);
$('clear').onclick = () => { cart = {}; save(); };

function updateOrder() {
  const items = Object.entries(cart).filter(([id]) => PRODUCTS.find(x => x.id === id));
  let total = 0;
  const lines = items.map(([id, q]) => { const p = PRODUCTS.find(x => x.id === id); total += p.price * q; return `• ${q} × ${p.name} – ${money(p.price * q)}`; });
  const name = $('custName').value.trim();
  const msg = `Bonjour ${C.shopName}, je souhaite commander :\n${lines.join('\n')}\nTotal : ${money(total)}${name ? '\nNom : ' + name : ''}`;
  const o = $('order');
  o.href = `https://wa.me/${C.whatsapp}?text=${encodeURIComponent(msg)}`;
  o.style.opacity = items.length ? 1 : .4;
  o.style.pointerEvents = items.length ? 'auto' : 'none';
}
$('custName').addEventListener('input', updateOrder);

document.title = C.shopName + ' – Boutique';
$('contact').textContent = C.contact;
$('year').textContent = new Date().getFullYear();
load().then(p => { PRODUCTS = p; renderFilters(); renderGrid(); renderCart(); })
  .catch(() => { $('grid').innerHTML = '<p class="empty">Impossible de charger le catalogue. Ouvrez le site via un serveur web.</p>'; });

if ('serviceWorker' in navigator) { try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) {} }
