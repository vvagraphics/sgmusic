import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environments/environment';

export interface ResonEvent {
  id: string;
  title: string;
  image: string;
  localDate: string;
  localTime: string;
  venueName: string;
  cityState: string;
  genre: string;
  subGenre: string;
  ticketLink: string;
  priceRange: string;
  status: string;
}

@Component({
  selector: 'app-music-event-concert-promotion',
  templateUrl: './music-event-concert-promotion.component.html',
  styleUrls: ['./music-event-concert-promotion.component.scss']
})
export class MusicEventConcertPromotionComponent implements OnInit {
  userLocation: string = '';
  isSearching: boolean = false;
  hasSearched: boolean = false;
  events: ResonEvent[] = [];
  filteredEvents: ResonEvent[] = [];

  private ticketmasterApiKey = environment.YOUR_TICKETMASTER_DEV_KEY; 

  constructor(private http: HttpClient) { }

  ngOnInit(): void { }

  /**
   * CLEAN INPUT (Real-time)
   * This runs as the user types to instantly strip numbers,
   * but it DOES NOT call the API.
   */
  onInputChange(event: Event): void {
    const element = event.target as HTMLInputElement;
    // Strip numbers
    const cleanValue = element.value.replace(/\d/g, '');
    // Update the input value and the local variable
    element.value = cleanValue;
    this.userLocation = cleanValue;
  }

  /**
   * TRIGGER SEARCH (On Enter)
   * This is only called when the user presses 'Enter' in the input box.
   */
  onLocationSearch(): void {
    const query = this.userLocation.trim();

    if (query.length >= 3) {
      this.isSearching = true;
      this.hasSearched = true;
      this.fetchFromTicketmaster({ city: query });
    }
  }

  /**
   * DEVICE GEOLOCATION
   */
  async detectLocation(): Promise<void> {
    if (!navigator.geolocation) {
      alert("Acoustic tracking not supported.");
      return;
    }

    this.isSearching = true;
    this.hasSearched = true;
    this.userLocation = 'Calibrating local acoustics...';

    try {
      const position = await this.getCurrentPosition();
      const lat = position.coords.latitude;
      const lng = position.coords.longitude;

      this.userLocation = `Coordinates: ${lat.toFixed(2)}, ${lng.toFixed(2)}`;
      this.fetchFromTicketmaster({ latlong: `${lat},${lng}` });

    } catch (error: any) {
      this.isSearching = false;
      this.userLocation = '';
      alert("Calibration failed. Please enter your city manually.");
    }
  }

  private getCurrentPosition(): Promise<GeolocationPosition> {
    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0
      });
    });
  }

  applyClientFilter(event: Event): void {
    const term = (event.target as HTMLInputElement).value.toLowerCase();
    this.filteredEvents = !term ? [...this.events] : 
      this.events.filter(e => e.title.toLowerCase().includes(term) || e.venueName.toLowerCase().includes(term));
  }

  fetchFromTicketmaster(params: {city?: string, latlong?: string}): void {
    let url = `https://app.ticketmaster.com/discovery/v2/events.json?apikey=${this.ticketmasterApiKey}&classificationName=music&sort=date,asc&size=24`;
    
    if (params.latlong) {
      url += `&latlong=${params.latlong}&radius=50&unit=miles`;
    } else if (params.city) {
      url += `&city=${params.city}`;
    }

    this.http.get<any>(url).subscribe({
      next: (data) => {
        if (data._embedded && data._embedded.events) {
          this.events = data._embedded.events.map((tmEvent: any) => {
            let priceText = 'Prices Vary';
            if (tmEvent.priceRanges?.[0]) {
              const min = tmEvent.priceRanges[0].min;
              const max = tmEvent.priceRanges[0].max;
              priceText = min === max ? `$${min}` : `$${min} - $${max}`;
            }

            const bestImage = tmEvent.images.find((img: any) => img.ratio === '16_9') || tmEvent.images[0];

            return {
              id: tmEvent.id,
              title: tmEvent.name,
              image: bestImage?.url || 'assets/image/events/placeholder.png',
              localDate: tmEvent.dates?.start?.localDate || 'TBA',
              localTime: tmEvent.dates?.start?.localTime ? this.formatTime(tmEvent.dates.start.localTime) : 'Time TBA',
              venueName: tmEvent._embedded?.venues?.[0]?.name || 'Venue TBA',
              cityState: `${tmEvent._embedded?.venues?.[0]?.city?.name}, ${tmEvent._embedded?.venues?.[0]?.state?.stateCode || ''}`,
              genre: tmEvent.classifications?.[0]?.genre?.name || 'Live Music',
              subGenre: tmEvent.classifications?.[0]?.subGenre?.name || '',
              ticketLink: tmEvent.url,
              priceRange: priceText,
              status: tmEvent.dates?.status?.code === 'onsale' ? 'Available' : 'Waitlist'
            };
          });
          this.filteredEvents = [...this.events];
        } else {
          this.events = [];
          this.filteredEvents = [];
        }
        this.isSearching = false;
      },
      error: (err) => {
        console.error('Ticketmaster API Error', err);
        this.isSearching = false;
      }
    });
  }

  private formatTime(time: string): string {
    if (!time) return '';
    let [hours, minutes] = time.split(':');
    let h = parseInt(hours, 10);
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${h}:${minutes} ${ampm}`;
  }
}