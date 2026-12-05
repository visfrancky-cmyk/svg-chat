// Génère le site statique LASHÉO à partir de config.js + products.json.
// Usage : node scripts/build.mjs
// Sorties : pages HTML, plan du site, robots.txt, en-têtes de sécurité, manifest, service worker.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const Core = require('../cart-core.js');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const exists = f => fs.existsSync(path.join(ROOT, f));

// ---------- données ----------
const ctx = { window: {} };
vm.runInNewContext(read('config.js'), ctx);
const CFG = ctx.window.CONFIG;
const PRODUCTS = JSON.parse(read('products.json')).products;
const SITE = (CFG.siteUrl || '').replace(/\/+$/, '');
const abs = p => (SITE ? `${SITE}/${p.replace(/^\.?\//, '')}` : null);
const warnings = [];

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slug = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const money = c => Core.formatMoney(c);
// Valeur de config, ou repère jaune « À compléter » visible sur la page.
const v = (value, label) => (String(value ?? '').trim() ? esc(value) : `<mark class="todo">À compléter : ${esc(label)}</mark>`);
const has = value => String(value ?? '').trim() !== '';

for (const p of PRODUCTS) {
  if (!p.id || !/^[a-z0-9-]+$/.test(p.id)) throw new Error(`Identifiant produit invalide : ${p.id}`);
  if (Core.toCents(p.price) === null) throw new Error(`Prix invalide pour ${p.id}`);
  // Les images doivent être des chemins relatifs du site (pas de javascript: ni d'URL tierce).
  if (p.image && !/^[\w./-]+$/.test(p.image)) throw new Error(`Chemin d'image invalide pour ${p.id}`);
}

// ---------- éléments communs ----------
const ICON_BAG = '<svg class="ico" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 7h12l1 13H5L6 7z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/></svg>';
const ICON_X = '<svg class="ico" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const SPARK = '<svg class="spark" width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 1l2.6 8.4L23 12l-8.4 2.6L12 23l-2.6-8.4L1 12l8.4-2.6z" fill="currentColor"/></svg>';
const PLACEHOLDER_PIC = '<svg class="ph" width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 7h12l1 13H5L6 7z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/></svg>';

const NAV = [
  ['livraison-retours.html', 'Livraison et retours'],
  ['contact.html', 'Contact'],
  ['cgv.html', 'Conditions générales de vente'],
  ['confidentialite.html', 'Confidentialité'],
  ['mentions-legales.html', 'Mentions légales']
];

const header = (base, withSearch) => `
<a class="skip" href="#contenu">Aller au contenu</a>
<header class="top">
  <a class="logo" href="${base}index.html" aria-label="${esc(CFG.shopName)} – accueil">${esc(CFG.shopName)}${SPARK}</a>
  ${withSearch
    ? '<div class="search" role="search"><label class="sr" for="search">Rechercher un produit</label><input id="search" type="search" placeholder="Rechercher un produit…" autocomplete="off"></div>'
    : '<span class="grow"></span>'}
  <button id="cartBtn" class="cart-btn" type="button" aria-haspopup="dialog">${ICON_BAG}<span class="sr">Panier :</span> <b id="cartCount">0</b><span class="sr"> article(s)</span></button>
</header>`;

const cartDialog = base => `
<dialog id="cart" class="cart" aria-labelledby="cartTitle">
  <div class="cart-head"><h2 id="cartTitle">Votre panier</h2><button id="closeCart" class="icon-btn" type="button" aria-label="Fermer le panier">${ICON_X}</button></div>
  <div id="cartItems" class="cart-items"></div>
  <div class="cart-foot">
    <p class="total">Total des articles : <b id="cartTotal">0,00&nbsp;€</b></p>
    <p class="hint">Frais de livraison non inclus. <a href="${base}livraison-retours.html">Livraison et retours</a></p>
    <div class="field"><label for="custName">Votre nom</label><input id="custName" autocomplete="name" maxlength="${Core.MAX_NAME}"></div>
    <div class="field"><label for="custAddress">Adresse de livraison</label><textarea id="custAddress" rows="3" autocomplete="street-address" maxlength="${Core.MAX_ADDRESS}"></textarea></div>
    <div class="field"><label for="custNote">Remarque (facultatif)</label><input id="custNote" maxlength="${Core.MAX_ADDRESS}"></div>
    <label class="check"><input type="checkbox" id="consent"><span>J’ai lu et j’accepte les <a href="${base}cgv.html" target="_blank" rel="noopener">conditions générales de vente</a> et la <a href="${base}confidentialite.html" target="_blank" rel="noopener">politique de confidentialité</a>. Mes informations seront envoyées à la boutique via WhatsApp.</span></label>
    <p id="orderError" class="error" role="alert" hidden></p>
    <button id="order" class="btn full" type="button">Envoyer ma commande par WhatsApp</button>
    <p class="hint">Votre demande n’est définitive qu’après confirmation de la boutique.</p>
    <button id="clear" class="link" type="button">Vider le panier</button>
  </div>
</dialog>
<div id="status" class="sr" role="status" aria-live="polite"></div>`;

