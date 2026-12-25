export interface Product {
  id: string; // Change this from number to string
  name: string;
  description: string;
  price: number;
  category: string;
  imageUrl: string;
  stock: number;
  audioUrl?: string;
  // specs?: string[];
}
