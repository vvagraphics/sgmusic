import { Component, OnInit } from '@angular/core';
import { CartService, CartItem } from './cart.service';
import { Product } from '../../components/product/product.model';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service'; // Injected AuthService

@Component({
  selector: 'app-cart',
  templateUrl: './cart.component.html',
  styleUrls: ['./cart.component.scss'] // Updated to SCSS
})
export class CartComponent implements OnInit {
  cartItems: CartItem[] = [];
  
  // Placeholder array for cross-sells
  recommendedProducts: Product[] = [
    { id: 'rec1', name: 'Digital Concert Program', description: 'Exclusive behind-the-scenes booklet.', price: 5.00, category: 'digital', imageUrl: '', stock: 999 },
    { id: 'rec2', name: 'Premium Instrument Polish', description: 'Keep your instrument shining.', price: 15.00, category: 'merch', imageUrl: '', stock: 50 },
    { id: 'rec3', name: 'Virtual Masterclass Ticket', description: 'Join an upcoming online session.', price: 45.00, category: 'lessons', imageUrl: '', stock: 100 }
  ];

  constructor(
    private cartService: CartService, 
    public router: Router,
    public authService: AuthService 
  ) {}

  ngOnInit(): void {
    this.cartService.items$.subscribe(items => {
      this.cartItems = items;
    });
  }

  getTotalPrice(): number {
    return this.cartService.getTotalPrice();
  }

  clearCart() {
    this.cartService.clearCart();
  }

  goToCheckout(): void {
    this.router.navigate(['/checkout']);
  }

  async continueAsGuest(): Promise<void> {
    try {
      await this.authService.signInAnonymously();
      this.goToCheckout();
    } catch (error) {
      console.error('Guest checkout failed', error);
    }
  }

  updateItemQuantity(product: Product, newQuantity: number) {
    if (newQuantity > 0) {
      this.cartService.updateItemQuantity(product, newQuantity);
    } else {
      this.cartService.removeItem(product);
    }
  }

  removeItem(product: Product) {
    this.cartService.removeItem(product);
  }

  addToCart(product: Product) {
    this.cartService.addToCart(product);
  }
}