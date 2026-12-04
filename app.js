const C = window.CONFIG;
const live = !!(C.shopifyDomain && C.storefrontToken);
let PRODUCTS = [], cat = 'Tout', query = '';
let cart = JSON.parse(localStorage.getItem('laco_cart') || '{}'); // { variantId: qty }
const $ = id => document.getElementById(id);
const money = n => n.toFixed(2).replace('.', ',') + ' €';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

async function sf(query, variables = {}) {
  const r = await fetch(`https://${C.shopifyDomain}/api/${C.apiVersion}/graphql.json`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Shopify-Storefront-Access-Token': C.storefrontToken },
    body: JSON.stringify({ query, variables })
  });
  const j = await r.json();
  if (j.errors) throw new Error(JSON.stringify(j.errors));
  return j.data;
}

async function load() {
  if (!live) return (await fetch('products.json').then(r => r.json())).products;
  const out = []; let after = null, more = true;
  while (more) {
    const d = await sf(`query($after:String){products(first:100,after:$after){pageInfo{hasNextPage endCursor}
      nodes{id title description productType availableForSale featuredImage{url}
      variants(first:1){nodes{id availableForSale price{amount}}}}}}`, { after });
    for (const p of d.products.nodes) {
      const v = p.variants.nodes[0]; if (!v) continue;
      out.push({ id: v.id, name: p.title, category: p.productType || 'Autres', price: parseFloat(v.price.amount),
        image: p.featuredImage?.url || '', desc: (p.description || '').slice(0, 90), available: v.availableForSale });
    }
    more = d.products.pageInfo.hasNextPage; after = d.products.pageInfo.endCursor;
  }
  return out;
}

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
function save() { localStorage.setItem('laco_cart', JSON.stringify(cart)); renderCart(); }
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

$('order').onclick = async () => {
  const items = Object.entries(cart);
  if (!items.length) return alert('Votre panier est vide.');
  if (!live) return alert('Mode démo : renseignez shopifyDomain et storefrontToken dans config.js pour activer le paiement Shopify.');
  $('order').disabled = true; $('order').textContent = 'Redirection…';
  try {
    const d = await sf(`mutation($lines:[CartLineInput!]!){cartCreate(input:{lines:$lines}){cart{checkoutUrl}userErrors{message}}}`,
      { lines: items.map(([merchandiseId, quantity]) => ({ merchandiseId, quantity })) });
    const r = d.cartCreate;
    if (r.userErrors.length) throw new Error(r.userErrors[0].message);
    window.location.href = r.cart.checkoutUrl;
  } catch (err) {
    alert('Erreur lors de la commande : ' + err.message);
    $('order').disabled = false; $('order').textContent = 'Payer';
  }
};

document.title = C.shopName + ' – Boutique';
$('contact').textContent = C.contact;
$('year').textContent = new Date().getFullYear();
load().then(p => { PRODUCTS = p; renderFilters(); renderGrid(); renderCart(); })
  .catch(() => { $('grid').innerHTML = '<p class="empty">Impossible de charger le catalogue. Vérifiez config.js ou ouvrez le site via un serveur web.</p>'; });
