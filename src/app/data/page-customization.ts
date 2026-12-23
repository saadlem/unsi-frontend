/**
 * Per-page customization manifest.
 *
 * - `textGroups` reference i18n key prefixes: every French key starting with
 *   one of the prefixes becomes editable from the admin.
 * - `sections` map stable ids to elements of the page so the admin can hide,
 *   show and reorder them.
 */
export interface PageTextGroup {
  label: string;
  prefixes: string[];
}

export interface PageSectionDef {
  id: string;
  label: string;
  selector: string;
}

export interface PageCustomizationSchema {
  slug: string;
  label: string;
  textGroups: PageTextGroup[];
  sections: PageSectionDef[];
}

export const PAGE_COLOR_FIELDS = [
  { key: 'title', label: 'Titres' },
  { key: 'text', label: 'Textes' },
  { key: 'accent', label: 'Accent / boutons' },
  { key: 'background', label: 'Fond de page' }
] as const;

export const PAGE_CUSTOMIZATION: PageCustomizationSchema[] = [
  {
    slug: 'products',
    label: 'Boutique / Produits',
    textGroups: [{ label: 'Boutique', prefixes: ['products.'] }],
    sections: [
      { id: 'header', label: 'En-tête', selector: '.products-header' },
      { id: 'toolbar', label: 'Filtres et recherche', selector: '.products-toolbar' },
      { id: 'grid', label: 'Grille produits', selector: '.products-grid' }
    ]
  },
  {
    slug: 'product-detail',
    label: 'Fiche produit',
    textGroups: [{ label: 'Fiche produit', prefixes: ['pd.', 'products.'] }],
    sections: [
      { id: 'media', label: 'Images', selector: '.detail-media' },
      { id: 'info', label: 'Informations produit', selector: '.detail-info' }
    ]
  },
  {
    slug: 'collection-detail',
    label: 'Fiche collection',
    textGroups: [],
    sections: [
      { id: 'media', label: 'Images', selector: '.detail-media' },
      { id: 'info', label: 'Informations collection', selector: '.detail-info' },
      { id: 'included', label: 'Pièces incluses', selector: '.included' }
    ]
  },
  {
    slug: 'cart',
    label: 'Panier',
    textGroups: [{ label: 'Panier', prefixes: ['cart.'] }],
    sections: [
      { id: 'header', label: 'En-tête', selector: '.cart-header' },
      { id: 'layout', label: 'Contenu et récapitulatif', selector: '.cart-layout' }
    ]
  },
  {
    slug: 'checkout',
    label: 'Commande',
    textGroups: [{ label: 'Commande', prefixes: ['checkout.'] }],
    sections: [
      { id: 'form', label: 'Formulaire', selector: '.checkout-form' },
      { id: 'summary', label: 'Récapitulatif', selector: '.order-summary' }
    ]
  },
  {
    slug: 'order-confirmation',
    label: 'Commande confirmée',
    textGroups: [{ label: 'Confirmation', prefixes: ['oc.'] }],
    sections: [{ id: 'card', label: 'Carte de confirmation', selector: '.confirmation-card' }]
  },
  {
    slug: 'infos',
    label: 'À propos',
    textGroups: [{ label: 'À propos', prefixes: ['infos.'] }],
    sections: [
      { id: 'hero', label: 'En-tête', selector: '.infos-hero' },
      { id: 'contact', label: 'Contact', selector: '.contact-section' }
    ]
  },
  {
    slug: 'faq',
    label: 'FAQ',
    textGroups: [{ label: 'FAQ', prefixes: ['faq.'] }],
    sections: [{ id: 'list', label: 'Liste des questions', selector: '.faq-list' }]
  },
  {
    slug: 'blog',
    label: 'Journal',
    textGroups: [{ label: 'Journal', prefixes: ['blog.'] }],
    sections: [
      { id: 'hero', label: 'En-tête', selector: '.blog-hero' },
      { id: 'filters', label: 'Filtres', selector: '.filters' },
      { id: 'results', label: 'Articles', selector: '.blog-results' }
    ]
  },
  {
    slug: 'blog-detail',
    label: 'Article',
    textGroups: [{ label: 'Journal', prefixes: ['blog.'] }],
    sections: [
      { id: 'article', label: 'Article', selector: '.article' },
      { id: 'related', label: 'À lire aussi', selector: '.related' }
    ]
  },
  {
    slug: 'sur-mesure',
    label: 'Sur mesure',
    textGroups: [{ label: 'Sur mesure', prefixes: ['custom.'] }],
    sections: [
      { id: 'hero', label: 'En-tête', selector: '.custom-hero' },
      { id: 'layout', label: 'Configurateur', selector: '.custom-layout' }
    ]
  },
  {
    slug: 'b2b',
    label: 'B2B',
    textGroups: [{ label: 'B2B', prefixes: ['b2b.'] }],
    sections: [
      { id: 'hero', label: 'En-tête', selector: '.b2b-hero' },
      { id: 'layout', label: 'Simulateur et formulaire', selector: '.b2b-layout' }
    ]
  },
  {
    slug: 'wishlist',
    label: 'Favoris',
    textGroups: [{ label: 'Favoris', prefixes: ['wishlist.'] }],
    sections: [
      { id: 'header', label: 'En-tête', selector: '.wishlist-header' },
      { id: 'grid', label: 'Grille produits', selector: '.products-grid' }
    ]
  },
  {
    slug: 'suivi',
    label: 'Suivi de commande',
    textGroups: [{ label: 'Suivi', prefixes: ['tracking.'] }],
    sections: [
      { id: 'form', label: 'Recherche', selector: '.tracking-form' },
      { id: 'result', label: 'Résultat', selector: '.order-result' }
    ]
  },
  {
    slug: 'notre-histoire',
    label: 'Notre histoire',
    textGroups: [{ label: 'Notre histoire', prefixes: ['histoire.'] }],
    sections: [
      { id: 'body', label: 'Corps de la lettre', selector: '.letter-body' },
      { id: 'signature', label: 'Signature', selector: '.letter-signature' },
      { id: 'cta', label: 'Bouton', selector: '.letter-cta' }
    ]
  }
];

export function pageSchema(slug: string): PageCustomizationSchema | undefined {
  return PAGE_CUSTOMIZATION.find((page) => page.slug === slug);
}
