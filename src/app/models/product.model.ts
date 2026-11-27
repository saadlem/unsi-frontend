export type ProductKind = 'unique' | 'collection';

export interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  image: string;
  category: string;
  /** Pièce seule vs ensemble / collection. */
  kind: ProductKind;
  rating: number;
  stock: number;
  inStock: boolean;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface Order {
  items: CartItem[];
  total: number;
  customer: CustomerInfo;
  date: Date;
  status: string;
}

export interface CustomerInfo {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  zipCode: string;
}
