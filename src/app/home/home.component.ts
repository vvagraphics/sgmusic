import { Component, OnInit, ChangeDetectorRef, OnDestroy } from '@angular/core';
import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { Router, ActivatedRoute } from '@angular/router';
import { HttpClient } from '@angular/common/http'; // 1. Added HttpClient
import { NewsService } from '../news.service';

interface Card {
  dealTitle?: string;
  title: string;
  date?: Date;
  imageSrc: string;
  altText: string;
  description: string;
  destination?: string;
  isLimitedDeal?: boolean;
}

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss'],
  providers: [NewsService]
})
export class HomeComponent implements OnInit, OnDestroy {
  // LIMITED DEAL COUNTDOWN
  countdown: number = 2 * 60 * 1000;
  resetTimer: number = 0;
  timer: any;
  limitedDealIndex = 0;

  news: any[] = [];
  
  // Array to track generated blob URLs for memory cleanup
  private activeBlobUrls: string[] = [];

  constructor(
    private breakpointObserver: BreakpointObserver,
    private router: Router,
    private route: ActivatedRoute,
    private newsService: NewsService,
    private ref: ChangeDetectorRef,
    private http: HttpClient // 2. Injected HttpClient
  ) {}

  ngOnInit() {
    // --- Limited Deal Initialization ---
    const storedEndTime = parseInt(localStorage.getItem('limitedDealEndTime') ?? '0', 10);
    const now = new Date().getTime();

    if (storedEndTime && (now < storedEndTime)) {
      this.countdown = storedEndTime - now;
      this.limitedDealIndex = parseInt(localStorage.getItem('limitedDealIndex') ?? '0', 10);
      this.section2Cards[0].imageSrc = this.limitedDeals[this.limitedDealIndex].imageSrc;
    } else {
      this.limitedDealIndex = 0;
      this.countdown = 2 * 60 * 1000;
      this.storeEndTime();
    }

    // --- News Service ---
    this.newsService.getNews().subscribe((data: any) => {
      if (data && data.response && data.response.results) {
        
        // 1. Assign the news data normally.
        this.news = data.response.results;
        
        // 2. DO NOT run a forEach loop to convert them to blobs here.
        // Let the browser load the standard Guardian image URLs directly.
        
        this.ref.markForCheck(); // Update the UI
      }
    }, (error) => {
      console.error('Error fetching news:', error);
    });
    
    this.section2Cards[0].description = this.formatCountdown(this.countdown);
    this.timer = setInterval(() => {
      this.updateCountdown();
      this.ref.markForCheck();
    }, 1000);

    // 3. Convert all static image sources to Blobs
    this.convertArrayImagesToBlobs(this.section1Cards, 'imageSrc');
    this.convertArrayImagesToBlobs(this.section2Cards, 'imageSrc');
    this.convertArrayImagesToBlobs(this.limitedDeals, 'imageSrc');

    // --- News Service ---
    // --- FIND THIS IN YOUR ngOnInit() ---
this.newsService.getNews().subscribe((data: any) => {
  if (data && data.response && data.response.results) {
    // 1. Assign the results to your array
    this.news = data.response.results;

    /* 2. DELETE OR COMMENT OUT THE LOOP BELOW.
       This loop is what is causing the 10 CORS errors.
       External news images cannot be converted to blobs.
    */
    // this.news.forEach(article => {
    //   if (article.fields && article.fields.thumbnail) {
    //     this.fetchAsBlob(article.fields.thumbnail, (blobUrl) => {
    //       article.fields.thumbnail = blobUrl;
    //       this.ref.markForCheck();
    //     });
    //   }
    // });

    // 3. Just trigger the UI update once the data is loaded
    this.ref.markForCheck();
  }
}, (error) => {
  console.error('Error fetching news:', error);
});
  }

  ngOnDestroy() {
    if (this.timer) {
      clearInterval(this.timer);
    }
    // 5. Memory Cleanup: Revoke all object URLs to prevent memory leaks
    this.activeBlobUrls.forEach(url => URL.revokeObjectURL(url));
  }

  // --- BLOB CONVERSION METHODS ---

  private convertArrayImagesToBlobs(items: any[], propertyName: string) {
    items.forEach(item => {
      if (item[propertyName] && !item[propertyName].startsWith('blob:')) {
        this.fetchAsBlob(item[propertyName], (blobUrl) => {
          item[propertyName] = blobUrl;
          this.ref.markForCheck();
        });
      }
    });
  }

  private fetchAsBlob(url: string, callback: (blobUrl: string) => void) {
    this.http.get(url, { responseType: 'blob' }).subscribe({
      next: (blob) => {
        const objectUrl = URL.createObjectURL(blob);
        this.activeBlobUrls.push(objectUrl);
        callback(objectUrl);
      },
      error: (err) => console.error(`Failed to load blob for: ${url}`, err)
    });
  }

