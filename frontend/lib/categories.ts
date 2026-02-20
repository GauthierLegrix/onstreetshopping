// Categories and filter options for On Street Shopping app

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

// Flatten all categories for simple list
export const ALL_CATEGORIES = Object.values(SHOP_CATEGORIES).flat();

// Get parent category from subcategory
export const getParentCategory = (subCategory: string): string | null => {
  for (const [parent, subs] of Object.entries(SHOP_CATEGORIES)) {
    if (subs.includes(subCategory)) {
      return parent;
    }
  }
  return null;
};

export const GENDERS = ['Homme', 'Femme', 'Mixte', 'Enfant', 'Bébé'];

export const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '34', '36', '38', '40', '42', '44', '46', '48'];

export const AGES = ['Bébé (0-2 ans)', 'Enfant (3-12 ans)', 'Ado (13-17 ans)', 'Adulte (18-60 ans)', 'Senior (60+ ans)'];