const footer = base => `
<footer class="site-footer">
  <div class="wrap foot">
    <div>
      <p class="foot-brand">${esc(CFG.shopName)}</p>
      <p>${esc(CFG.tagline)}</p>
      ${has(CFG.contact.email) ? `<p><a href="mailto:${esc(CFG.contact.email)}">${esc(CFG.contact.email)}</a></p>` : ''}
      ${has(CFG.contact.phone) ? `<p><a href="tel:${esc(Core.cleanPhone(CFG.contact.phone))}">${esc(CFG.contact.phone)}</a></p>` : ''}
    </div>
    <nav aria-label="Informations">
      <ul class="foot-links">${NAV.map(([href, label]) => `<li><a href="${base}${href}">${esc(label)}</a></li>`).join('')}</ul>
    </nav>
    ${['instagram', 'tiktok', 'facebook'].some(k => has(CFG.social[k])) ? `<nav aria-label="Réseaux sociaux"><ul class="foot-links">${['instagram', 'tiktok', 'facebook'].filter(k => has(CFG.social[k])).map(k => `<li><a href="${esc(CFG.social[k])}" rel="noopener noreferrer" target="_blank">${k[0].toUpperCase() + k.slice(1)}</a></li>`).join('')}</ul></nav>` : ''}
  </div>
  <p class="copy">© ${new Date().getFullYear()} ${esc(CFG.shopName)}. Tous droits réservés.</p>
</footer>`;

function layout({ base = '', title, description, file, body, jsonld = [], ogType = 'website', ogImage, noindex = false, search = false, preloadProducts = true }) {
  const canonical = abs(file);
  const image = ogImage || (exists('og-image.png') ? 'og-image.png' : null);
  const imageAbs = image ? abs(image) : null;
  return `<!DOCTYPE html>
<html lang="fr" data-base="${base}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${noindex ? '<meta name="robots" content="noindex, follow">' : '<meta name="robots" content="index, follow, max-image-preview:large">'}
${canonical ? `<link rel="canonical" href="${esc(canonical)}">` : ''}
<meta property="og:site_name" content="${esc(CFG.shopName)}">
<meta property="og:locale" content="fr_FR">
<meta property="og:type" content="${ogType}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
${canonical ? `<meta property="og:url" content="${esc(canonical)}">` : ''}
${imageAbs ? `<meta property="og:image" content="${esc(imageAbs)}"><meta property="og:image:alt" content="${esc(CFG.shopName)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${esc(imageAbs)}">` : '<meta name="twitter:card" content="summary">'}
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<link rel="stylesheet" href="${base}style.css">
<link rel="manifest" href="${base}manifest.webmanifest">
<link rel="icon" href="${base}icon.svg" type="image/svg+xml">
${exists('icons/favicon-32.png') ? `<link rel="icon" href="${base}icons/favicon-32.png" sizes="32x32" type="image/png">` : ''}
${exists('icons/apple-touch-icon.png') ? `<link rel="apple-touch-icon" href="${base}icons/apple-touch-icon.png">` : ''}
<meta name="theme-color" content="#c2185b">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="${esc(CFG.shopName)}">
${preloadProducts ? `<link rel="preload" href="${base}products.json" as="fetch" crossorigin>` : ''}
${jsonld.map(j => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, '\\u003c')}</script>`).join('\n')}
</head>
<body>
${header(base, search)}
${body}
${footer(base)}
${cartDialog(base)}
<noscript><p class="noscript">Le panier nécessite JavaScript. Vous pouvez aussi commander directement par <a href="https://wa.me/${esc(Core.cleanPhone(CFG.whatsapp))}">WhatsApp</a>.</p></noscript>
<script src="${base}config.js"></script>
<script src="${base}cart-core.js"></script>
<script src="${base}app.js"></script>
</body>
</html>
`;
}

const productImg = (p, base) => (p.image ? `<img src="${base}${esc(p.image)}" alt="${esc(p.imageAlt || p.name)}" width="${p.imageWidth || 600}" height="${p.imageHeight || 600}" loading="lazy" decoding="async">` : PLACEHOLDER_PIC);
const priceHtml = p => `<span class="price">${money(Core.toCents(p.price))}</span>`;
const addBtn = p => (p.available === false
  ? `<button class="btn" type="button" disabled>Épuisé</button>`
  : `<button class="btn" type="button" data-add="${esc(p.id)}" aria-label="Ajouter ${esc(p.name)} au panier">Ajouter au panier</button>`);

// ---------- pages ----------
const outputs = new Map(); // chemin -> contenu
const sitemap = [];        // { loc, lastmod }
const today = new Date().toISOString().slice(0, 10);

// Accueil
{
  const cats = [...new Set(PRODUCTS.map(p => p.category).filter(Boolean))];
  const cards = PRODUCTS.map(p => `
    <article class="card" data-cat="${esc(p.category)}" data-search="${esc(Core.normalizeText([p.name, p.desc, p.category].join(' ')))}">
      <a class="pic" href="produits/${esc(p.id)}.html" tabindex="-1" aria-hidden="true">${productImg(p, '')}</a>
      <span class="cat">${esc(p.category)}</span>
      <h3><a href="produits/${esc(p.id)}.html">${esc(p.name)}</a></h3>
      <p class="desc">${esc(p.desc)}</p>
      ${priceHtml(p)}
      ${addBtn(p)}
    </article>`).join('');

  const contactBits = [];
  if (has(CFG.contact.email)) contactBits.push(`<li><strong>E-mail</strong> <a href="mailto:${esc(CFG.contact.email)}">${esc(CFG.contact.email)}</a></li>`);
  if (has(CFG.contact.phone)) contactBits.push(`<li><strong>Téléphone</strong> <a href="tel:${esc(Core.cleanPhone(CFG.contact.phone))}">${esc(CFG.contact.phone)}</a></li>`);
  if (has(CFG.contact.hours)) contactBits.push(`<li><strong>Horaires</strong> ${esc(CFG.contact.hours)}</li>`);

  const org = {
    '@context': 'https://schema.org', '@type': 'Organization', name: CFG.shopName,
    ...(SITE ? { url: SITE + '/' } : {}),
    ...(SITE && exists('icons/icon-512.png') ? { logo: abs('icons/icon-512.png') } : {}),
    ...(has(CFG.contact.email) || has(CFG.contact.phone)
      ? { contactPoint: [{ '@type': 'ContactPoint', contactType: 'customer service', availableLanguage: 'fr', ...(has(CFG.contact.email) ? { email: CFG.contact.email } : {}), ...(has(CFG.contact.phone) ? { telephone: CFG.contact.phone } : {}) }] } : {}),
    ...(Object.values(CFG.social).some(has) ? { sameAs: Object.values(CFG.social).filter(has) } : {})
  };
  const website = { '@context': 'https://schema.org', '@type': 'WebSite', name: CFG.shopName, inLanguage: 'fr-FR', ...(SITE ? { url: SITE + '/' } : {}) };

  outputs.set('index.html', layout({
    title: `${CFG.shopName} – ${CFG.tagline}`,
    description: `Boutique ${CFG.shopName} : ${CFG.tagline.charAt(0).toLowerCase() + CFG.tagline.slice(1)}. Commande simple par WhatsApp, livraison et conditions de vente détaillées.`,
    file: 'index.html', search: true, jsonld: [org, website],
    body: `
