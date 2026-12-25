import { Component, OnInit, OnDestroy } from '@angular/core';
import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http'; 
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';

export interface Card {
  title: string;
  date?: Date;
  imageSrc: string;
  safeImageSrc?: SafeUrl;
  description: string;
  showMore?: boolean;
  category?: string;
  destination?: string;
}

export interface CarouselItem {
  tag: string;
  title: string;
  subtitle: string;
  actionText: string;
  imageSrc: string;
  safeImageSrc?: SafeUrl;
  destination: string;
}

@Component({
  selector: 'app-store',
  templateUrl: './store.component.html',
  styleUrls: ['./store.component.scss']
})
export class StoreComponent implements OnInit, OnDestroy {
  menuOpen = false;
  title = 'RESON';
  isXsScreen: boolean = false;
  isSmScreen: boolean = false;
  isMdScreen: boolean = false;
  isDesktopScreen: boolean = false;
  descriptionLength: number = 100;

  // Carousel State
  currentSlide = 0;
  private autoPlayInterval: any;
  private blobUrls: string[] = [];

  carouselItems: CarouselItem[] = [
    {
      tag: 'Limited Drop',
      title: 'Midnight Echo Vinyl',
      subtitle: 'Exclusive 180g pressing. Only 500 copies worldwide.',
      actionText: 'Shop Now',
      imageSrc: 'https://mr3anderson.pro/reson_images/limited_items.jpg', 
      destination: '/products?category=limited'
    },
    {
      tag: 'Featured Artist',
      title: 'Rising Stars',
      subtitle: 'Discover the next big sound in the independent scene.',
      actionText: 'Meet the Artists',
      imageSrc: 'https://mr3anderson.pro/reson_images/up-and-coming_artists2.jpg', 
      destination: '/artist'
    },
    {
      tag: 'New Episode',
      title: 'The RESON Podcast',
      subtitle: 'Deep dives, industry secrets, and exclusive interviews.',
      actionText: 'Listen Now',
      imageSrc: 'https://mr3anderson.pro/reson_images/blog_and_podcast.jpg', 
      destination: '/podcast'
    }
  ];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private breakpointObserver: BreakpointObserver,
    private http: HttpClient, 
    private sanitizer: DomSanitizer
  ) {}

  ngOnInit() {
    this.startCarousel();

    [...this.carouselItems, ...this.section1Cards, ...this.section2Cards].forEach(item => {
      this.convertToBlob(item);
    });

    this.route.fragment.subscribe((fragment: string | null) => {
      if (fragment) {
        setTimeout(() => {
          const element = document.getElementById(fragment);
          if (element) {
            element.scrollIntoView({ behavior: 'smooth' });
          }
        }, 0);
      }
    });

    this.breakpointObserver.observe([
      Breakpoints.XSmall,
      Breakpoints.Small,
      Breakpoints.Medium,
      Breakpoints.Large,
      Breakpoints.XLarge
    ]).subscribe(result => {
      this.isXsScreen = result.breakpoints[Breakpoints.XSmall];
      this.isSmScreen = result.breakpoints[Breakpoints.Small];
      this.isMdScreen = result.breakpoints[Breakpoints.Medium];
      this.isDesktopScreen = result.breakpoints[Breakpoints.Large] || result.breakpoints[Breakpoints.XLarge];
    });

    if (this.isXsScreen) {
      this.descriptionLength = 300;
    } else if (this.isSmScreen) {
      this.descriptionLength = 410;
    } else if (this.isMdScreen) {
      this.descriptionLength = 510;
    } else {
      this.descriptionLength = 790;
    }
  }

  private convertToBlob(item: any) {
    this.http.get(item.imageSrc, { responseType: 'blob' }).subscribe({
      next: (blob) => {
        const objectUrl = URL.createObjectURL(blob);
        this.blobUrls.push(objectUrl);
        // Security: Tell Angular this blob URL is safe to display in an <img> tag
        item.safeImageSrc = this.sanitizer.bypassSecurityTrustUrl(objectUrl);
      },
      error: (err) => console.error('Could not hide image link:', err)
    });
  }

  ngOnDestroy() {
    this.stopCarousel();
    this.blobUrls.forEach(url => URL.revokeObjectURL(url));
  }

  // --- Carousel Logic ---
  startCarousel() {
    this.autoPlayInterval = setInterval(() => {
      this.nextSlide();
    }, 6000); 
  }

  stopCarousel() {
    if (this.autoPlayInterval) {
      clearInterval(this.autoPlayInterval);
    }
  }

  nextSlide() {
    this.currentSlide = (this.currentSlide + 1) % this.carouselItems.length;
  }

  setSlide(index: number) {
    this.currentSlide = index;
    this.stopCarousel();
    this.startCarousel(); 
  }
