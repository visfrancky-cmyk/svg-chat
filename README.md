# LASHÉO – application boutique

Site/app web responsive : catalogue, filtres, recherche, panier, commande envoyée à la boutique par WhatsApp.
Indépendant de Shopify.

## Lancer
    python3 -m http.server 8000   # puis http://localhost:8000

## Personnaliser
- `config.js` : nom, numéro WhatsApp, contact.
- `products.json` : vos produits (nom, catégorie, prix, image, description).

## Sur téléphone
Une fois le site hébergé en https : Android (Chrome) → menu → « Installer l'application » ; iPhone (Safari) → Partager → « Sur l'écran d'accueil ».