<main id="contenu">
  <section class="hero">
    <div class="wrap">
      <h1>${esc(CFG.shopName)} : ${esc(CFG.tagline.charAt(0).toLowerCase() + CFG.tagline.slice(1))}</h1>
      <p class="lead">Choisissez vos produits, envoyez votre commande par WhatsApp : la boutique vous la confirme.</p>
      <a href="#catalogue" class="btn">Voir le catalogue</a>
    </div>
  </section>

  <section class="wrap" id="catalogue" aria-labelledby="h-catalogue">
    <h2 id="h-catalogue">Nos produits</h2>
    ${cats.length > 1 ? `<div id="filters" class="filters" role="group" aria-label="Catégories"><button class="chip" type="button" data-c="Tout" aria-pressed="true">Tout</button>${cats.map(c => `<button class="chip" type="button" data-c="${esc(c)}" aria-pressed="false">${esc(c)}</button>`).join('')}</div>` : ''}
    <div id="grid" class="grid">${cards}</div>
    <div id="empty" class="empty" hidden><p>Aucun produit ne correspond à votre recherche.</p><button id="reset" class="btn" type="button">Voir tous les produits</button></div>
    <p id="loadError" class="error" role="alert" hidden>Le catalogue n’a pas pu être chargé. Vérifiez votre connexion puis <button id="retry" class="link" type="button">réessayez</button>.</p>
  </section>

  <section class="wrap steps" aria-labelledby="h-steps">
    <h2 id="h-steps">Comment commander</h2>
    <ol>
      <li><strong>Choisissez</strong> vos produits et ajoutez-les au panier.</li>
      <li><strong>Envoyez</strong> votre commande par WhatsApp en un clic, avec votre adresse de livraison.</li>
      <li><strong>Recevez la confirmation</strong> de la boutique, avec le détail du paiement et de la livraison.</li>
    </ol>
  </section>

  <section class="wrap info" aria-labelledby="h-info">
    <h2 id="h-info">Livraison, retours et contact</h2>
    <p>Délais, frais de livraison et conditions de retour sont détaillés sur la page <a href="livraison-retours.html">Livraison et retours</a>. Vos droits (14 jours pour changer d’avis, garanties légales) figurent dans les <a href="cgv.html">conditions générales de vente</a>.</p>
    ${contactBits.length ? `<ul class="contact-list">${contactBits.join('')}</ul>` : ''}
    <p><a class="btn" href="contact.html">Nous contacter</a></p>
  </section>
