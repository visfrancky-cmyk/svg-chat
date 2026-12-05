# Publier LASHÉO sur Google Play – suivi

## État actuel
- Site LASHÉO complet : catalogue, fiches produit, panier accessible, commande par WhatsApp, pages légales.
- Installable (PWA) : manifeste complet, icônes PNG 192/512 et « maskable », captures d'écran, mode hors ligne.
- 1 produit : Visière Protège-Cils LASHÉO – Boîte de 50 (24,90 €), sans photo pour l'instant.
- Politique de confidentialité : `confidentialite.html` (exigée par Google Play).
- Boutique Shopify : LASHÉO (w0xi0y-0h.myshopify.com), non utilisée par l'application.

## Reste à faire (voir aussi `node scripts/check-launch.mjs`)
1. [Utilisateur] Vrai numéro WhatsApp, identité légale, livraison, paiement : tout dans `config.js`.
2. [Utilisateur] Compte Google Play Console (~25 € une fois, vérification d'identité).
3. [À faire] Héberger le site en https sur un domaine public, renseigner `siteUrl`.
4. [À faire] Générer le fichier Android (.aab) avec PWABuilder ou Bubblewrap :
   nom de paquet à choisir (ex. `com.lasheo.app`), à reporter dans `config.js` (`play.packageName`).
5. [Utilisateur] Dans la Console Play, récupérer l'empreinte SHA-256 de la clé de signature,
   la reporter dans `config.js` (`play.sha256`), relancer `node scripts/build.mjs` :
   cela génère `.well-known/assetlinks.json` (sans lui, l'application affiche une barre d'adresse).
6. [Utilisateur] Envoyer le .aab, remplir la fiche (textes, captures dans `screenshots/`), lancer le test fermé
   si demandé (comptes personnels : environ 12 testeurs pendant 14 jours, à vérifier dans la Console).
7. Validation par Google, puis publication.

## Points de vigilance
- Google peut refuser une application « site web enveloppé » à faible valeur : photos réelles,
  plusieurs produits et pages légales complètes augmentent les chances d'acceptation.
- La vente de produits physiques par messagerie est admise ; l'application ne doit pas proposer d'achat numérique.
