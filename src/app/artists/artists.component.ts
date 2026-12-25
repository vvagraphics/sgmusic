import { Component, OnInit } from '@angular/core';

export interface SocialLinks {
  instagram?: string;
  tiktok?: string;
  youtube?: string;
  website?: string;
}

export interface Artist {
  id: string;
  name: string;
  style: string;
  status: 'Upcoming' | 'Reson Legacy';
  background: string;
  latestRelease: string;
  image: string;
  socials?: SocialLinks;
}

@Component({
  selector: 'app-artists',
  templateUrl: './artists.component.html',
  styleUrls: ['./artists.component.scss'] // Updated to SCSS
})
export class ArtistsComponent implements OnInit {
  // Master list of artists (Placeholder for future database)
  artists: Artist[] = [
    {
      id: 'artist-1',
      name: 'Aurelia Vance',
      style: 'Symphonic Pop',
      status: 'Reson Legacy',
      background: 'A virtuoso vocalist blending modern pop structures with classical string arrangements. Originally from Los Angeles.',
      latestRelease: '/latest-release/aurelia',
      image: 'https://mr3anderson.pro/reson_images/1.png',
      socials: { instagram: '#', youtube: '#' }
    },
    {
      id: 'artist-2',
      name: 'Julian Thorne',
      style: 'Orchestral Hip Hop',
      status: 'Upcoming',
      background: 'Redefining rhythm with cinematic percussion and sharp, poetic lyricism born in New York City.',
      latestRelease: '/latest-release/julian',
      image: 'https://mr3anderson.pro/reson_images/2.png',
      socials: { tiktok: '#', website: '#' }
    },
    {
      id: 'artist-3',
      name: 'The Midnight Quartet',
      style: 'Acoustic Rock',
      status: 'Reson Legacy',
      background: 'London-based ensemble known for stripping grand rock anthems down to their raw, acoustic foundations.',
      latestRelease: '/latest-release/midnight',
      image: 'https://mr3anderson.pro/reson_images/3.png',
      socials: { instagram: '#', website: '#' }
    },
    {
      id: 'artist-4',
      name: 'Elias Vance',
      style: 'Avant-Garde Jazz',
      status: 'Upcoming',
      background: 'A New Orleans native pushing the boundaries of brass and improvisation in the modern era.',
      latestRelease: '/latest-release/elias',
      image: 'https://mr3anderson.pro/reson_images/4.jpg',
      socials: { youtube: '#' }
    },
    {
      id: 'artist-5',
      name: 'Kaelen',
      style: 'Electronic Cinematic',
      status: 'Upcoming',
      background: 'Berlin-based composer creating vast, atmospheric soundscapes using analog synthesizers.',
      latestRelease: '/latest-release/kaelen',
      image: 'https://mr3anderson.pro/reson_images/44.jpg',
      socials: { instagram: '#', tiktok: '#' }
    },
    {
      id: 'artist-6',
      name: 'Silas & Maeve',
      style: 'Folk / Country',
      status: 'Reson Legacy',
      background: 'A Nashville duo relying on unparalleled vocal harmony and resonant acoustic instrumentation.',
      latestRelease: '/latest-release/silas',
      image: 'https://mr3anderson.pro/reson_images/55.jpg',
      socials: { website: '#' }
    }
  ];

  filteredArtists: Artist[] = [];
  genres: string[] = [];
  
  // Filter States
  searchTerm: string = '';
  selectedGenre: string = 'All Compositions';

  constructor() { }

  ngOnInit(): void {
    this.filteredArtists = [...this.artists];
    // Dynamically extract unique genres for the dropdown
    this.genres = Array.from(new Set(this.artists.map(a => a.style))).sort();
  }

  onSearch(event: Event): void {
    this.searchTerm = (event.target as HTMLInputElement).value.toLowerCase();
    this.applyFilters();
  }

  onGenreChange(event: Event): void {
    this.selectedGenre = (event.target as HTMLSelectElement).value;
    this.applyFilters();
  }

  applyFilters(): void {
    this.filteredArtists = this.artists.filter(artist => {
      const matchesSearch = artist.name.toLowerCase().includes(this.searchTerm) || 
                            artist.background.toLowerCase().includes(this.searchTerm);
      const matchesGenre = this.selectedGenre === 'All Compositions' || artist.style === this.selectedGenre;
      
      return matchesSearch && matchesGenre;
    });
  }

  viewArtistDetails(artistId: string): void {
    // Placeholder for future database routing
    // Example: this.router.navigate(['/repertoire', artistId]);
    console.log(`Navigating to grand profile for: ${artistId}`);
  }
  activeSpotlightArtist: Artist | null = null;

  setSpotlight(artist: Artist | null): void {
    this.activeSpotlightArtist = artist;
  }
}
