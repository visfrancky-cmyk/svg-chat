# Publier LASHÉO sur Google Play – suivi

## État actuel
- Application web LASHÉO (catalogue, panier, commande par WhatsApp), installable sur téléphone (manifest + service worker).
- 1 produit : Visière Protège-Cils LASHÉO – Boîte de 50 (24,90 €).
- Numéro WhatsApp encore factice dans `config.js` (à remplacer).
- Boutique Shopify : LASHÉO (w0xi0y-0h.myshopify.com), non utilisée par l'application.

## À faire
1. [Utilisateur] Créer le compte Google Play Console (play.google.com/console, ~25 € une fois, vérification d'identité).
2. [Claude] Mettre le site en ligne sur une adresse publique en https.
3. [Claude] Préparer : icône PNG 512×512, politique de confidentialité, textes de la fiche, captures d'écran.
4. [Claude] Générer le fichier Android (.aab) avec PWABuilder ou Bubblewrap.
5. [Utilisateur] Envoyer le .aab dans la Console, remplir la fiche, lancer le test fermé si demandé (comptes personnels : ~12 testeurs / 14 jours, à vérifier).
6. Validation par Google, puis publication.

## À compléter
- Vrai numéro WhatsApp, vrais produits et photos.
