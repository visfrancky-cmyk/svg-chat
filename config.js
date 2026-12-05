// Réglages de LASHÉO – SEUL fichier à modifier pour la boutique.
// Après chaque modification : `node scripts/build.mjs` puis `node scripts/check-launch.mjs`.
// Tout champ laissé vide apparaît surligné « À compléter » sur les pages légales,
// et `check-launch` liste ce qui bloque la mise en ligne.
window.CONFIG = {
  shopName: "LASHÉO",
  tagline: "Visières protège-cils pour poses de cils",

  // Adresse publique du site, SANS barre finale (ex. "https://www.lasheo.fr").
  // Indispensable pour le référencement (canonical, plan du site, aperçus de partage).
  siteUrl: "",

  // Numéro WhatsApp de la boutique : format international, chiffres seulement (ex. "33612345678").
  whatsapp: "33600000000",

  contact: {
    email: "",
    phone: "",
    address: "",           // adresse postale complète
    hours: ""              // ex. "Du lundi au vendredi, 9 h – 18 h"
  },

  // Identité de l'éditeur : obligatoire pour les mentions légales.
  legal: {
    companyName: "",       // raison sociale ou nom de l'entrepreneur individuel
    legalForm: "",         // ex. "Micro-entreprise", "SAS", "SARL"
    capital: "",           // capital social (sociétés uniquement, sinon laisser vide)
    siret: "",
    rcs: "",               // ex. "RCS Paris 123 456 789" (si immatriculé)
    vatNumber: "",         // n° de TVA intracommunautaire, ou laisser vide
    vatMention: "",        // ex. "Prix TTC" ou "TVA non applicable, art. 293 B du CGI"
    publisher: "",         // directeur de la publication
    hostName: "",          // hébergeur du site (nom)
    hostAddress: "",       // hébergeur : adresse et contact
    mediator: "",          // médiateur de la consommation (nom, site, adresse)
    lastUpdate: ""         // date de dernière mise à jour des documents, ex. "5 décembre 2026"
  },

  // Livraison et retours : à décrire précisément (affiché sur la page Livraison et sur les CGV).
  shipping: {
    carrier: "",           // transporteur(s)
    zones: "",             // pays / zones desservis
    delay: "",             // délai de préparation + d'acheminement
    fees: "",              // frais de port (ou grille)
    freeFrom: "",          // seuil de livraison offerte, ou laisser vide
    returnsAddress: "",    // adresse de retour
    returnsCost: ""        // qui paie le retour
  },

  // Moyens de paiement acceptés et moment du paiement (CGV).
  payment: {
    methods: "",           // ex. "Virement, PayPal, lien de paiement sécurisé envoyé par WhatsApp"
    when: ""               // ex. "À la confirmation de la commande"
  },

  social: {
    instagram: "",
    tiktok: "",
    facebook: ""
  },

  // Google Play (application Android).
  play: {
    packageName: "",       // ex. "com.lasheo.app"
    sha256: ""             // empreinte SHA-256 de la clé de signature (Console Play), pour assetlinks.json
  }
};