</main>`
  }));
  sitemap.push({ loc: 'index.html', lastmod: today, priority: '1.0' });
}

// Fiches produit
for (const p of PRODUCTS) {
  const file = `produits/${p.id}.html`;
  const cents = Core.toCents(p.price);
  const imgAbs = p.image && SITE ? abs(p.image) : null;
  const product = {
    '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: p.desc, sku: p.id,
    category: p.category, brand: { '@type': 'Brand', name: CFG.shopName },
    ...(imgAbs ? { image: [imgAbs] } : {}),
    offers: {
      '@type': 'Offer', priceCurrency: 'EUR', price: (cents / 100).toFixed(2),
      availability: p.available === false ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
      itemCondition: 'https://schema.org/NewCondition',
      ...(SITE ? { url: abs(file) } : {}),
      seller: { '@type': 'Organization', name: CFG.shopName }
    }
  };
  const crumbs = {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Accueil', ...(SITE ? { item: abs('index.html') } : {}) },
      { '@type': 'ListItem', position: 2, name: p.name, ...(SITE ? { item: abs(file) } : {}) }
    ]
  };
  outputs.set(file, layout({
    base: '../', file, ogType: 'product', ogImage: p.image || undefined, jsonld: [product, crumbs],
    title: `${p.name} | ${CFG.shopName}`,
    description: `${p.desc} ${money(cents)}. Commande par WhatsApp, livraison et retours détaillés sur ${CFG.shopName}.`.slice(0, 300),
    body: `
<main id="contenu" class="wrap">
  <nav class="crumbs" aria-label="Fil d’Ariane"><ol><li><a href="../index.html">Accueil</a></li><li aria-current="page">${esc(p.name)}</li></ol></nav>
  <article class="product" data-id="${esc(p.id)}">
    <div class="pic big">${productImg(p, '../')}</div>
    <div class="product-info">
      <span class="cat">${esc(p.category)}</span>
      <h1>${esc(p.name)}</h1>
      <p class="desc">${esc(p.desc)}</p>
      <p class="price-line">${priceHtml(p)}${has(CFG.legal.vatMention) ? ` <span class="muted">${esc(CFG.legal.vatMention)}</span>` : ''}</p>
      ${addBtn(p)}
      <ul class="facts">
        <li>Commande envoyée par WhatsApp, confirmée par la boutique.</li>
        <li>Frais de livraison en plus : <a href="../livraison-retours.html">livraison et retours</a>.</li>
        <li>14 jours pour changer d’avis : <a href="../cgv.html#retractation">conditions de rétractation</a>.</li>
      </ul>
    </div>
  </article>
</main>`
  }));
  sitemap.push({ loc: file, lastmod: today, priority: '0.8' });
}

// ----- pages légales et d'information -----
const page = (file, title, description, inner, opts = {}) => {
  outputs.set(file, layout({
    file, title: `${title} | ${CFG.shopName}`, description, preloadProducts: false,
    body: `<main id="contenu" class="wrap prose"><h1>${esc(title)}</h1>${inner}</main>`, ...opts
  }));
  sitemap.push({ loc: file, lastmod: today, priority: opts.priority || '0.4' });
};
const updated = `<p class="muted">Dernière mise à jour : ${v(CFG.legal.lastUpdate, 'date de mise à jour')}</p>`;
const addressLine = v(CFG.contact.address, 'adresse postale');

page('mentions-legales.html', 'Mentions légales', `Mentions légales du site ${CFG.shopName} : éditeur, hébergeur, propriété intellectuelle.`, `
${updated}
<h2>Éditeur du site</h2>
<ul>
  <li>Nom ou raison sociale : ${v(CFG.legal.companyName, 'raison sociale')}</li>
  <li>Forme juridique : ${v(CFG.legal.legalForm, 'forme juridique')}</li>
  ${has(CFG.legal.capital) ? `<li>Capital social : ${esc(CFG.legal.capital)}</li>` : ''}
  <li>SIRET : ${v(CFG.legal.siret, 'numéro SIRET')}</li>
  ${has(CFG.legal.rcs) ? `<li>${esc(CFG.legal.rcs)}</li>` : ''}
  ${has(CFG.legal.vatNumber) ? `<li>N° de TVA intracommunautaire : ${esc(CFG.legal.vatNumber)}</li>` : ''}
  <li>Adresse : ${addressLine}</li>
  <li>E-mail : ${v(CFG.contact.email, 'e-mail de contact')}</li>
  <li>Téléphone : ${v(CFG.contact.phone, 'téléphone')}</li>
  <li>Directeur de la publication : ${v(CFG.legal.publisher, 'directeur de la publication')}</li>