  // --- Routing Methods ---
  navigateTo(destination: string | undefined): void {
    if (destination) {
      this.router.navigate([`/${destination}`]);
    }
  }
  
  navigateToProductCategory(category: string | undefined): void {
    if (category) {
      this.router.navigate(['/products'], { queryParams: { category } });
    }
  }

  navigateToStoreFragment(fragment: string | undefined): void {
    if (fragment) {
      this.router.navigate(['/store'], { fragment: fragment });
    }
  }

  // --- Timer Methods ---
  storeEndTime() {
    const now = new Date().getTime();
    const endTime = now + this.countdown;
    localStorage.setItem('limitedDealEndTime', endTime.toString());
    localStorage.setItem('limitedDealIndex', this.limitedDealIndex.toString());
  }

  updateCountdown() {
    if (this.resetTimer > 0) {
      this.resetTimer -= 1000;
      if (this.resetTimer === 0) {
        this.limitedDealIndex = (this.limitedDealIndex + 1) % this.limitedDeals.length;
        this.section2Cards[0].imageSrc = this.limitedDeals[this.limitedDealIndex].imageSrc;
        
        // Re-run blob conversion for the newly swapped image
        this.fetchAsBlob(this.section2Cards[0].imageSrc, (blobUrl) => {
           this.section2Cards[0].imageSrc = blobUrl;
           this.ref.markForCheck();
        });

        this.countdown = 2 * 60 * 1000;
        this.storeEndTime();
        this.section2Cards[0].description = this.formatCountdown(this.countdown);
      }
      return;
    }

    this.countdown -= 1000;

    if (this.countdown <= 0) {
      this.resetTimer = 1 * 60 * 1000;
      this.section2Cards[0].description = 'Limited deal ended';
    } else if (this.countdown <= 1 * 60 * 1000) {
      this.section2Cards[0].description = `LIMITED DEAL ENDS SOON!! - ${this.formatCountdown(this.countdown)}`;
    } else {
      this.section2Cards[0].description = this.formatCountdown(this.countdown);
    }
  }

  formatCountdown(milliseconds: number): string {
    const minutes = Math.floor(milliseconds / (60 * 1000));
    const seconds = Math.floor((milliseconds % (60 * 1000)) / 1000);
    return `TIME LEFT ${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}s`;
  }

  // --- Card Data ---
  section1Cards: Card[] = [
    { title: 'About', destination: 'about', imageSrc: 'https://mr3anderson.pro/reson_images/about.jpg', altText: 'About Image', description: 'Learn more about SGENTMUSIC LLC' },
    { title: 'Music', destination: 'music', imageSrc: 'https://mr3anderson.pro/reson_images/music.jpg', altText: 'Music Image', description: 'Discover new music and upcoming artists.' },
    { title: 'Store', destination: 'store', imageSrc: 'https://mr3anderson.pro/reson_images/store.jpg', altText: 'Store Image', description: 'Merchandise, Promote and Subscriptions.' },
    { title: 'News', destination: 'news', imageSrc: 'https://mr3anderson.pro/reson_images/news.jpg', altText: 'News Image', description: 'Stay up to date with the latest news.' }
  ];

  section2Cards: Card[] = [
    { dealTitle: `Limited Deals!!`, title: 'Concert Tickets', destination: 'products', imageSrc: 'https://mr3anderson.pro/reson_images/limited_items.jpg', altText: 'Concert Tickets', description: 'Get your concert tickets, while supples last', isLimitedDeal: true },
    { dealTitle: `Trending`, title: 'Podcasts', destination: 'podcast', imageSrc: 'https://mr3anderson.pro/reson_images/blog_and_podcast.jpg', altText: 'Trending', description: `Listen to our trending short and informative podcasts`, isLimitedDeal: false },
    { dealTitle: `Upcomming Artists`, title: 'Upcomming Artists', destination: 'artist', imageSrc: 'https://mr3anderson.pro/reson_images/1.jpg', altText: 'Upcomming Artists', description: 'Check out artists on the rise, support your favorite', isLimitedDeal: false }
  ];

  limitedDeals = [
    { imageSrc: `https://mr3anderson.pro/reson_images/limited_items.jpg` },
    { imageSrc: 'https://mr3anderson.pro/reson_images/limited_items2.jpg' },
    { imageSrc: 'https://mr3anderson.pro/reson_images/limited_items.jpg' },
    { imageSrc: 'https://mr3anderson.pro/reson_images/limited_items2.jpg' },
    { imageSrc: 'https://mr3anderson.pro/reson_images/limited_items.jpg' }
  ];
}