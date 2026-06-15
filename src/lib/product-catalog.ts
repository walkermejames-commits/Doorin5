export interface Product {
  id: string;
  name: string;
  category: string;
  rrpPence: number;
  sellPricePence: number;
  markupPercent: number;
  ageRestricted: boolean;
  notes?: string;
  sourceNote: string;
}

export const PRODUCT_CATALOG: Product[] = [
  // Milk
  {
    id: 'milk-1l-semi',
    name: 'Semi-skimmed milk 1L',
    category: 'Milk',
    rrpPence: 120,
    sellPricePence: Math.round(120 * 1.2),
    markupPercent: 20,
    ageRestricted: false,
    notes: 'Standard semi-skimmed',
    sourceNote: 'starter estimate - verify before live use',
  },
  {
    id: 'milk-1l-whole',
    name: 'Whole milk 1L',
    category: 'Milk',
    rrpPence: 125,
    sellPricePence: Math.round(125 * 1.2),
    markupPercent: 20,
    ageRestricted: false,
    sourceNote: 'starter estimate - verify before live use',
  },
  // Bread
  {
    id: 'bread-white-800g',
    name: 'White bread 800g sliced',
    category: 'Bread',
    rrpPence: 95,
    sellPricePence: Math.round(95 * 1.2),
    markupPercent: 20,
    ageRestricted: false,
    sourceNote: 'starter estimate - verify before live use',
  },
  {
    id: 'bread-wholemeal-800g',
    name: 'Wholemeal bread 800g sliced',
    category: 'Bread',
    rrpPence: 110,
    sellPricePence: Math.round(110 * 1.2),
    markupPercent: 20,
    ageRestricted: false,
    sourceNote: 'starter estimate - verify before live use',
  },
  // Eggs
  {
    id: 'eggs-6-medium',
    name: 'Medium free-range eggs 6 pack',
    category: 'Eggs',
    rrpPence: 180,
    sellPricePence: Math.round(180 * 1.2),
    markupPercent: 20,
    ageRestricted: false,
    sourceNote: 'starter estimate - verify before live use',
  },
  // Tea / coffee
  {
    id: 'tea-pg-80',
    name: 'PG Tips tea bags 80 pack',
    category: 'Tea / coffee',
    rrpPence: 250,
    sellPricePence: Math.round(250 * 1.2),
    markupPercent: 20,
    ageRestricted: false,
    sourceNote: 'starter estimate - verify before live use',
  },
  {
    id: 'coffee-instant-200g',
    name: 'Instant coffee 200g jar',
    category: 'Tea / coffee',
    rrpPence: 350,
    sellPricePence: Math.round(350 * 1.2),
    markupPercent: 20,
    ageRestricted: false,
    sourceNote: 'starter estimate - verify before live use',
  },
  // Sugar
  {
    id: 'sugar-1kg',
    name: 'Granulated sugar 1kg',
    category: 'Sugar',
    rrpPence: 80,
    sellPricePence: Math.round(80 * 1.2),
    markupPercent: 20,
    ageRestricted: false,
    sourceNote: 'starter estimate - verify before live use',
  },
  // Soft drinks
  {
    id: 'coke-500ml',
    name: 'Coca-Cola 500ml bottle',
    category: 'Soft drinks',
    rrpPence: 130,
    sellPricePence: Math.round(130 * 1.2),
    markupPercent: 20,
    ageRestricted: false,
    sourceNote: 'starter estimate - verify before live use',
  },
  {
    id: 'pepsi-max-500ml',
    name: 'Pepsi Max 500ml',
    category: 'Soft drinks',
    rrpPence: 120,
    sellPricePence: Math.round(120 * 1.2),
    markupPercent: 20,
    ageRestricted: false,
    sourceNote: 'starter estimate - verify before live use',
  },
  // Crisps / snacks
  {
    id: 'crisps-walkers-6pk',
    name: 'Walkers crisps 6 pack variety',
    category: 'Crisps / snacks',
    rrpPence: 200,
    sellPricePence: Math.round(200 * 1.2),
    markupPercent: 20,
    ageRestricted: false,
    sourceNote: 'starter estimate - verify before live use',
  },
  {
    id: 'chocolate-dairy-milk-200g',
    name: 'Cadbury Dairy Milk 200g',
    category: 'Chocolate / sweets',
    rrpPence: 180,
    sellPricePence: Math.round(180 * 1.2),
    markupPercent: 20,
    ageRestricted: false,
    sourceNote: 'starter estimate - verify before live use',
  },
  // Basic toiletries
  {
    id: 'toilet-roll-4pk',
    name: 'Toilet roll 4 pack',
    category: 'Basic toiletries',
    rrpPence: 250,
    sellPricePence: Math.round(250 * 1.2),
    markupPercent: 20,
    ageRestricted: false,
    sourceNote: 'starter estimate - verify before live use',
  },
  {
    id: 'shampoo-250ml',
    name: 'Basic shampoo 250ml',
    category: 'Basic toiletries',
    rrpPence: 150,
    sellPricePence: Math.round(150 * 1.2),
    markupPercent: 20,
    ageRestricted: false,
    sourceNote: 'starter estimate - verify before live use',
  },
  // Paracetamol / pharmacy basics
  {
    id: 'paracetamol-16pk',
    name: 'Paracetamol 500mg 16 pack',
    category: 'Pharmacy basics',
    rrpPence: 65,
    sellPricePence: Math.round(65 * 1.2),
    markupPercent: 20,
    ageRestricted: true,
    notes: 'Age restricted - ID check required. Sold in compliance with UK pharmacy rules. FC must verify stock and legal sale.',
    sourceNote: 'starter estimate - verify before live use. Restricted item - do not promote as live without full compliance audit.',
  },
  // Pet food basics
  {
    id: 'dog-food-400g',
    name: 'Pedigree dog food can 400g',
    category: 'Pet food basics',
    rrpPence: 110,
    sellPricePence: Math.round(110 * 1.2),
    markupPercent: 20,
    ageRestricted: false,
    sourceNote: 'starter estimate - verify before live use',
  },
  // Household basics
  {
    id: 'washing-up-liquid-500ml',
    name: 'Washing up liquid 500ml',
    category: 'Household basics',
    rrpPence: 120,
    sellPricePence: Math.round(120 * 1.2),
    markupPercent: 20,
    ageRestricted: false,
    sourceNote: 'starter estimate - verify before live use',
  },
];

export function getProductById(id: string): Product | undefined {
  return PRODUCT_CATALOG.find(p => p.id === id);
}

export function getProductsByCategory(category: string): Product[] {
  return PRODUCT_CATALOG.filter(p => p.category === category);
}

export const PRODUCT_CATEGORIES = Array.from(new Set(PRODUCT_CATALOG.map(p => p.category)));