</ul>
<h2>Hébergeur</h2>
<ul>
  <li>Nom : ${v(CFG.legal.hostName, 'nom de l’hébergeur')}</li>
  <li>Adresse et contact : ${v(CFG.legal.hostAddress, 'adresse de l’hébergeur')}</li>
</ul>
<h2>Propriété intellectuelle</h2>
<p>Les textes, visuels, logo et marque ${esc(CFG.shopName)} présents sur ce site sont protégés par le droit de la propriété intellectuelle. Toute reproduction ou réutilisation sans autorisation écrite de l’éditeur est interdite.</p>
<h2>Données personnelles</h2>
<p>Le traitement de vos données est décrit dans notre <a href="confidentialite.html">politique de confidentialité</a>.</p>
<h2>Médiation de la consommation</h2>
<p>Médiateur : ${v(CFG.legal.mediator, 'médiateur de la consommation (nom, site, adresse)')}. Voir aussi les <a href="cgv.html#mediation">conditions générales de vente</a>.</p>
`);

page('cgv.html', 'Conditions générales de vente', `Conditions générales de vente de ${CFG.shopName} : commande, prix, paiement, livraison, droit de rétractation, garanties.`, `
${updated}
<p>Les présentes conditions régissent les ventes de ${esc(CFG.shopName)} aux consommateurs, par l’intermédiaire du site et de la messagerie WhatsApp.</p>
<h2 id="vendeur">1. Vendeur</h2>
<p>${v(CFG.legal.companyName, 'raison sociale')} (${v(CFG.legal.legalForm, 'forme juridique')}), SIRET ${v(CFG.legal.siret, 'SIRET')}, ${addressLine}. Contact : ${v(CFG.contact.email, 'e-mail')}. Voir les <a href="mentions-legales.html">mentions légales</a>.</p>
<h2>2. Produits</h2>
<p>Les produits proposés sont décrits sur leur fiche. Le vendeur veille à la précision des descriptions et des visuels, qui n’ont pas de valeur contractuelle en cas d’erreur manifeste.</p>
<h2>3. Prix</h2>
<p>Les prix sont indiqués en euros. ${has(CFG.legal.vatMention) ? esc(CFG.legal.vatMention) + '.' : '<mark class="todo">À compléter : mention de TVA (prix TTC ou TVA non applicable)</mark>'} Les frais de livraison ne sont pas inclus dans le prix des produits : ils sont communiqués avant la validation de la commande (voir <a href="livraison-retours.html">Livraison et retours</a>). Le prix applicable est celui indiqué lors de la commande.</p>
<h2>4. Commande</h2>
<p>La commande se fait en ajoutant des produits au panier puis en envoyant le message de commande préparé vers le WhatsApp de la boutique. Ce message constitue une demande de commande, identifiée par une référence. Le contrat est conclu lorsque le vendeur confirme la commande et que le paiement est reçu. Le vendeur peut refuser ou annuler une commande en cas d’indisponibilité du produit, d’erreur manifeste de prix ou de litige existant avec le client ; le client en est informé et, le cas échéant, remboursé.</p>
<h2>5. Paiement</h2>
<p>Moyens de paiement acceptés : ${v(CFG.payment.methods, 'moyens de paiement')}. Moment du paiement : ${v(CFG.payment.when, 'moment du paiement')}.</p>
<h2>6. Livraison</h2>
<p>Les modalités, délais et frais de livraison sont décrits sur la page <a href="livraison-retours.html">Livraison et retours</a>. Le client vérifie le colis à la réception et signale toute anomalie (colis abîmé, produit manquant) dans les meilleurs délais.</p>
<h2 id="retractation">7. Droit de rétractation</h2>
<p>Conformément aux articles L221-18 et suivants du Code de la consommation, le consommateur dispose de <strong>14 jours</strong> à compter de la réception du produit pour exercer son droit de rétractation, sans avoir à justifier de motif ni à payer de pénalités, hors frais de retour. Pour l’exercer, il notifie sa décision de manière non équivoque (par e-mail à ${v(CFG.contact.email, 'e-mail')} ou en utilisant le formulaire ci-dessous), puis renvoie le produit sans retard excessif et au plus tard 14 jours après cette notification, à l’adresse suivante : ${v(CFG.shipping.returnsAddress, 'adresse de retour')}. Frais de retour : ${v(CFG.shipping.returnsCost, 'prise en charge des frais de retour')}.</p>
<p>Le vendeur rembourse tous les paiements reçus, y compris les frais de livraison standard, au plus tard 14 jours après avoir été informé de la décision de se rétracter ; il peut différer le remboursement jusqu’à la réception des produits ou la preuve de leur expédition.</p>
<p>Conformément à l’article L221-28 du Code de la consommation, le droit de rétractation ne peut pas être exercé notamment pour les biens susceptibles d’être descellés par le consommateur après la livraison et qui ne peuvent être renvoyés pour des raisons d’hygiène ou de protection de la santé. La responsabilité du consommateur n’est engagée qu’à l’égard de la dépréciation du produit résultant de manipulations autres que celles nécessaires pour en établir la nature, les caractéristiques et le bon fonctionnement.</p>
<h3>Formulaire type de rétractation</h3>
<p class="box">À l’attention de ${v(CFG.legal.companyName, 'raison sociale')}, ${addressLine}, ${v(CFG.contact.email, 'e-mail')} :<br>
Je vous notifie par la présente ma rétractation du contrat portant sur la vente du produit ci-dessous :<br>
Commandé le / reçu le : …<br>
Référence de commande : …<br>
Produit(s) : …<br>
Nom du consommateur : …<br>
Adresse du consommateur : …<br>
Date et signature (uniquement en cas de notification papier) : …</p>
<h2 id="garanties">8. Garanties légales</h2>
<p>Le vendeur répond de la conformité des produits au contrat (articles L217-3 et suivants du Code de la consommation) et des vices cachés (articles 1641 et suivants du Code civil). Le consommateur bénéficie d’un délai de 2 ans à compter de la délivrance du bien pour agir en garantie légale de conformité, sans avoir à prouver l’existence du défaut pendant ce délai pour les biens neufs ; il peut choisir entre la réparation et le remplacement du bien, sous réserve des conditions de coût prévues par la loi.</p>
<h2>9. Responsabilité</h2>
<p>Le vendeur est responsable de la bonne exécution du contrat dans les conditions prévues par la loi. Il n’est pas responsable des dommages résultant d’un usage des produits non conforme à leur destination.</p>
<h2>10. Données personnelles</h2>
<p>Les données collectées pour traiter la commande sont utilisées conformément à notre <a href="confidentialite.html">politique de confidentialité</a>.</p>
<h2 id="mediation">11. Médiation de la consommation</h2>
<p>En cas de litige, le consommateur peut d’abord contacter le vendeur pour rechercher une solution amiable. À défaut, il peut recourir gratuitement au médiateur de la consommation : ${v(CFG.legal.mediator, 'médiateur de la consommation (nom, site, adresse)')}.</p>
<h2>12. Droit applicable</h2>
<p>Les présentes conditions sont soumises au droit français. Le consommateur peut saisir, à son choix, la juridiction territorialement compétente en vertu du Code de procédure civile ou celle du lieu où il demeurait au moment de la conclusion du contrat.</p>
`, { priority: '0.5' });

page('confidentialite.html', 'Politique de confidentialité', `Politique de confidentialité de ${CFG.shopName} : données collectées, finalités, durées, vos droits.`, `
${updated}
<h2>Responsable du traitement</h2>
<p>${v(CFG.legal.companyName, 'raison sociale')}, ${addressLine}. Contact : ${v(CFG.contact.email, 'e-mail')}.</p>
<h2>Données collectées</h2>
<ul>
  <li><strong>À la commande</strong> : nom, adresse de livraison, remarque éventuelle et contenu de la commande, que vous saisissez dans le panier. Ces informations ne sont pas stockées sur ce site : elles sont envoyées par vous, via WhatsApp, à la boutique.</li>
  <li><strong>Votre numéro de téléphone</strong> est visible de la boutique lorsque vous lui écrivez sur WhatsApp.</li>
  <li><strong>Sur votre appareil</strong> : le contenu de votre panier est conservé dans le stockage local de votre navigateur, uniquement pour le fonctionnement du panier. Il n’est pas transmis.</li>
