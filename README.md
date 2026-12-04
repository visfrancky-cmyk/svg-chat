# La CO – application boutique

Vitrine web responsive connectée à Shopify : catalogue, filtres, recherche, panier, paiement via le checkout Shopify
(les commandes arrivent dans votre Shopify).

## Lancer
    python3 -m http.server 8000   # puis http://localhost:8000

## Connecter Shopify
Dans `config.js`, renseignez `shopifyDomain` (xxx.myshopify.com) et `storefrontToken`
(Shopify > Paramètres > Applications > Développer des applications > jeton Storefront API,
avec les droits « lire les produits » et « gérer les paniers/checkouts »).
Sans cela, l'application affiche 3 produits d'exemple.
