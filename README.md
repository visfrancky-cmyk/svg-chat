# LASHÉO – boutique en ligne

Site statique (aucune dépendance) : catalogue, fiches produit, panier, commande envoyée par WhatsApp,
pages légales, référencement, installable sur téléphone (PWA), prêt pour Google Play.

## Où modifier quoi
| Je veux changer… | Fichier |
|---|---|
| Numéro WhatsApp, contact, identité légale, livraison, paiement, réseaux, adresse du site | `config.js` |
| Produits (nom, catégorie, prix, description, photo) | `products.json` |
| Apparence | `style.css` |

**Ne modifiez pas à la main** les pages `.html`, `sitemap.xml`, `robots.txt`, `_headers`, `manifest.webmanifest`
ni `sw.js` : ils sont générés.

## Après chaque modification
    node scripts/build.mjs          # régénère les pages, le plan du site, le manifeste, le service worker
    node scripts/check-launch.mjs   # liste ce qu'il reste à compléter avant la mise en ligne
    node --test tests/*.test.js     # tests de la logique du panier

Sur les pages légales, tout champ vide de `config.js` apparaît **surligné en jaune « À compléter »**.
Ne publiez pas tant que `check-launch` signale des points bloquants.

## Ajouter une photo produit
Déposez l'image (WebP ou JPEG, ~800 px) dans `images/`, puis dans `products.json` :
`"image": "images/visiere-50.webp", "imageAlt": "description de l'image", "imageWidth": 800, "imageHeight": 800`.

## Tester en local
    python3 -m http.server 8000     # puis http://localhost:8000

## Mettre en ligne
Hébergez le dossier sur un hébergeur statique en **https** (Cloudflare Pages, Netlify, GitHub Pages).
Le fichier `_headers` (sécurité : CSP, HSTS…) est lu par Cloudflare Pages et Netlify ; pour un autre
hébergeur, reprenez ces en-têtes dans sa configuration. Renseignez `siteUrl` dans `config.js`, relancez le build.

## Images du site
`node scripts/make-assets.cjs` régénère les icônes PNG, l'image d'aperçu de partage et les captures d'écran
(nécessite Playwright). À relancer si le logo ou le design changent.

## Sur téléphone
Android (Chrome) → menu → « Installer l'application » ; iPhone (Safari) → Partager → « Sur l'écran d'accueil ».

## Avertissement
Les textes légaux (CGV, confidentialité, mentions) sont des modèles conformes au droit français courant,
alimentés par `config.js`. Faites-les relire par un professionnel avant l'ouverture au public.