</ul>
<p>Ce site n’utilise ni cookie publicitaire, ni outil de mesure d’audience, ni traceur : aucun bandeau de consentement n’est donc nécessaire. Si cela change, cette page sera mise à jour et votre accord sera demandé.</p>
<h2>Finalités et bases légales</h2>
<ul>
  <li>Traiter et livrer votre commande, gérer le paiement et le service après-vente : exécution du contrat.</li>
  <li>Tenir la comptabilité et conserver les justificatifs : obligation légale.</li>
  <li>Répondre à vos messages : intérêt légitime et exécution de mesures précontractuelles.</li>
</ul>
<h2>Durées de conservation</h2>
<p>Les données de commande sont conservées le temps nécessaire à son traitement et au service après-vente, puis archivées pour les durées légales (pièces comptables : 10 ans). Les échanges sans suite sont supprimés au bout de 3 ans.</p>
<h2>Destinataires</h2>
<p>Vos données sont accessibles à la boutique, et, pour les besoins de la commande, au transporteur et au prestataire de paiement. L’échange via WhatsApp est assuré par Meta Platforms Ireland Limited, selon sa propre politique de confidentialité ; des transferts hors de l’Union européenne peuvent en résulter. L’hébergeur du site (${v(CFG.legal.hostName, 'hébergeur')}) traite les données techniques de connexion.</p>
<h2>Vos droits</h2>
<p>Vous disposez d’un droit d’accès, de rectification, d’effacement, de limitation, d’opposition et de portabilité de vos données, ainsi que du droit de définir des directives sur leur sort après votre décès. Pour les exercer, écrivez à ${v(CFG.contact.email, 'e-mail')}. En cas de difficulté, vous pouvez saisir la CNIL (<a href="https://www.cnil.fr/fr/plaintes" rel="noopener">cnil.fr/fr/plaintes</a>).</p>
`, { priority: '0.4' });

page('livraison-retours.html', 'Livraison et retours', `Livraison et retours chez ${CFG.shopName} : transporteur, zones, délais, frais, conditions de retour.`, `
<h2>Livraison</h2>
<ul>
  <li>Transporteur : ${v(CFG.shipping.carrier, 'transporteur')}</li>
  <li>Zones desservies : ${v(CFG.shipping.zones, 'zones de livraison')}</li>
  <li>Délais : ${v(CFG.shipping.delay, 'délais de livraison')}</li>
  <li>Frais de livraison : ${v(CFG.shipping.fees, 'frais de livraison')}</li>
  ${has(CFG.shipping.freeFrom) ? `<li>Livraison offerte : ${esc(CFG.shipping.freeFrom)}</li>` : ''}
