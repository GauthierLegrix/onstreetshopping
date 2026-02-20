// Pricing data for all categories
// Lambda = basic visit, 1_critere = 1 criterion match, 3_criteres = 3+ criteria match, Achat = purchase

export interface CategoryPricing {
  category: string;
  lambda: number;
  one_criterion: number;
  three_criteria: number;
  purchase: number;
}

export const CATEGORY_PRICING: CategoryPricing[] = [
  { category: "Prêt-à-porter femme", lambda: 0.1, one_criterion: 0.3, three_criteria: 0.5, purchase: 1.0 },
  { category: "Prêt-à-porter homme", lambda: 0.1, one_criterion: 0.3, three_criteria: 0.5, purchase: 1.0 },
  { category: "Prêt-à-porter enfant", lambda: 0.1, one_criterion: 0.3, three_criteria: 0.5, purchase: 1.0 },
  { category: "Chaussures", lambda: 0.12, one_criterion: 0.35, three_criteria: 0.6, purchase: 1.2 },
  { category: "Maroquinerie", lambda: 0.15, one_criterion: 0.4, three_criteria: 0.7, purchase: 1.5 },
  { category: "Bijouterie / Joaillerie", lambda: 0.25, one_criterion: 0.7, three_criteria: 1.2, purchase: 3.0 },
  { category: "Horlogerie", lambda: 0.25, one_criterion: 0.7, three_criteria: 1.2, purchase: 3.0 },
  { category: "Accessoires de mode", lambda: 0.1, one_criterion: 0.3, three_criteria: 0.5, purchase: 1.0 },
  { category: "Lingerie", lambda: 0.12, one_criterion: 0.35, three_criteria: 0.6, purchase: 1.2 },
  { category: "Friperie / Seconde main", lambda: 0.08, one_criterion: 0.2, three_criteria: 0.35, purchase: 0.7 },
  { category: "Restaurant traditionnel", lambda: 0.12, one_criterion: 0.3, three_criteria: 0.5, purchase: 1.0 },
  { category: "Restaurant gastronomique", lambda: 0.2, one_criterion: 0.6, three_criteria: 1.0, purchase: 2.5 },
  { category: "Brasserie", lambda: 0.12, one_criterion: 0.3, three_criteria: 0.5, purchase: 1.0 },
  { category: "Fast-food", lambda: 0.08, one_criterion: 0.2, three_criteria: 0.35, purchase: 0.7 },
  { category: "Street food", lambda: 0.08, one_criterion: 0.2, three_criteria: 0.35, purchase: 0.7 },
  { category: "Pizzeria", lambda: 0.1, one_criterion: 0.25, three_criteria: 0.45, purchase: 0.9 },
  { category: "Restaurant asiatique", lambda: 0.1, one_criterion: 0.25, three_criteria: 0.45, purchase: 0.9 },
  { category: "Restaurant italien", lambda: 0.12, one_criterion: 0.3, three_criteria: 0.5, purchase: 1.0 },
  { category: "Restaurant végétarien / vegan", lambda: 0.12, one_criterion: 0.3, three_criteria: 0.5, purchase: 1.0 },
  { category: "Boulangerie", lambda: 0.05, one_criterion: 0.15, three_criteria: 0.25, purchase: 0.5 },
  { category: "Pâtisserie", lambda: 0.08, one_criterion: 0.2, three_criteria: 0.35, purchase: 0.7 },
  { category: "Chocolaterie", lambda: 0.1, one_criterion: 0.25, three_criteria: 0.45, purchase: 0.9 },
  { category: "Fromagerie", lambda: 0.08, one_criterion: 0.2, three_criteria: 0.35, purchase: 0.7 },
  { category: "Boucherie / Charcuterie", lambda: 0.08, one_criterion: 0.2, three_criteria: 0.35, purchase: 0.7 },
  { category: "Poissonnerie", lambda: 0.08, one_criterion: 0.2, three_criteria: 0.35, purchase: 0.7 },
  { category: "Primeur", lambda: 0.05, one_criterion: 0.15, three_criteria: 0.25, purchase: 0.5 },
  { category: "Épicerie fine", lambda: 0.12, one_criterion: 0.3, three_criteria: 0.5, purchase: 1.0 },
  { category: "Supérette", lambda: 0.05, one_criterion: 0.15, three_criteria: 0.25, purchase: 0.5 },
  { category: "Caviste", lambda: 0.12, one_criterion: 0.3, three_criteria: 0.5, purchase: 1.2 },
  { category: "Salon de thé", lambda: 0.08, one_criterion: 0.2, three_criteria: 0.35, purchase: 0.7 },
  { category: "Café / Bar", lambda: 0.08, one_criterion: 0.2, three_criteria: 0.35, purchase: 0.7 },
  { category: "Coiffeur", lambda: 0.12, one_criterion: 0.3, three_criteria: 0.5, purchase: 1.5 },
  { category: "Barbier", lambda: 0.1, one_criterion: 0.25, three_criteria: 0.45, purchase: 1.2 },
  { category: "Institut de beauté", lambda: 0.15, one_criterion: 0.4, three_criteria: 0.7, purchase: 2.0 },
  { category: "Onglerie", lambda: 0.1, one_criterion: 0.25, three_criteria: 0.45, purchase: 1.2 },
  { category: "Spa", lambda: 0.2, one_criterion: 0.6, three_criteria: 1.0, purchase: 3.0 },
  { category: "Parfumerie", lambda: 0.12, one_criterion: 0.35, three_criteria: 0.6, purchase: 1.5 },
  { category: "Boutique cosmétique", lambda: 0.12, one_criterion: 0.35, three_criteria: 0.6, purchase: 1.2 },
  { category: "Centre de massage", lambda: 0.15, one_criterion: 0.4, three_criteria: 0.7, purchase: 2.0 },
  { category: "Esthétique médicale", lambda: 0.25, one_criterion: 0.7, three_criteria: 1.2, purchase: 4.0 },
  { category: "Magasin de décoration", lambda: 0.12, one_criterion: 0.35, three_criteria: 0.6, purchase: 1.2 },
  { category: "Mobilier", lambda: 0.2, one_criterion: 0.6, three_criteria: 1.0, purchase: 3.0 },
  { category: "Literie", lambda: 0.2, one_criterion: 0.6, three_criteria: 1.0, purchase: 3.0 },
  { category: "Arts de la table", lambda: 0.12, one_criterion: 0.35, three_criteria: 0.6, purchase: 1.2 },
  { category: "Fleuriste", lambda: 0.08, one_criterion: 0.2, three_criteria: 0.35, purchase: 0.7 },
  { category: "Jardinerie urbaine", lambda: 0.1, one_criterion: 0.25, three_criteria: 0.45, purchase: 1.0 },
  { category: "Antiquaire", lambda: 0.2, one_criterion: 0.6, three_criteria: 1.0, purchase: 3.0 },
  { category: "Brocante", lambda: 0.12, one_criterion: 0.3, three_criteria: 0.5, purchase: 1.2 },
  { category: "Téléphonie mobile", lambda: 0.15, one_criterion: 0.4, three_criteria: 0.7, purchase: 2.0 },
  { category: "Informatique", lambda: 0.15, one_criterion: 0.4, three_criteria: 0.7, purchase: 2.5 },
  { category: "Électronique", lambda: 0.15, one_criterion: 0.4, three_criteria: 0.7, purchase: 2.0 },
  { category: "Réparation smartphones", lambda: 0.12, one_criterion: 0.3, three_criteria: 0.5, purchase: 1.5 },
  { category: "Jeux vidéo", lambda: 0.12, one_criterion: 0.3, three_criteria: 0.5, purchase: 1.2 },
  { category: "Photographie", lambda: 0.15, one_criterion: 0.4, three_criteria: 0.7, purchase: 2.0 },
  { category: "Librairie", lambda: 0.08, one_criterion: 0.2, three_criteria: 0.35, purchase: 0.7 },
  { category: "Papeterie", lambda: 0.05, one_criterion: 0.15, three_criteria: 0.25, purchase: 0.5 },
  { category: "Presse / Tabac", lambda: 0.05, one_criterion: 0.15, three_criteria: 0.25, purchase: 0.5 },
  { category: "Disquaire", lambda: 0.08, one_criterion: 0.2, three_criteria: 0.35, purchase: 0.7 },
  { category: "Magasin de jouets", lambda: 0.1, one_criterion: 0.25, three_criteria: 0.45, purchase: 1.0 },
  { category: "Articles de sport", lambda: 0.12, one_criterion: 0.35, three_criteria: 0.6, purchase: 1.5 },
  { category: "Galerie d'art", lambda: 0.25, one_criterion: 0.7, three_criteria: 1.2, purchase: 4.0 },
  { category: "Magasin d'instruments de musique", lambda: 0.15, one_criterion: 0.4, three_criteria: 0.7, purchase: 2.5 },
  { category: "Banque", lambda: 0.2, one_criterion: 0.6, three_criteria: 1.0, purchase: 5.0 },
  { category: "Assurance", lambda: 0.2, one_criterion: 0.6, three_criteria: 1.0, purchase: 5.0 },
  { category: "Agence immobilière", lambda: 0.25, one_criterion: 0.7, three_criteria: 1.2, purchase: 8.0 },
  { category: "Agence de voyage", lambda: 0.2, one_criterion: 0.6, three_criteria: 1.0, purchase: 4.0 },
  { category: "Bureau de poste", lambda: 0.05, one_criterion: 0.15, three_criteria: 0.25, purchase: 0.5 },
  { category: "Pressing", lambda: 0.08, one_criterion: 0.2, three_criteria: 0.35, purchase: 0.7 },
  { category: "Cordonnier", lambda: 0.08, one_criterion: 0.2, three_criteria: 0.35, purchase: 0.7 },
  { category: "Retoucherie", lambda: 0.08, one_criterion: 0.2, three_criteria: 0.35, purchase: 0.7 },
  { category: "Reproduction de clés", lambda: 0.08, one_criterion: 0.2, three_criteria: 0.35, purchase: 0.7 },
  { category: "Opticien", lambda: 0.15, one_criterion: 0.4, three_criteria: 0.7, purchase: 2.5 },
  { category: "Pharmacie", lambda: 0.08, one_criterion: 0.2, three_criteria: 0.35, purchase: 1.0 },
  { category: "Cabinet médical", lambda: 0.2, one_criterion: 0.6, three_criteria: 1.0, purchase: 6.0 },
  { category: "Cabinet dentaire", lambda: 0.2, one_criterion: 0.6, three_criteria: 1.0, purchase: 8.0 },
  { category: "Auto-école", lambda: 0.15, one_criterion: 0.4, three_criteria: 0.7, purchase: 4.0 },
  { category: "Location de vélos", lambda: 0.1, one_criterion: 0.25, three_criteria: 0.45, purchase: 1.5 },
  { category: "Location de voitures", lambda: 0.2, one_criterion: 0.6, three_criteria: 1.0, purchase: 5.0 },
  { category: "Vente / réparation de vélos", lambda: 0.12, one_criterion: 0.35, three_criteria: 0.6, purchase: 1.5 },
  { category: "Parking", lambda: 0.05, one_criterion: 0.15, three_criteria: 0.25, purchase: 0.5 },
  { category: "Animalerie", lambda: 0.1, one_criterion: 0.25, three_criteria: 0.45, purchase: 1.2 },
  { category: "Toilettage pour animaux", lambda: 0.12, one_criterion: 0.35, three_criteria: 0.6, purchase: 1.5 },
];

