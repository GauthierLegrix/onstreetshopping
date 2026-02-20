# Scoring Configuration for On Street Shopping

# Points allocation per criteria (total = 100)
SCORING_CRITERIA = {
    "produit": 30,      # Intention déclarée précise, matching sémantique
    "categorie": 20,    # Matching univers ou sous-catégorie
    "budget": 15,       # Compatibilité budget déclaré avec gamme commerce
    "evenement": 10,    # Noël, mariage, naissance, urgence, etc.
    "marque": 8,        # Matching marque exacte ou concurrente
    "taille": 7,        # Matching taille précise
    "meteo": 5,         # Pertinence météo ou contexte immédiat
    "comportement": 3,  # Flâneur, pressé, touriste, intention shopping
    "age": 1,           # Compatibilité tranche d'âge
    "genre": 1,         # Compatibilité genre produit
}

# Coefficients by commerce type
COMMERCE_COEFFICIENTS = {
    # Mode
    "Prêt-à-porter femme": 0.01,
    "Prêt-à-porter homme": 0.01,
    "Prêt-à-porter enfant": 0.009,
    "Chaussures": 0.012,
    "Maroquinerie": 0.015,
    "Bijouterie / Joaillerie": 0.03,
    "Horlogerie": 0.03,
    "Accessoires de mode": 0.01,
    "Lingerie": 0.013,
    "Friperie / Seconde main": 0.008,
    
    # Restauration
    "Restaurant traditionnel": 0.012,
    "Restaurant gastronomique": 0.02,
    "Brasserie": 0.012,
    "Fast-food": 0.008,
    "Street food": 0.008,
    "Pizzeria": 0.01,
    "Restaurant asiatique": 0.01,
    "Restaurant italien": 0.012,
    "Restaurant végétarien / vegan": 0.012,
    
    # Alimentation
    "Boulangerie": 0.005,
    "Pâtisserie": 0.008,
    "Chocolaterie": 0.01,
    "Fromagerie": 0.008,
    "Boucherie / Charcuterie": 0.008,
    "Poissonnerie": 0.008,
    "Primeur": 0.005,
    "Épicerie fine": 0.012,
    "Supérette": 0.005,
    "Caviste": 0.012,
    "Salon de thé": 0.008,
    "Café / Bar": 0.008,
    
    # Beauté & Bien-être
    "Coiffeur": 0.015,
    "Barbier": 0.012,
    "Institut de beauté": 0.018,
    "Onglerie": 0.012,
    "Spa": 0.025,
    "Parfumerie": 0.015,
    "Boutique cosmétique": 0.012,
    "Centre de massage": 0.018,
    "Esthétique médicale": 0.035,
    
    # Maison & Décoration
    "Magasin de décoration": 0.012,
    "Mobilier": 0.025,
    "Literie": 0.025,
    "Arts de la table": 0.012,
    "Fleuriste": 0.008,
    "Jardinerie urbaine": 0.01,
    "Antiquaire": 0.025,
    "Brocante": 0.012,
    
    # High-tech
    "Téléphonie mobile": 0.02,
    "Informatique": 0.022,
    "Électronique": 0.02,
    "Réparation smartphones": 0.015,
    "Jeux vidéo": 0.012,
    "Photographie": 0.02,
    
    # Culture & Loisirs
    "Librairie": 0.008,
    "Papeterie": 0.005,
    "Presse / Tabac": 0.005,
    "Disquaire": 0.008,
    "Magasin de jouets": 0.01,
    "Articles de sport": 0.015,
    "Galerie d'art": 0.03,
    "Magasin d'instruments de musique": 0.02,
    
    # Services financiers
    "Banque": 0.04,
    "Assurance": 0.04,
    "Agence immobilière": 0.06,
    "Agence de voyage": 0.03,
    
    # Services du quotidien
    "Bureau de poste": 0.005,
    "Pressing": 0.008,
    "Cordonnier": 0.008,
    "Retoucherie": 0.008,
    "Reproduction de clés": 0.008,
    
    # Santé
    "Opticien": 0.02,
    "Pharmacie": 0.01,
    "Cabinet médical": 0.05,
    "Cabinet dentaire": 0.06,
    
    # Mobilité
    "Auto-école": 0.03,
    "Location de vélos": 0.015,
    "Location de voitures": 0.035,
    "Vente / réparation de vélos": 0.015,
    "Parking": 0.005,
    
    # Animaux
    "Animalerie": 0.012,
    "Toilettage pour animaux": 0.015,
}

# Default coefficient for unknown commerce types
DEFAULT_COEFFICIENT = 0.01

# Visitor reward percentage (80% of the price paid by the merchant)
VISITOR_REWARD_PERCENTAGE = 0.80

def get_coefficient(categories: list) -> float:
    """Get the highest coefficient from the shop's categories"""
    if not categories:
        return DEFAULT_COEFFICIENT
    
    coefficients = [COMMERCE_COEFFICIENTS.get(cat, DEFAULT_COEFFICIENT) for cat in categories]
    return max(coefficients) if coefficients else DEFAULT_COEFFICIENT