</ul>
<p>Les frais de livraison vous sont confirmés avec la validation de votre commande par la boutique.</p>
<h2>Retours et rétractation</h2>
<p>Vous disposez de 14 jours après réception pour changer d’avis (sauf exceptions prévues par la loi, par exemple pour des raisons d’hygiène sur des produits descellés). Retour à : ${v(CFG.shipping.returnsAddress, 'adresse de retour')}. Frais de retour : ${v(CFG.shipping.returnsCost, 'prise en charge des frais de retour')}.</p>
<p>Toutes les modalités sont détaillées dans les <a href="cgv.html#retractation">conditions générales de vente</a>.</p>
<h2>Colis abîmé ou erreur</h2>
<p>Signalez-le-nous rapidement par ${has(CFG.contact.email) ? `e-mail (${esc(CFG.contact.email)})` : 'e-mail'} ou WhatsApp, avec des photos si possible : nous vous proposerons une solution.</p>
`, { priority: '0.6' });

page('contact.html', 'Contact', `Contacter ${CFG.shopName} : WhatsApp, e-mail, téléphone, horaires.`, `
<p>Une question sur un produit, une commande ou une livraison ? Écrivez-nous.</p>
<ul class="contact-list">
  <li><strong>WhatsApp</strong> <a href="https://wa.me/${esc(Core.cleanPhone(CFG.whatsapp))}" rel="noopener">Écrire sur WhatsApp</a></li>
  <li><strong>E-mail</strong> ${has(CFG.contact.email) ? `<a href="mailto:${esc(CFG.contact.email)}">${esc(CFG.contact.email)}</a>` : v('', 'e-mail')}</li>
  <li><strong>Téléphone</strong> ${has(CFG.contact.phone) ? `<a href="tel:${esc(Core.cleanPhone(CFG.contact.phone))}">${esc(CFG.contact.phone)}</a>` : v('', 'téléphone')}</li>
  <li><strong>Horaires</strong> ${v(CFG.contact.hours, 'horaires')}</li>
  <li><strong>Adresse</strong> ${addressLine}</li>
</ul>
<p>Avant de nous écrire, la page <a href="livraison-retours.html">Livraison et retours</a> répond à la plupart des questions.</p>
`, { priority: '0.6' });

outputs.set('offline.html', layout({
  file: 'offline.html', title: `Hors ligne | ${CFG.shopName}`, description: 'Vous êtes hors ligne.', noindex: true, preloadProducts: false,
  body: `<main id="contenu" class="wrap prose"><h1>Vous êtes hors ligne</h1><p>Cette page n’est pas disponible sans connexion. Reconnectez-vous puis réessayez.</p><p><a class="btn" href="index.html">Retour à l’accueil</a></p></main>`
}));
outputs.set('404.html', layout({
  file: '404.html', title: `Page introuvable | ${CFG.shopName}`, description: 'Cette page est introuvable.', noindex: true, preloadProducts: false,
  body: `<main id="contenu" class="wrap prose"><h1>Page introuvable</h1><p>Le lien est peut-être ancien ou incorrect.</p><p><a class="btn" href="/index.html">Retour à la boutique</a></p></main>`
}));

// ---------- fichiers techniques ----------
if (SITE) {
  outputs.set('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap.map(u => `  <url><loc>${esc(abs(u.loc))}</loc><lastmod>${u.lastmod}</lastmod><priority>${u.priority}</priority></url>`).join('\n')}\n</urlset>\n`);
  outputs.set('robots.txt', `User-agent: *\nAllow: /\nDisallow: /offline.html\n\nSitemap: ${SITE}/sitemap.xml\n`);
} else {
  warnings.push('siteUrl vide : sitemap.xml, canonical et aperçus de partage non générés.');
  outputs.set('robots.txt', 'User-agent: *\nAllow: /\nDisallow: /offline.html\n');
}

