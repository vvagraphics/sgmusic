import { Component, OnInit } from '@angular/core';
import { CartService } from '../cart/cart.service';
import { Product } from './product.model';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, Router } from '@angular/router';
import { AngularFirestore } from '@angular/fire/compat/firestore';

@Component({
  selector: 'app-product',
  templateUrl: './product.component.html',
  styleUrls: ['./product.component.scss']
})
export class ProductComponent implements OnInit {
  categories = [
    { title: 'Instruments', id: 'instruments' },
    { title: 'Equipment', id: 'equipment' },
    { title: 'Merchandise', id: 'merch' },
    { title: 'Lessons', id: 'lessons' },
    { title: 'Concerts', id: 'concerts' },
    { title: 'Digital Music', id: 'digital' }
  ];

  products: Product[] = [];
  filteredProducts: Product[] = [];
  isLoading = true;
  isDragging = false;
  startX = 0;
  scrollLeft = 0;
  
  // Filtering States
  searchQuery = '';
  activeCategory = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private cartService: CartService,
    private snackBar: MatSnackBar,
    private afs: AngularFirestore
  ) {}

  ngOnInit(): void {
    this.fetchProducts();
  }

  fetchProducts(): void {
    this.afs.collection<Product>('products').valueChanges({ idField: 'id' }).subscribe(
      (data) => {
        this.products = data;
        this.isLoading = false;
        
        // Initial filter from URL params
        this.route.queryParams.subscribe(params => {
          this.activeCategory = params['category'] || '';
          this.searchQuery = params['search'] || '';
          this.applyFilters();
        });
      },
      (error) => {
        console.error("Firestore Error:", error);
        this.isLoading = false;
      }
    );
  }

  applyFilters() {
    this.filteredProducts = this.products.filter(p => {
      const matchesCategory = !this.activeCategory || p.category === this.activeCategory;
      const matchesSearch = !this.searchQuery ||
        p.name.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        p.description.toLowerCase().includes(this.searchQuery.toLowerCase());

      return matchesCategory && matchesSearch;
    });

    // Update URL without reloading to keep search state shareable
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        category: this.activeCategory || null,
        search: this.searchQuery || null
      },
      queryParamsHandling: 'merge'
    });
  }

  hasItemsInCategory(categoryId: string): boolean {
    return this.filteredProducts.some(p => p.category === categoryId);
  }

  addToCart(product: Product) {
    this.cartService.addToCart(product);
    const ref = this.snackBar.open(`${product.name} added!`, 'Go to Cart', { duration: 5000 });
    ref.onAction().subscribe(() => this.router.navigate(['/cart']));
  }

  scrollSection(sectionId: string, direction: 'left' | 'right') {
    const el = document.getElementById(sectionId);
    if (el) {
      const amt = direction === 'left' ? -400 : 400;
      el.scrollBy({ left: amt, behavior: 'smooth' });
    }
  }

  updateUrl(event: Event) {
    const element = event.target as HTMLImageElement;
    element.src = 'https://mr3anderson.pro/images/no-image.jpg';
  }

  startDragging(e: MouseEvent, sectionId: string) {
    const el = document.getElementById(sectionId);
    if (!el) return;

    this.isDragging = true;
    el.classList.add('is-dragging'); // Removes smooth scroll delay

    this.startX = e.pageX - el.offsetLeft;
    this.scrollLeft = el.scrollLeft;
  }

  stopDragging(sectionId: string) {
    this.isDragging = false;
    const el = document.getElementById(sectionId);
    if (el) {
      el.classList.remove('is-dragging'); // Re-enables smooth scroll for buttons
    }
  }

  moveEvent(e: MouseEvent, sectionId: string) {
    if (!this.isDragging) return;

    // Prevent text selection while moving
    e.preventDefault();

    const el = document.getElementById(sectionId);
    if (!el) return;

    const x = e.pageX - el.offsetLeft;
    // The multiplier (3) controls sensitivity; 1 is exactly 1:1 with mouse
    const walk = (x - this.startX) * 2;
    el.scrollLeft = this.scrollLeft - walk;
  }

  selectedProduct: Product | null = null; // Track the open product

  openQuickView(product: Product) {
    this.selectedProduct = product;
  }

  closeQuickView() {
    this.selectedProduct = null;
  }
}