// --- Swipe Logic Variables ---
  startX = 0;
  endX = 0;
  isDragging = false;

  // --- Touch Events (Mobile) ---
  onTouchStart(event: TouchEvent) {
    this.startX = event.changedTouches[0].screenX;
  }

  onTouchEnd(event: TouchEvent) {
    this.endX = event.changedTouches[0].screenX;
    this.handleSwipe();
  }

  // --- Mouse Events (Desktop) ---
  onMouseDown(event: MouseEvent) {
    this.isDragging = true;
    this.startX = event.clientX;
  }

  onMouseUp(event: MouseEvent) {
    if (!this.isDragging) return; // Prevent triggering if they weren't dragging
    this.isDragging = false;
    this.endX = event.clientX;
    this.handleSwipe();
  }

  onMouseLeave(event: MouseEvent) {
    // If they drag their mouse outside the carousel area, count it as a swipe
    if (this.isDragging) {
      this.isDragging = false;
      this.endX = event.clientX;
      this.handleSwipe();
    }
  }

  // --- Unified Swipe Calculator ---
  handleSwipe() {
    const swipeThreshold = 50; // Minimum distance (in pixels) to be considered a swipe

    if (this.endX < this.startX - swipeThreshold) {
      // Swiped Left -> Go to Next Slide
      this.nextSlide();
      this.resetCarouselTimer();
    } else if (this.endX > this.startX + swipeThreshold) {
      // Swiped Right -> Go to Previous Slide
      this.prevSlide();
      this.resetCarouselTimer();
    }
  }

  // --- Helper to restart timer on manual interaction ---
  resetCarouselTimer() {
    this.stopCarousel(); // Assuming you have a method that clears the interval
    this.startCarousel(); // Assuming you have a method that starts the interval
  }

  prevSlide() {
    this.currentSlide = (this.currentSlide - 1 + this.carouselItems.length) % this.carouselItems.length;
  }
  // --- Bento Grid Sizing Helper ---
  getBentoClass(index: number): string {
    if (index === 0) return 'bento-large'; 
    if (index === 1 || index === 2) return 'bento-small'; 
    return 'bento-wide'; 
  }

  // --- Navigation Logic ---
  toggleMenu() {
    this.menuOpen = !this.menuOpen;
  }

  navigateTo(destination: string | undefined): void {
    if (destination) {
      this.router.navigateByUrl(destination); 
    }
  }

  navigateToProductCategory(category: string | undefined): void {
    if (category) {
      this.router.navigate(['/products'], { queryParams: { category } });
    }
  }

  getImageName(imageSrc: string): string {
    const fileName = imageSrc.split('/').pop();
    return (fileName?.split('.')[0] || '').toUpperCase();
  }

  // --- Content ---
  section1Cards: Card[] = [
    {
      title: 'Limited Items',
      imageSrc: 'https://mr3anderson.pro/reson_images/limited_items.jpg',
      description: `Exclusive drops and time-sensitive offers. Secure these rare items before they vanish from the vault.`,
      category: 'limited',
    },
    {
      title: 'Merchandise',
      imageSrc: 'https://mr3anderson.pro/reson_images/merchandise2.jpg',
      description: 'Represent your sound. Shop official tour apparel, posters, and premium music-themed decor for your space.',
      category: 'merch',
    },
    {
      title: 'Instruments and Equipment',
      imageSrc: 'https://mr3anderson.pro/reson_images/instruments_and_equipment.jpg',
      description: 'Elevate your performance. Explore our curated selection of professional-grade guitars, drum kits, and DJ gear.',
      category: 'instruments',
    },
    {
      title: 'Books and Tutorials',
      imageSrc: 'https://mr3anderson.pro/reson_images/books_and_tutorials.jpg',
      description: 'Master your craft. Deep dive into music theory, composition guides, and instrument tutorials by industry veterans.',
      category: 'lessons',
    },
  ];

  section2Cards: Card[] = [
    {
      title: 'Up-and-coming Artists',
      destination: '/artist',
      imageSrc: 'https://mr3anderson.pro/reson_images/3.jpg',
      description: 'Discover the next big thing. Explore exclusive merch and stories from independent artists making waves in the industry.',
      category: 'lessons',
    },
    {
      title: 'The RESON Podcast', 
      destination: '/podcast',
      imageSrc: 'https://mr3anderson.pro/reson_images/blog_and_podcast.jpg',
      description: 'Deep dives and raw conversations. Tune in for album breakdowns, concert reviews, and exclusive artist interviews.',
      category: 'lessons',
    },
    {
      title: 'Event Concert Tickets',
      destination: '/music-events',
      imageSrc: 'https://mr3anderson.pro/reson_images/event_concert_tickets.jpg',
      description: `Feel the energy live. Get exclusive access to lineup announcements, tour schedules, and VIP ticket packages.`,
      category: 'lessons',
    },
    {
      title: 'Promote Your Lessons',
      destination: '/dashboard/store-manager',
      imageSrc: 'https://mr3anderson.pro/reson_images/promote_your_lessons.jpg',
      description: `Share your expertise. Connect with eager students and grow your teaching studio through our global platform.`,
      category: 'lessons',
    },
    {
      title: 'Promote Your Products',
      destination: '/promote',
      imageSrc: 'https://mr3anderson.pro/reson_images/promote_your_products.jpg',
      description: 'Turn fans into collectors. Showcase your albums, unique merchandise, and physical art to a dedicated audience. COMING SOON!',
      category: 'lessons',
    },
    {
      title: 'Other',
      destination: '/music',
      imageSrc: 'https://mr3anderson.pro/reson_images/55.jpg',
      description: 'Expand your horizons. Join our community forums, explore music history, and network with fellow creators. COMING SOON!',
      category: 'lessons',
    },
  ];
}

  // section3Cards: Card[] = [
  //   {
  //     title: 'Loot Boxes',
  //     date: new Date('2023-01-01'),
  //     imageSrc: 'assets/image/store/Loot Boxes.png',
  //     description: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Ut aliquet, est sodales fringilla pretium, purus sem faucibus mauris, ut interdum erat dolor ac diam. Fusce eu lectus felis. Curabitur blandit, sapien sit amet gravida mattis, orci nisi gravida mi, et consequat velit magna sed enim. In hac habitasse platea dictumst. Ut eget mattis felis. Vestibulum ac faucibus nisi. In nec dictum urna.',
  //     category: 'lessons',
  //     showMore: false,
  //   },
  //   {
  //     title: 'Music Magazine',
  //     date: new Date('2023-01-02'),
  //     imageSrc: 'assets/image/store/Music Magazine.png',
  //     description: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Ut aliquet, est sodales fringilla pretium, purus sem faucibus mauris, ut interdum erat dolor ac diam. Fusce eu lectus felis. Curabitur blandit, sapien sit amet gravida mattis, orci nisi gravida mi, et consequat velit magna sed enim. In hac habitasse platea dictumst. Ut eget mattis felis. Vestibulum ac faucibus nisi. In nec dictum urna.',
  //     category: 'lessons',
  //     showMore: false,
  //   },
  //   {
  //     title: 'Music Lesson',
  //     date: new Date('2023-01-03'),
  //     imageSrc: 'assets/image/store/Music Lesson.png',
  //     description: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Ut aliquet, est sodales fringilla pretium, purus sem faucibus mauris, ut interdum erat dolor ac diam. Fusce eu lectus felis. Curabitur blandit, sapien sit amet gravida mattis, orci nisi gravida mi, et consequat velit magna sed enim. In hac habitasse platea dictumst. Ut eget mattis felis. Vestibulum ac faucibus nisi. In nec dictum urna.',
  //     category: 'lessons',
  //     showMore: false,
  //   },
  //   {
  //     title: 'Music Event Subscriber Savings',
  //     date: new Date('2023-02-01'),
  //     imageSrc: 'assets/image/store/Music Event Subscriber Savings.png',
  //     description: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Ut aliquet, est sodales fringilla pretium, purus sem faucibus mauris, ut interdum erat dolor ac diam. Fusce eu lectus felis. Curabitur blandit, sapien sit amet gravida mattis, orci nisi gravida mi, et consequat velit magna sed enim. In hac habitasse platea dictumst. Ut eget mattis felis. Vestibulum ac faucibus nisi. In nec dictum urna.',
  //     category: 'lessons',
  //     showMore: false,
  //   },
  // ];
