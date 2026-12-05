# Test de 2 niches : coachs sportifs et créateurs de contenu

Objectif : savoir en 2 semaines laquelle des deux niches donne des inscriptions et des premiers achats, avant de produire le kit complet.

## Ce qui est prêt
- `docs/coachs/` et `docs/createurs/` (le site, prêt à publier) : deux pages d'inscription + une page « merci » qui livre le kit au kit gratuit, avec le kit complet présenté en « réservation ».
- `coachs/kit-gratuit-coachs.md` et `createurs/kit-gratuit-createurs.md` : les kits gratuits de 15 prompts (le contenu envoyé après inscription).
- `scripts-videos.md` : 10 scripts de vidéos courtes (5 par niche).
- `CONCURRENCE.md` : ce qui se vend déjà, et comment se différencier.
- `SUIVI.md` : tableau de suivi et règle de décision.

## Ce qui reste à faire (de ton côté)
1. **Choisir le nom** (« Studio Prompt » est provisoire) dans `docs/config.js`.
2. **Brancher les inscriptions** : une adresse email (`formEmail`) : les inscriptions arrivent dans sa boîte via formsubmit.co (la première fois, il faut cliquer sur le lien de confirmation reçu).
3. **Créer un lien de paiement** (Stripe ou autre) par niche et le coller dans `checkoutUrl`. Sans lien, le bouton d'achat reste caché.
4. **Mettre les pages en ligne** en https (je peux m'en occuper, dis-moi sur quel hébergeur).
5. **Mentions légales et RGPD** : nom de l'éditeur, adresse de contact, politique de confidentialité (pour la collecte d'emails). Je peux préparer un modèle, à faire valider.
6. **Ouvrir un compte** TikTok / Instagram pour chaque niche (ou un compte commun) et poster les vidéos.

## Honnêteté du test
- Aucun faux témoignage, aucun chiffre inventé, aucune promesse de revenu sur les pages.
- Le kit complet est présenté comme « en préparation ». Si quelqu'un l'achète, **on doit le livrer** : c'est pourquoi on ne branche le paiement qu'à partir du moment où on est prêts à le produire (environ 1 semaine).

## Pour voir les pages en local
    cd docs && python3 -m http.server 8001
    puis http://localhost:8001/coachs/ et http://localhost:8001/createurs/

## Mise en ligne (GitHub Pages)
Dépôt → Settings → Pages → Source « Deploy from a branch » → branche `ccr-12cf5f35-q38jxf`, dossier `/docs` → Save. L'adresse apparaît après 1 à 2 minutes.
