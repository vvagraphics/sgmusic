import { Pipe, PipeTransform, OnDestroy } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';
import { Observable, of } from 'rxjs';
import { map, catchError, shareReplay } from 'rxjs/operators';

@Pipe({
  name: 'secureBlob'
})
export class SecureBlobPipe implements PipeTransform, OnDestroy {
  private cache = new Map<string, Observable<SafeUrl | string>>();
  private createdUrls = new Set<string>(); // Keep track of generated URLs
  private fallbackImage = 'https://mr3anderson.pro/images/no-image.jpg';

  constructor(private http: HttpClient, private sanitizer: DomSanitizer) {}

  transform(url: string | undefined | null): Observable<SafeUrl | string> {
    if (!url || url === '' || url.includes('undefined')) {
      return of(this.fallbackImage);
    }
    if (url.startsWith('blob:')) {
      return of(url);
    }

    if (!this.cache.has(url)) {
      const request = this.http.get(url, { responseType: 'blob' }).pipe(
        map(blob => {
          const objectUrl = URL.createObjectURL(blob);
          this.createdUrls.add(objectUrl); // Track for manual cleanup
          return this.sanitizer.bypassSecurityTrustUrl(objectUrl);
        }),
        catchError(() => of(this.fallbackImage)),
        shareReplay(1) // CRITICAL: Ensures all subscribers share one network result
      );
      this.cache.set(url, request);
    }
    return this.cache.get(url)!;
  }

  ngOnDestroy() {
    // Release all blobs from browser RAM when component changes or pipe destroys
    this.createdUrls.forEach(url => URL.revokeObjectURL(url));
    this.createdUrls.clear();
    this.cache.clear();
  }
}