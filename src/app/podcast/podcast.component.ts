import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged, takeUntil } from 'rxjs/operators';

interface TranscriptWord { 
  text: string; 
  start: number; 
  duration: number; 
  type?: string; 
  tags?: string[]; 
}

interface TranscriptSegment { 
  words: TranscriptWord[]; 
  speaker: string; 
  start: number; 
  duration: number; 
}

interface TranscriptData { 
  segments: TranscriptSegment[]; 
}

interface PodcastEpisode {
  id: string;
  title: string;
  description: string;
  date: Date;
  status: 'published' | 'upcoming';
  audioSrc?: string;
  transcriptPath?: string;
}

interface PodcastShow {
  id: string;
  showTitle: string;
  showDescription: string;
  theme: string;
  expectedEpisodes: number;
  coverImage: string;
  altText: string;
  episodes: PodcastEpisode[];
}

@Component({
  selector: 'app-podcast',
  templateUrl: './podcast.component.html',
  styleUrls: ['./podcast.component.scss']
})
export class PodcastComponent implements OnInit, OnDestroy {

  activeWords: TranscriptWord[] = [];
  activeIndex: number = -1;
  currentPodcast: PodcastEpisode | null = null;
  currentAudioElement: HTMLAudioElement | null = null;
  private animationFrameId: number | null = null;

  expandedShowId: string | null = null;
  activeShowId: string | null = null; 

  searchQuery: string = '';
  selectedTheme: string = 'All Categories';
  availableThemes: string[] = ['All Categories', 'Web3 & Tech', 'Orchestral Analysis', 'Industry News'];

  filteredShows: PodcastShow[] = [];
  isFullscreenTranscript: boolean = false;

  isUserScrolling: boolean = false;
  private scrollTimeoutId: any = null;
  private lastAutoScrollIndex: number = -1;

  private searchSubject = new Subject<string>();
  private destroy$ = new Subject<void>();

  podcastShows: PodcastShow[] = [
    {
      id: 'show-1',
      showTitle: 'The Maestro Ecosystem',
      showDescription: 'Exploring the intersections of classical heritage and modern distribution. A deep dive into the business of modern orchestras and web3 monetization.',
      theme: 'Web3 & Tech',
      expectedEpisodes: 10,
      coverImage: 'http://mr3anderson.pro/reson_images/the_maestro_ecosystem.png',
      altText: 'Cover art for The Maestro Ecosystem',
      episodes: [
        {
          id: 'ep-101',
          title: 'Episode 1: The Future of Audio Distribution',
          description: 'An AI-generated discussion exploring technology, music production, and distribution in 2026.',
          date: new Date('2026-05-01'),
          status: 'published',
          audioSrc: 'https://mr3anderson.pro/podcast/Future_Audio_Distribution.mp3',
          transcriptPath: 'https://mr3anderson.pro/podcast/Future_Audio_Distribution.json'
        },
        {
          id: 'ep-102',
          title: 'Episode 2: Decentralized Repertoires',
          description: 'How smart contracts and blockchain are protecting the legacy of classical composers.',
          date: new Date('2026-05-08'),
          status: 'upcoming',
          audioSrc: 'https://mr3anderson.pro/podcast/Future_Audio_Distribution2.mp3',
          transcriptPath: 'assets/audio/Future_Audio_Distribution2.json'
        },
        {
          id: 'ep-103',
          title: 'Episode 3: The Tokenized Symphony',
          description: 'A look into fractional ownership of orchestral recordings.',
          date: new Date('2026-05-15'),
          status: 'upcoming'
        }
      ]
    },
    {
      id: 'show-2',
      showTitle: 'Symphonic Insights',
      showDescription: 'Intimate interviews and structural breakdowns of the world\'s most complex orchestral arrangements.',
      theme: 'Orchestral Analysis',
      expectedEpisodes: 9,
      coverImage: 'http://mr3anderson.pro/reson_images/symphonic_insights.png',
      altText: 'Cover art for Symphonic Insights',
      episodes: [
        {
          id: 'ep-201',
          title: 'Episode 1: Deconstructing Mahler',
          description: 'A mathematical and emotional breakdown of Mahler\'s 5th Symphony.',
          date: new Date('2026-04-15'),
          status: 'published',
          audioSrc: 'https://mr3anderson.pro/podcast/Mahler_s_Fifth_Symphony_and_the_Adagietto.mp3',
          transcriptPath: 'https://mr3anderson.pro/podcast/Mahler_s_Fifth_Symphony_and_the_Adagietto.json'
        },
        {
          id: 'ep-202',
          title: 'Episode 2: The Architecture of Bach',
          description: 'Exploring the fugue state and mathematical precision of J.S. Bach.',
          date: new Date('2026-05-22'),
          status: 'upcoming'
        }
      ]
    }
  ];

