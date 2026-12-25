import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core'; // Added OnDestroy & ChangeDetectorRef
import { HttpClient } from '@angular/common/http'; // Added HttpClient

interface AboutSection {
  title: string;
  subtitle: string;
  imageSrc: string;
  altText: string;
  content: string[];
}

@Component({
  selector: 'app-about',
  templateUrl: './about.component.html',
  styleUrls: ['./about.component.scss']
})
export class AboutComponent implements OnInit, OnDestroy {
  selectedSectionIndex = 0;
  
  // Track generated blob URLs for memory cleanup [cite: 131]
  private activeBlobUrls: string[] = [];

  constructor(
    private http: HttpClient, // Inject HttpClient [cite: 138]
    private ref: ChangeDetectorRef // Inject ChangeDetectorRef [cite: 137]
  ) { }

  ngOnInit() {
    // Convert initial section images to blobs on load [cite: 170-173]
    this.convertSectionsToBlobs();
  }

  ngOnDestroy() {
    // Clean up memory when leaving the page 
    this.activeBlobUrls.forEach(url => URL.revokeObjectURL(url));
  }

  private convertSectionsToBlobs() {
    this.aboutSections.forEach(section => {
      // Avoid re-converting if already a blob [cite: 209]
      if (section.imageSrc && !section.imageSrc.startsWith('blob:')) {
        this.fetchAsBlob(section.imageSrc, (blobUrl) => {
          section.imageSrc = blobUrl;
          this.ref.markForCheck(); // Trigger UI update [cite: 212]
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

  selectSection(index: number): void {
    this.selectedSectionIndex = index;
  }

  handleKeyDown(event: KeyboardEvent, index: number): void {
    let newIndex = index;
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      newIndex = (index + 1) % this.aboutSections.length;
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      newIndex = (index - 1 + this.aboutSections.length) % this.aboutSections.length;
    } else if (event.key === 'Home') {
      newIndex = 0;
    } else if (event.key === 'End') {
      newIndex = this.aboutSections.length - 1;
    } else {
      return;
    }
    event.preventDefault();
    this.selectSection(newIndex);
    setTimeout(() => {
      const element = document.getElementById('tab-' + newIndex);
      element?.focus();
    });
  }

  openContactForm() {
    window.open('https://docs.google.com/forms/d/e/1FAIpQLSfDIEr-Ws4fnNLBAbVxCCe810iNnF-mRw3UJwmutnDA_ccqsA/viewform', '_blank');
  }

  aboutSections: AboutSection[] = [
    {
      title: 'The House of RESON',
      subtitle: 'Where Classical Sophistication Meets Modern Resonance',
      imageSrc: 'assets/image/about/About.png',
      altText: 'The RESON Studio',
      content: [
        'RESON is a premier music curation and production house dedicated to the pure acoustics of the human experience. Born from a profound reverence for classical architecture and orchestral depth, we architect soundscapes that transcend the ordinary.',
        'We operate at the intersection of heritage and innovation, partnering with elite virtuosos, emerging prodigies, and discerning brands to produce audio that doesn\'t just play—it resonates.'
      ]
    },
    {
      title: 'Our Vision',
      subtitle: 'Architecting the Future of Sound',
      imageSrc: 'https://mr3anderson.pro/reson_images/Vision.jpg',
      altText: 'Orchestral Performance',
      content: [
        'At RESON, we believe that music is the ultimate luxury. Our curation process is rigorous, focusing on authenticity, acoustic brilliance, and emotional gravity.',
        'Whether orchestrating a grand symphony or producing an intimate, minimalist composition, our commitment remains unwavering: to elevate the standard of modern audio and provide a platform where world-class talent can forge their legacy.'
      ]
    },
    {
      title: 'Concierge & Inquiries',
      subtitle: 'Connect with the Directors',
      imageSrc: 'https://mr3anderson.pro/reson_images/contact.jpeg',
      altText: 'RESON Contact',
      content: [
        'For exclusive production bookings, artist curation inquiries, and premium support, our directors are at your disposal.',
        'Address: The Grand Plaza, Suite 400, Los Angeles, CA 90071',
        'Direct Line: +1 (323) 609-3294',
        'Press & Media: press@reson-music.ca'
      ]
    }
  ];
}