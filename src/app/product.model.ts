export interface Product {
  id: string;          // Changed from number to string for Firestore
  name: string;
  description: string; // Added
  price: number;
  category: string;    // Added
  imageUrl: string;
  stock: number;       // Added
  audioUrl?: string;   // Added as optional for your music files
}