outputs.set('_headers', `# Netlify / Cloudflare Pages. Pour un autre hébergeur, reprendre ces en-têtes dans sa configuration.
/*
  Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
  Cross-Origin-Opener-Policy: same-origin

/sw.js
  Cache-Control: no-cache

/*.html
  Cache-Control: no-cache

/icons/*
  Cache-Control: public, max-age=31536000, immutable
`);

const icons = [
  exists('icons/icon-192.png') && { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
  exists('icons/icon-512.png') && { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
  exists('icons/icon-maskable-512.png') && { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }
].filter(Boolean);
const shots = [
  exists('screenshots/mobile-1.png') && { src: 'screenshots/mobile-1.png', sizes: '1080x1920', type: 'image/png', form_factor: 'narrow', label: 'Catalogue' },
  exists('screenshots/mobile-2.png') && { src: 'screenshots/mobile-2.png', sizes: '1080x1920', type: 'image/png', form_factor: 'narrow', label: 'Panier' },
  exists('screenshots/wide-1.png') && { src: 'screenshots/wide-1.png', sizes: '1920x1080', type: 'image/png', form_factor: 'wide', label: 'Catalogue' }
].filter(Boolean);
outputs.set('manifest.webmanifest', JSON.stringify({
  id: './', name: `${CFG.shopName} – Boutique`, short_name: CFG.shopName,
  description: `${CFG.tagline}. Commande simple par WhatsApp.`,
  start_url: './?source=pwa', scope: './', display: 'standalone', orientation: 'portrait-primary',
  background_color: '#ffffff', theme_color: '#c2185b', lang: 'fr', dir: 'ltr', categories: ['shopping'],
  icons, ...(shots.length ? { screenshots: shots } : {}),
  shortcuts: [
    { name: 'Catalogue', short_name: 'Catalogue', url: './#catalogue', icons: icons.filter(i => i.type === 'image/png' && i.purpose === 'any').slice(0, 1) },
    { name: 'Contact', short_name: 'Contact', url: './contact.html' }
  ]
}, null, 2) + '\n');

if (has(CFG.play.packageName) && has(CFG.play.sha256)) {
  outputs.set('.well-known/assetlinks.json', JSON.stringify([{
    relation: ['delegate_permission/common.handle_all_urls'],
    target: { namespace: 'android_app', package_name: CFG.play.packageName, sha256_cert_fingerprints: [CFG.play.sha256] }
  }], null, 2) + '\n');
} else {
  warnings.push('play.packageName / play.sha256 vides : .well-known/assetlinks.json non généré (nécessaire pour Google Play).');
}

// ---------- service worker (version = empreinte du contenu) ----------
const staticFiles = ['style.css', 'app.js', 'cart-core.js', 'config.js', 'products.json', 'icon.svg', ...icons.map(i => i.src).filter(s => s.startsWith('icons/'))];
const precache = ['./', ...[...outputs.keys()].filter(k => k.endsWith('.html') && !['404.html'].includes(k)), 'manifest.webmanifest', ...staticFiles.filter(exists)];
const hash = crypto.createHash('sha1');
for (const k of [...outputs.keys()].sort()) hash.update(k).update(outputs.get(k));
for (const f of staticFiles.filter(exists)) hash.update(fs.readFileSync(path.join(ROOT, f)));
hash.update(read('sw.src.js'));
const version = hash.digest('hex').slice(0, 10);
outputs.set('sw.js', read('sw.src.js').replace('__VERSION__', version).replace('__PRECACHE__', JSON.stringify([...new Set(precache)], null, 2)));

// ---------- écriture ----------
// Anciennes pages produit : on les remplace entièrement.
fs.rmSync(path.join(ROOT, 'produits'), { recursive: true, force: true });
for (const [file, content] of outputs) {
  const dest = path.join(ROOT, file);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, content);
}
console.log(`Build OK : ${outputs.size} fichiers, version du cache ${version}.`);
for (const w of warnings) console.log(`⚠ ${w}`);