// Get pricing for a category (returns default if not found)
export const getPricingForCategory = (category: string): CategoryPricing => {
  const pricing = CATEGORY_PRICING.find(p => p.category === category);
  return pricing || { category, lambda: 0.1, one_criterion: 0.3, three_criteria: 0.5, purchase: 1.0 };
};

// Calculate reward based on criteria match count
export const calculateReward = (
  category: string,
  criteriaMatchCount: number,
  isPurchase: boolean
): number => {
  const pricing = getPricingForCategory(category);
  
  if (isPurchase) {
    return pricing.purchase;
  }
  
  if (criteriaMatchCount >= 3) {
    return pricing.three_criteria;
  }
  
  if (criteriaMatchCount >= 1) {
    return pricing.one_criterion;
  }
  
  return pricing.lambda;
};

// Count matching criteria between user and shop
export const countMatchingCriteria = (
  userCriteria: {
    categories?: string[];
    genders?: string[];
    sizes?: string[];
    ages?: string[];
    brands?: string[];
  },
  shopCriteria: {
    categories?: string[];
    genders?: string[];
    sizes?: string[];
    ages?: string[];
    brands?: string[];
  }
): number => {
  let matchCount = 0;
  
  // Check categories
  if (userCriteria.categories?.some(c => shopCriteria.categories?.includes(c))) {
    matchCount++;
  }
  
  // Check genders
  if (userCriteria.genders?.some(g => shopCriteria.genders?.includes(g))) {
    matchCount++;
  }
  
  // Check sizes
  if (userCriteria.sizes?.some(s => shopCriteria.sizes?.includes(s))) {
    matchCount++;
  }
  
  // Check ages
  if (userCriteria.ages?.some(a => shopCriteria.ages?.includes(a))) {
    matchCount++;
  }
  
  // Check brands (case-insensitive)
  if (userCriteria.brands?.some(b => 
    shopCriteria.brands?.some(sb => sb.toLowerCase().includes(b.toLowerCase()))
  )) {
    matchCount++;
  }
  
  return matchCount;
};
