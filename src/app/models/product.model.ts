export type ProductKind = 'unique' | 'collection';

export interface CollectionItem {
  product_id: number;
  quantity: number;
  name: string;
  image: string;
  price: number;
  stock: number;
  category: string;
  inStock: boolean;
}

export interface Collection {
  id: number;
  name: string;
  description: string;
  details: string;
  price: number;
  image: string;
  images: string[];
  category: string;
  /** Big family title, e.g. "Everyday Joy". */
  family?: string;
  /** Number of people the set is made for. */
  serves?: number;
  active: boolean;
  items: CollectionItem[];
  pieces_count: number;
  stock: number;
  inStock: boolean;
}

export interface Product {
  id: number;
  name: string;
  description: string;
  /** Longer product details / specs shown on the product page. */
  details?: string;
  price: number;
  image: string;
  /** Cover + gallery images (cover first). */
  images?: string[];
  category: string;
  /** Pièce seule vs ensemble / collection. */
  kind: ProductKind;
  stock: number;
  inStock: boolean;
  /** Set when this catalog entry is a configurable collection built from pieces. */
  collectionId?: number;
  collectionItems?: CollectionItem[];
  isBundle?: boolean;
}

export interface CartItem {
  /** Unique cart key: `p:<id>` for a piece, `c:<id>` for a collection. */
  key: string;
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
}
