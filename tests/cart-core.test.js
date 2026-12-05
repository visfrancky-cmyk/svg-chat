const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../cart-core.js');

const PRODUCTS = [
  { id: 'a', name: 'Produit A', category: 'Cat', desc: 'Visière protège-cils', price: 24.9 },
  { id: 'b', name: 'Produit B', category: 'Cat', desc: '', price: '10,10' },
  { id: 'x', name: 'Épuisé', category: 'Cat', desc: '', price: 5, available: false },
  { id: 'bad', name: 'Prix cassé', category: 'Cat', desc: '', price: 'abc' }
];

test('toCents gère nombres, chaînes à virgule et valeurs invalides', () => {
  assert.equal(C.toCents(24.9), 2490);
  assert.equal(C.toCents('10,10'), 1010);
  assert.equal(C.toCents(0.1 + 0.2), 30);
  assert.equal(C.toCents('abc'), null);
  assert.equal(C.toCents(-1), null);
  assert.equal(C.toCents(null), null);
});

test('formatMoney formate en euros à la française', () => {
  assert.equal(C.formatMoney(2490), '24,90 €');
  assert.equal(C.formatMoney(0), '0,00 €');
  assert.equal(C.formatMoney(123456), '1 234,56 €');
});

test('cleanPhone et isValidPhone refusent le numéro factice', () => {
  assert.equal(C.cleanPhone('+33 6 12 34 56 78'), '33612345678');
  assert.equal(C.cleanPhone('0033612345678'), '33612345678');
  assert.equal(C.isValidPhone('33612345678'), true);
  assert.equal(C.isValidPhone('33600000000'), false);
  assert.equal(C.isValidPhone(''), false);
  assert.equal(C.isValidPhone('12'), false);
});

test('sanitizeCart ignore ids inconnus, épuisés, quantités invalides, plafonne à 99', () => {
  const out = C.sanitizeCart({ a: 3, b: -2, zzz: 4, x: 1, bad2: 'q', c: 1.5 }, PRODUCTS);
  assert.deepEqual(out, { a: 3 });
  assert.deepEqual(C.sanitizeCart({ a: 5000 }, PRODUCTS), { a: 99 });
  assert.deepEqual(C.sanitizeCart(null, PRODUCTS), {});
  assert.deepEqual(C.sanitizeCart('oops', PRODUCTS), {});
});

test('addToCart / removeFromCart', () => {
  let cart = {};
  cart = C.addToCart(cart, 'a', PRODUCTS);
  cart = C.addToCart(cart, 'a', PRODUCTS);
  assert.deepEqual(cart, { a: 2 });
  assert.deepEqual(C.addToCart(cart, 'inconnu', PRODUCTS), { a: 2 });
  assert.deepEqual(C.addToCart(cart, 'x', PRODUCTS), { a: 2 });
  cart = C.removeFromCart(cart, 'a');
  assert.deepEqual(cart, { a: 1 });
  cart = C.removeFromCart(cart, 'a');
  assert.deepEqual(cart, {});
  assert.deepEqual(C.removeFromCart({}, 'a'), {});
});

test('addToCart plafonne la quantité', () => {
  assert.deepEqual(C.addToCart({ a: 99 }, 'a', PRODUCTS), { a: 99 });
});

test('summarize calcule en centimes sans erreur de flottant', () => {
  const s = C.summarize({ a: 3, b: 1, bad: 2, fantome: 1 }, PRODUCTS);
  assert.equal(s.count, 4);
  assert.equal(s.totalCents, 2490 * 3 + 1010);
  assert.equal(s.lines.length, 2);
});

test('buildOrderMessage nettoie les champs et inclut la référence et le consentement', () => {
  const summary = C.summarize({ a: 2 }, PRODUCTS);
  const msg = C.buildOrderMessage({
    shopName: 'LASHÉO', summary, reference: 'CMD-1',
    customer: { name: '  Léa\nDupont ', address: '1 rue X\n75000 Paris', note: '' }
  });
  assert.match(msg, /réf\. CMD-1/);
  assert.match(msg, /2 × Produit A – 49,80/);
  assert.match(msg, /Nom : Léa Dupont/);
  assert.match(msg, /Adresse de livraison : 1 rue X 75000 Paris/);
  assert.doesNotMatch(msg, /Remarque/);
  assert.match(msg, /conditions générales de vente/);
});

test('buildOrderMessage tronque les champs trop longs', () => {
  const summary = C.summarize({ a: 1 }, PRODUCTS);
  const msg = C.buildOrderMessage({
    shopName: 'S', summary, reference: 'R',
    customer: { name: 'n'.repeat(500), address: 'a'.repeat(500) }
  });
  assert.ok(msg.includes('n'.repeat(C.MAX_NAME)));
  assert.ok(!msg.includes('n'.repeat(C.MAX_NAME + 1)));
  assert.ok(!msg.includes('a'.repeat(C.MAX_ADDRESS + 1)));
});

test('whatsappUrl encode le message et nettoie le numéro', () => {
  const url = C.whatsappUrl('+33 6 12 34 56 78', 'a b\nc&d');
  assert.equal(url, 'https://wa.me/33612345678?text=a%20b%0Ac%26d');
});

test('orderReference a un format stable', () => {
  const ref = C.orderReference(new Date('2026-12-05T10:00:00Z'), () => 0.5);
  assert.match(ref, /^CMD-261205-[0-9A-Z]{4}$/);
});

test('matchesQuery ignore accents, casse, et exige tous les mots', () => {
  const p = PRODUCTS[0];
  assert.equal(C.matchesQuery(p, 'visiere'), true);
  assert.equal(C.matchesQuery(p, 'VISIÈRE cils'), true);
  assert.equal(C.matchesQuery(p, 'visiere ongles'), false);
  assert.equal(C.matchesQuery(p, '   '), true);
});
