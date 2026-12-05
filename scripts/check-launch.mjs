// Liste ce qui reste à compléter avant la mise en ligne.
// Usage : node scripts/check-launch.mjs   (code de sortie 1 s'il reste des points bloquants)
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const Core = require('../cart-core.js');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'config.js'), 'utf8'), ctx);
const C = ctx.window.CONFIG;
const products = JSON.parse(fs.readFileSync(path.join(ROOT, 'products.json'), 'utf8')).products;
const filled = s => String(s ?? '').trim() !== '';

const blocking = [];
const recommended = [];
const need = (cond, label) => { if (!cond) blocking.push(label); };
const nice = (cond, label) => { if (!cond) recommended.push(label); };

need(Core.isValidPhone(C.whatsapp), 'whatsapp : numéro réel (format 33612345678). Sans lui, la commande est désactivée.');
need(filled(C.siteUrl), 'siteUrl : adresse publique en https (référencement, aperçus, plan du site).');
need(/^https:\/\//.test(C.siteUrl || 'https://'), 'siteUrl : doit commencer par https://');
for (const [k, label] of [['email', 'e-mail'], ['phone', 'téléphone'], ['address', 'adresse postale']]) need(filled(C.contact[k]), `contact.${k} : ${label}`);
for (const [k, label] of [['companyName', 'raison sociale'], ['legalForm', 'forme juridique'], ['siret', 'SIRET'], ['vatMention', 'mention TVA (TTC ou non applicable)'], ['publisher', 'directeur de la publication'], ['hostName', 'hébergeur (nom)'], ['hostAddress', 'hébergeur (adresse)'], ['mediator', 'médiateur de la consommation'], ['lastUpdate', 'date de mise à jour des documents']]) need(filled(C.legal[k]), `legal.${k} : ${label}`);
for (const [k, label] of [['carrier', 'transporteur'], ['zones', 'zones desservies'], ['delay', 'délais'], ['fees', 'frais de livraison'], ['returnsAddress', 'adresse de retour'], ['returnsCost', 'qui paie le retour']]) need(filled(C.shipping[k]), `shipping.${k} : ${label}`);
for (const [k, label] of [['methods', 'moyens de paiement'], ['when', 'moment du paiement']]) need(filled(C.payment[k]), `payment.${k} : ${label}`);

nice(products.every(p => filled(p.image)), 'products.json : photo de chaque produit (champ "image", chemin relatif, + "imageWidth"/"imageHeight").');
nice(Object.values(C.social).some(filled), 'social : au moins un réseau social.');
nice(filled(C.contact.hours), 'contact.hours : horaires.');
nice(filled(C.play.packageName) && filled(C.play.sha256), 'play.packageName et play.sha256 : requis pour Google Play (assetlinks.json).');
nice(fs.existsSync(path.join(ROOT, 'og-image.png')), 'og-image.png : image d\'aperçu de partage (npm run assets).');

const show = (title, list) => { if (list.length) { console.log(`\n${title}`); for (const l of list) console.log(`  - ${l}`); } };
show('BLOQUANT avant mise en ligne :', blocking);
show('Recommandé :', recommended);
console.log(blocking.length ? `\n${blocking.length} point(s) bloquant(s).` : '\nRien de bloquant : prêt à publier.');
process.exit(blocking.length ? 1 : 0);
