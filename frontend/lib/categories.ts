// Categories and filter options for On Street Shopping app

// ==================== SHOP CATEGORIES (unchanged) ====================
export const SHOP_CATEGORIES = {
  'Mode & Accessoires': [
    'Prêt-à-porter femme',
    'Prêt-à-porter homme',
    'Prêt-à-porter enfant',
    'Chaussures',
    'Maroquinerie',
    'Bijouterie / Joaillerie',
    'Horlogerie',
    'Accessoires de mode',
    'Lingerie',
    'Friperie / Seconde main',
  ],
  'Restauration & Alimentation': [
    'Restaurant traditionnel',
    'Restaurant gastronomique',
    'Brasserie',
    'Fast-food',
    'Street food',
    'Pizzeria',
    'Restaurant asiatique',
    'Restaurant italien',
    'Restaurant végétarien / vegan',
    'Boulangerie',
    'Pâtisserie',
    'Chocolaterie',
    'Fromagerie',
    'Boucherie / Charcuterie',
    'Poissonnerie',
    'Primeur',
    'Épicerie fine',
    'Supérette',
    'Caviste',
    'Salon de thé',
    'Café / Bar',
  ],
  'Beauté & Bien-être': [
    'Coiffeur',
    'Barbier',
    'Institut de beauté',
    'Onglerie',
    'Spa',
    'Parfumerie',
    'Boutique cosmétique',
    'Centre de massage',
    'Esthétique médicale',
  ],
  'Maison & Décoration': [
    'Magasin de décoration',
    'Mobilier',
    'Literie',
    'Arts de la table',
    'Fleuriste',
    'Jardinerie urbaine',
    'Antiquaire',
    'Brocante',
  ],
  'High-Tech & Multimédia': [
    'Téléphonie mobile',
    'Informatique',
    'Électronique',
    'Réparation smartphones',
    'Jeux vidéo',
    'Photographie',
  ],
  'Culture & Loisirs': [
    'Librairie',
    'Papeterie',
    'Presse / Tabac',
    'Disquaire',
    'Magasin de jouets',
    'Articles de sport',
    'Galerie d\'art',
    'Magasin d\'instruments de musique',
  ],
  'Services': [
    'Banque',
    'Assurance',
    'Agence immobilière',
    'Agence de voyage',
    'Bureau de poste',
    'Pressing',
    'Cordonnier',
    'Retoucherie',
    'Reproduction de clés',
    'Opticien',
    'Pharmacie',
    'Cabinet médical',
    'Cabinet dentaire',
    'Auto-école',
  ],
  'Mobilité': [
    'Location de vélos',
    'Location de voitures',
    'Vente / réparation de vélos',
    'Parking',
  ],
  'Animaux': [
    'Animalerie',
    'Toilettage pour animaux',
  ],
};

export const CATEGORY_ICONS: Record<string, string> = {
  'Mode & Accessoires': 'shirt',
  'Restauration & Alimentation': 'restaurant',
  'Beauté & Bien-être': 'sparkles',
  'Maison & Décoration': 'home',
  'High-Tech & Multimédia': 'phone-portrait',
  'Culture & Loisirs': 'book',
  'Services': 'briefcase',
  'Mobilité': 'car',
  'Animaux': 'paw',
};

export const ALL_CATEGORIES = Object.values(SHOP_CATEGORIES).flat();

export const getParentCategory = (subCategory: string): string | null => {
  for (const [parent, subs] of Object.entries(SHOP_CATEGORIES)) {
    if (subs.includes(subCategory)) {
      return parent;
    }
  }
  return null;
};

// ==================== NEW CRITERIA ====================

export const EVENTS = [
  'Mariage',
  'Anniversaire',
  'Baptême',
  'Soirée',
  'Rentrée scolaire',
  'Naissance',
  'Noël',
  'Soldes',
  'Saint-Valentin',
  'Fête des mères',
  'Été',
  'Hiver',
  'Cadeau dernière minute',
  'Besoin immédiat',
];

export const DISTANCES = [
  '0 – 50 m (1mn)',
  '50 – 150 m (3mn)',
  '150 – 300 m (6mn)',
  '300 – 500 m (10mn)',
];

export const AGES = [
  '0 – 12 mois',
  '0 - 1 an',
  '1 - 2 ans',
  '3 - 5 ans',
  '6 - 8 ans',
  '9 - 11 ans',
  '12 - 14 ans',
  '15 - 17 ans',
  '18 – 24 ans',
  '25 – 34 ans',
  '35 – 44 ans',
  '45 – 54 ans',
  '55 – 64 ans',
  '65+ ans',
];

export const BUDGETS = [
  '< 20 €',
  '20 – 50 €',
  '50 – 100 €',
  '100 – 300 €',
  '300 – 1 000 €',
  '> 1 000 €',
];

export const GENDERS = [
  'Femme',
  'Homme',
  'Non genré',
  'Mixte',
];

export const WEATHER = [
  'Pluie',
  'Froid',
  'Canicule',
  'Vent',
  'Soleil',
  'Jour',
  'Nuit',
  'Neige',
];

export const BEHAVIORAL = [
  'Touriste',
  'Habitué',
  'Première fois',
  'Pressé',
  'Flâneur',
  'En pause déjeuner',
];

export const SIZES = [
  // Standard sizes
  'XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL+',
  // EU numeric sizes
  '32', '34', '36', '38', '40', '42', '44', '46', '48+',
  // Waist sizes
  'W28', 'W30', 'W32', 'W34', 'W36', 'W38+',
  // Bra sizes
  '85A', '85B', '85C', '90A', '90B', '90C', '95A', '95B', '95C',
];

// Size groups for better UI
export const SIZE_GROUPS = {
  'Tailles standards': ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL+'],
  'Tailles numériques (EU)': ['32', '34', '36', '38', '40', '42', '44', '46', '48+'],
  'Tour de taille': ['W28', 'W30', 'W32', 'W34', 'W36', 'W38+'],
  'Bonnets': ['85A', '85B', '85C', '90A', '90B', '90C', '95A', '95B', '95C'],
};

// Criteria icons
export const CRITERIA_ICONS: Record<string, string> = {
  'Événements': 'calendar',
  'Distance': 'navigate',
  'Âge': 'people',
  'Budget': 'cash',
  'Genre': 'person',
  'Météo': 'cloud',
  'Comportemental': 'walk',
  'Taille': 'resize',
  'Marque': 'pricetag',
};

// All criteria for voice analysis
export const ALL_CRITERIA = {
  events: EVENTS,
  distances: DISTANCES,
  ages: AGES,
  budgets: BUDGETS,
  genders: GENDERS,
  weather: WEATHER,
  behavioral: BEHAVIORAL,
  sizes: SIZES,
};