  private boundScrollHandler = this.handleUserScroll.bind(this);

  constructor(private http: HttpClient, private router: Router, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.applyFiltering();

    this.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      takeUntil(this.destroy$)
    ).subscribe(query => {
      this.searchQuery = query;
      this.applyFiltering();
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.stopSyncLoop();
    this.removeScrollListeners();
    if (this.scrollTimeoutId) clearTimeout(this.scrollTimeoutId);
  }

  toggleShow(showId: string): void {
    this.expandedShowId = this.expandedShowId === showId ? null : showId;
  }

  onSearch(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchSubject.next(value);
  }

  onThemeChange(event: Event): void {
    this.selectedTheme = (event.target as HTMLSelectElement).value;
    this.applyFiltering();
  }

  applyFiltering(): void {
    const query = this.searchQuery.toLowerCase().trim();
    this.filteredShows = this.podcastShows.filter(show => {
      const matchesSearch = !query ||
        show.showTitle.toLowerCase().includes(query) ||
        show.showDescription.toLowerCase().includes(query);
      const matchesTheme = this.selectedTheme === 'All Categories' || show.theme === this.selectedTheme;
      return matchesSearch && matchesTheme;
    });
  }

  togglePlay(player: HTMLAudioElement): void {
    if (player.paused) player.play();
    else player.pause();
  }

  onPlay(episode: PodcastEpisode, player: HTMLAudioElement): void {
    if (this.currentAudioElement && this.currentAudioElement !== player) {
      this.currentAudioElement.pause();
    }
    this.currentAudioElement = player;

    if (this.currentPodcast !== episode) {
      this.currentPodcast = episode;
      this.activeWords = [];
      this.activeIndex = -1;
      this.lastAutoScrollIndex = -1;
      this.isUserScrolling = false;

      if (episode.transcriptPath) {
        this.http.get<TranscriptData>(episode.transcriptPath).subscribe(data => {
          this.activeWords = data.segments.flatMap(s => s.words).filter(w => w.text.trim() !== '');
          setTimeout(() => this.setupScrollListeners(), 150);
        });
      }

      const parentShow = this.podcastShows.find(s => s.episodes.some(ep => ep.id === episode.id));
      if (parentShow) {
        this.activeShowId = parentShow.id; 
        this.expandedShowId = parentShow.id;
      }
    }
    this.startSyncLoop();
  }

  onPause(): void {
    this.stopSyncLoop();
  }

  toggleFullscreenTranscript(open: boolean): void {
    this.isFullscreenTranscript = open;
    this.isUserScrolling = false; // Reset overrides so it forces focus alignment instantly

    if (open) {
      this.cdr.detectChanges(); // Direct DOM compilation updates execution tracking
      
      // Delay listener attachment and recentering until template view cycle completes
      setTimeout(() => {
        this.setupScrollListeners();
        this.recenterTranscript();
      }, 150);
    }
  }

  private setupScrollListeners(): void {
    const normalContainer = document.querySelector('.transcript-scroll-area');
    if (normalContainer) {
      normalContainer.removeEventListener('scroll', this.boundScrollHandler);
      normalContainer.addEventListener('scroll', this.boundScrollHandler);
    }

    const modalContainer = document.querySelector('.modal-transcript-scroll-area');
    if (modalContainer) {
      modalContainer.removeEventListener('scroll', this.boundScrollHandler);
      modalContainer.addEventListener('scroll', this.boundScrollHandler);
    }
  }

  private removeScrollListeners(): void {
    const normalContainer = document.querySelector('.transcript-scroll-area');
    if (normalContainer) {
      normalContainer.removeEventListener('scroll', this.boundScrollHandler);
    }
    const modalContainer = document.querySelector('.modal-transcript-scroll-area');
    if (modalContainer) {
      modalContainer.removeEventListener('scroll', this.boundScrollHandler);
    }
  }

  private handleUserScroll(event: Event): void {
    const container = event.currentTarget as HTMLElement;
    if (!container) return;

    if ((container as any).isProgrammaticScroll) {
      return;
    }

    this.isUserScrolling = true;

    if (this.scrollTimeoutId) {
      clearTimeout(this.scrollTimeoutId);
    }

    this.scrollTimeoutId = setTimeout(() => {
      this.isUserScrolling = false;
      this.recenterTranscript();
    }, 4000);
  }

  private startSyncLoop(): void {
    const checkSync = () => {
      if (this.currentAudioElement && !this.currentAudioElement.paused) {
        const currentTime = this.currentAudioElement.currentTime;
        const index = this.activeWords.findIndex(word =>
          currentTime >= word.start && currentTime <= (word.start + word.duration)
        );

        if (index !== -1 && index !== this.activeIndex) {
          this.activeIndex = index;
          this.cdr.detectChanges(); 

          if (!this.isUserScrolling && this.activeIndex !== this.lastAutoScrollIndex) {
            this.recenterTranscript();
            this.lastAutoScrollIndex = this.activeIndex;
          }
        }
      }
      this.animationFrameId = requestAnimationFrame(checkSync);
    };

    if (this.animationFrameId) cancelAnimationFrame(this.animationFrameId);
    this.animationFrameId = requestAnimationFrame(checkSync);
  }

  private stopSyncLoop(): void {
    if (this.animationFrameId) cancelAnimationFrame(this.animationFrameId);
  }

  onTimeUpdate(event: Event): void {
    const audioElement = event.target as HTMLAudioElement;
    const currentTime = audioElement.currentTime;
    const index = this.activeWords.findIndex(word =>
      currentTime >= word.start && currentTime <= (word.start + word.duration + 0.1)
    );

    if (index !== -1 && index !== this.activeIndex) {
      this.activeIndex = index;
      if (!this.isUserScrolling && this.activeIndex !== this.lastAutoScrollIndex) {
        this.recenterTranscript();
        this.lastAutoScrollIndex = this.activeIndex;
      }
    }
  }

  seekTo(seconds: number): void {
    if (this.currentAudioElement) {
      this.currentAudioElement.currentTime = seconds;
      this.currentAudioElement.play();
      this.isUserScrolling = false;
      setTimeout(() => this.recenterTranscript(), 50);
    }
  }

  recenterTranscript(): void {
    const isMobilePortrait = window.innerHeight > window.innerWidth && window.innerWidth <= 480;
    const verticalOffsetMultiplier = isMobilePortrait ? 0.35 : 0.50; // 0.50 means exactly dead center

    // 1. Handle preview panel scroll container
    const activeContainer = document.querySelector('.transcript-scroll-area') as HTMLElement;
    if (activeContainer) {
      const activeWord = activeContainer.querySelector('.word-highlight') as HTMLElement;
      if (activeWord) {
        // Calculate coordinate positioning independent of relative parent offsets
        const containerRect = activeContainer.getBoundingClientRect();
        const wordRect = activeWord.getBoundingClientRect();
        
        // Find position of the word relative to the container's current scroll viewport
        const relativeTop = wordRect.top - containerRect.top + activeContainer.scrollTop;
        const viewOffset = containerRect.height * verticalOffsetMultiplier;
        const scrollPos = relativeTop - viewOffset + (wordRect.height / 2);
        
        (activeContainer as any).isProgrammaticScroll = true;
        activeContainer.scrollTo({ top: scrollPos, behavior: 'smooth' });
        
        setTimeout(() => {
          (activeContainer as any).isProgrammaticScroll = false;
        }, 350);
      }
    }

    // 2. Handle fullscreen overlay container with precise bounding measurements
    const modalContainer = document.querySelector('.modal-transcript-scroll-area') as HTMLElement;
    if (modalContainer) {
      const activeWordModal = modalContainer.querySelector('.word-highlight') as HTMLElement;
      if (activeWordModal) {
        // Use client bounding boxes to completely bypass offsetParent computation bugs
        const containerRect = modalContainer.getBoundingClientRect();
        const wordRect = activeWordModal.getBoundingClientRect();
        
        // Calculate the absolute distance to center the text line within the modal window
        const relativeTop = wordRect.top - containerRect.top + modalContainer.scrollTop;
        const viewOffset = containerRect.height * verticalOffsetMultiplier;
        const scrollPos = relativeTop - viewOffset + (wordRect.height / 2);
        
        (modalContainer as any).isProgrammaticScroll = true;
        modalContainer.scrollTo({ top: scrollPos, behavior: 'smooth' });
        
        setTimeout(() => {
          (modalContainer as any).isProgrammaticScroll = false;
        }, 350);
      }
    }
  }

  formatTime(seconds: number | undefined): string {
    if (seconds === undefined || isNaN(seconds)) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  }

  seekFromBar(event: MouseEvent, player: HTMLAudioElement): void {
    const rail = event.currentTarget as HTMLElement;
    const rect = rail.getBoundingClientRect();
    const clickX = event.clientX - rect.left;
    const percentage = Math.max(0, Math.min(1, clickX / rect.width));

    if (player.duration) {
      player.currentTime = percentage * player.duration;
      this.isUserScrolling = false;
      setTimeout(() => this.recenterTranscript(), 50);
    }
  }

  trackByShowId(index: number, show: PodcastShow): string { return show.id; }
  trackByEpisodeId(index: number, episode: PodcastEpisode): string { return episode.id; }
  trackByWordIndex(index: number, word: TranscriptWord): number { return index; }
  trackByTheme(index: number, theme: string): string { return theme; }
}