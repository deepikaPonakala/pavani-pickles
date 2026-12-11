export interface PickleProduct {
  id: string;
  name: string;
  subtitle: string;
  category: 'veg' | 'non-veg';
  spiceLevel: 'Medium' | 'Spicy' | 'Extra Fiery';
  price: number;
  weight: string;
  masalaColor: string;
  oilColor: string;
  labelBg: string;
  accentColor: string;
  ingredients: string[];
  description: string;
  isOutOfStock?: boolean;
}

export const PICKLES: PickleProduct[] = [
  {
    id: 'aavakaya',
    name: 'Aavakaya',
    subtitle: 'Traditional Cut Raw Mango',
    category: 'veg',
    spiceLevel: 'Spicy',
    price: 299,
    weight: '500g',
    masalaColor: '#9e1b14',
    oilColor: '#d95b16',
    labelBg: '#fdf6e7',
    accentColor: '#15803d',
    ingredients: ['Raw Jalal Mango', 'Guntur Red Chili', 'Mustard Powder', 'Cold-Pressed Sesame Oil'],
    description: 'Classic hand-cut raw mangoes cured in stone-ground mustard powder, fiery Guntur chilies, and pure gingelly oil.'
  },
  {
    id: 'pachi-maagayi',
    name: 'Pachi Maagayi',
    subtitle: 'Fresh Raw Mango Slices',
    category: 'veg',
    spiceLevel: 'Spicy',
    price: 299,
    weight: '500g',
    masalaColor: '#b82914',
    oilColor: '#e87a1e',
    labelBg: '#f6faf4',
    accentColor: '#15803d',
    ingredients: ['Fresh Tender Raw Mango', 'Guntur Red Chili', 'Roasted Mustard & Fenugreek', 'Cold-Pressed Sesame Oil'],
    description: 'Crisp, freshly peeled raw mango slices cured immediately without sun-drying for a juicy, bright, and tangy homemade flavor.'
  },
  {
    id: 'yendu-maagayi',
    name: 'Yendu Maagayi',
    subtitle: 'Sun-Dried Mango Strips',
    category: 'veg',
    spiceLevel: 'Spicy',
    price: 329,
    weight: '500g',
    masalaColor: '#7a1810',
    oilColor: '#c94912',
    labelBg: '#fdf6e7',
    accentColor: '#15803d',
    ingredients: ['Sun-Dried Mango Strips', 'Guntur Chili Powder', 'Fenugreek & Mustard', 'Pure Gingelly Oil'],
    description: 'Traditional sun-dried raw mango pieces slow-cured in aromatic mustard, fenugreek, and sesame oil for deep, concentrated tang.'
  },
  {
    id: 'gongura-pickle',
    name: 'Gongura Pickle',
    subtitle: 'Tangy Red Sorrel Leaves',
    category: 'veg',
    spiceLevel: 'Extra Fiery',
    price: 319,
    weight: '500g',
    masalaColor: '#5c140e',
    oilColor: '#b83314',
    labelBg: '#f4f9f4',
    accentColor: '#15803d',
    ingredients: ['Fresh Red Gongura', 'Dried Red Chilies', 'Crushed Garlic', 'Tamarind & Cumin'],
    description: 'Velvety sorrel leaves slow-cooked with roasted red chilies and tempered whole garlic cloves for an authentic tangy kick.'
  },
  {
    id: 'prawn-pickle',
    name: 'Prawn Pickle',
    subtitle: 'Coastal Royyala Pachadi',
    category: 'non-veg',
    spiceLevel: 'Spicy',
    price: 529,
    weight: '500g',
    masalaColor: '#8c2318',
    oilColor: '#e0631b',
    labelBg: '#fffaf0',
    accentColor: '#b91c1c',
    ingredients: ['Cleaned Tiger Prawns', 'Fresh Curry Leaves', 'Lemon Juice', 'Roasted Coastal Masala'],
    description: 'Juicy coastal prawns golden-roasted with crisp curry leaves, tangy lemon zest, and freshly ground coastal spices.'
  },
  {
    id: 'chicken-pickle',
    name: 'Chicken Pickle',
    subtitle: 'Boneless Andhra Style',
    category: 'non-veg',
    spiceLevel: 'Extra Fiery',
    price: 449,
    weight: '500g',
    masalaColor: '#7a1612',
    oilColor: '#c94312',
    labelBg: '#fff5f5',
    accentColor: '#b91c1c',
    ingredients: ['Boneless Chicken', 'Ginger-Garlic Paste', 'Homemade Garam Masala', 'Cold-Pressed Groundnut Oil'],
    description: 'Tender boneless chicken pieces seared and infused overnight in roasted aromatic spices and rich red chili oil.'
  },
  {
    id: 'mutton-pickle',
    name: 'Mutton Pickle',
    subtitle: 'Slow-Cooked Royal Spice',
    category: 'non-veg',
    spiceLevel: 'Extra Fiery',
    price: 599,
    weight: '500g',
    masalaColor: '#59110e',
    oilColor: '#a82d11',
    labelBg: '#fdf2f2',
    accentColor: '#b91c1c',
    ingredients: ['Tender Boneless Mutton', 'Black Pepper & Cloves', 'Guntur Chili', 'Cold-Pressed Sesame Oil'],
    description: 'Succulent boneless mutton slow-cooked with whole garam masala, black pepper, and fiery red chili oil.'
  }
];

export type JarWeight = '250g' | '500g' | '1kg';

export const JAR_WEIGHTS: JarWeight[] = ['250g', '500g', '1kg'];

export interface CartItem {
  key: string;
  product: PickleProduct;
  weight: JarWeight;
  unitPrice: number;
  quantity: number;
}

export type OrderStatus = 'Order Received' | 'Freshly Packed' | 'Shipped' | 'Delivered';

export interface Order {
  orderId: string;
  customerName: string;
  customerPhone: string;
  pincode: string;
  deliveryAddress: string;
  items: CartItem[];
  total: number;
  paymentMethod: 'UPI' | 'COD';
  codFee?: number;
  utrNumber?: string;
  status: OrderStatus;
  createdAt: string;
}

export function getPriceForWeight(basePrice500g: number, weight: JarWeight): number {
  if (weight === '250g') return Math.round(basePrice500g * 0.55);
  if (weight === '1kg') return Math.round(basePrice500g * 1.85);
  return basePrice500g;
}