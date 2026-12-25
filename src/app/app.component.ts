import { Component, OnInit, HostListener } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { AuthService } from './services/auth.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent implements OnInit {
  isProductsPage = false;
  showBackToTop = false;
  isHome = true;
  
  // A11y: Tracking state for keyboard-triggered dropdowns
  activeDropdown: string | null = null;
  private dropdownTimeout: any;

  navItems = [
    { name: 'Home', route: '/', icon: '', exact: true },
    { name: 'About', route: '/about', icon: '', exact: false },
    { name: 'Music', route: '/music', icon: '', exact: false },
    {
      name: 'Store',
      route: '/store',
      icon: '',
      exact: false,
      children: [
        { name: 'Products', route: '/products', exact: false }
      ]
    },
    { name: 'News', route: '/news', icon: '', exact: false },
    { name: 'Cart', route: '/cart', icon: 'shopping_cart', exact: false }
  ];

  constructor(public authService: AuthService, private router: Router) {}

  ngOnInit() {
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe((event: any) => {
      this.isHome = event.url === '/' || event.url === '/home' || event.url === '' || event.url.includes('#home');
      this.isProductsPage = event.url.includes('/products');
    });
  }

  @HostListener('window:scroll', [])
  onWindowScroll() {
    this.showBackToTop = window.scrollY > 300;
  }

  scrollToTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // --- Accessibility Handlers ---

  openDropdown(name: string) {
    // Cancel any pending close timers if user enters a new area
    clearTimeout(this.dropdownTimeout);
    this.activeDropdown = name;
  }

  closeDropdown() {
    this.activeDropdown = null;
  }

  /**
   * Closes with a slight delay. This allows the focus to move from a 
   * parent link to a child link without the menu closing mid-tab.
   */
  closeDropdownDelay() {
    this.dropdownTimeout = setTimeout(() => {
      this.activeDropdown = null;
    }, 150);
  }
}