import { Component, OnInit, OnDestroy } from '@angular/core';
import { MusicService, Song } from '../shared/music.service';
import { ThemeService } from '../shared/services/theme.service';
import { GeminiService } from '../shared/services/gemini.service';
import { HttpClient } from '@angular/common/http';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-music',
  templateUrl: './music.component.html',
  styleUrls: ['./music.component.scss']
})
export class MusicComponent implements OnInit, OnDestroy {
  private subscriptions = new Subscription();

  currentSong: any = null;
  activePlaylist: any[] = [];
  priorityQueue: any[] = [];
  paused: boolean = true;
  genres: string[] = [];
  isAiLoading: boolean = false;
  bgImageUrl: string = '';
  

  private tagsManifest: any = {};
  private fallbackManifest: any[] = [];

  constructor(
    public musicService: MusicService,
    private themeService: ThemeService,
    private geminiService: GeminiService,
    private http: HttpClient,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.http.get('assets/data/tags-manifest.json').subscribe(data => this.tagsManifest = data);
    this.http.get('assets/data/fallback-vibes.json').subscribe((data: any) => {
    this.fallbackManifest = data?.vibes || [];
  });
    this.genres = ['UK Drill', 'Dancehall', 'K-Pop', 'R&B', 'Afrobeats', 'Synthwave', 'Ambient'];

    this.subscriptions.add(this.musicService.currentSong$.subscribe(song => {
      this.currentSong = song;
      if (song) this.updateMediaMetadata(song);
    }));
    this.subscriptions.add(this.musicService.isPaused$.subscribe(p => this.paused = p));
    this.subscriptions.add(this.musicService.currentPlaylist$.subscribe(list => this.activePlaylist = list));
    this.subscriptions.add(this.musicService.queue$.subscribe(queue => this.priorityQueue = queue));
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

async askGeminiForVibe() {
  const userVibe = prompt("Describe the vibe (e.g., 'late night lofi' or 'energetic workout'):");
  if (!userVibe || !userVibe.trim()) return;

  const normalizedInput = userVibe.toLowerCase().trim();
  this.isAiLoading = true;
  this.musicService.clearPlayerNotification(); 

  // 1. INTERCEPTOR CHECK: Did the user request something matching our hardcoded presets?
  const matchedPreset = this.fallbackManifest.find(preset => 
    preset.keywords.some((keyword: string) => normalizedInput.includes(keyword))
  );

  if (matchedPreset) {
    // Start with a copy of the base preset wrapper (includes suggestedTags, imagePrompt, etc.)
    let chosenVibeData = { ...matchedPreset };

    // Check if the themeVariants array exists and has items
    if (matchedPreset.themeVariants && matchedPreset.themeVariants.length > 0) {
      // Pick a random index from the array of theme variants
      const randomIndex = Math.floor(Math.random() * matchedPreset.themeVariants.length);
      const chosenVariant = matchedPreset.themeVariants[randomIndex];
      
      // Unpack and merge the random variant's themes directly over the payload
      chosenVibeData = {
        ...chosenVibeData,
        ...chosenVariant
      };
    }

    // Apply the combined payload with the randomized theme to the UI
    this.applyVibeDataToUI(chosenVibeData);
    this.isAiLoading = false;
    return; // Fast path! Saved API costs.
  }

  // 2. LIVE FREQUENCY REQUEST
  try {
    let flatManifest: string[] = [];
    if (this.tagsManifest && this.tagsManifest.categories) {
      Object.values(this.tagsManifest.categories).forEach((tagArray: any) => {
        if (Array.isArray(tagArray)) flatManifest = [...flatManifest, ...tagArray];
      });
    }

    const vibeData = await this.geminiService.getVibeFromGemini(userVibe, flatManifest);
    this.applyVibeDataToUI(vibeData);

  } catch (error) {
    console.error('Gemini Orchestration Error:', error);

    // Push persistent message bar layout above the mini player panel
    this.musicService.showPlayerNotification(
      'Gemini call failed. Activating local safe-mode layout defaults...', 
      'error'
    );

    // HARD ALIVE FALLBACK DICTIONARY DEFAULTS
    const hardDefaultFallback = {
      primaryTheme: '#d4af37',
      secondaryTheme: '#aa8c2c',
      accentTheme: '#ffffff',
      surfaceTheme: '#050505',
      contrastTheme: '#050505',
      suggestedTags: ['Ambient'],
      imagePrompt: 'default'
    };
    
    this.applyVibeDataToUI(hardDefaultFallback);

  } finally {
    this.isAiLoading = false;
  }
}

// Helper block to prevent redundancy
private async applyVibeDataToUI(vibeData: any) {
  this.themeService.applyTheme({
    '--primary-theme': vibeData.primaryTheme,
    '--secondary-theme': vibeData.secondaryTheme,
    '--accent-theme': vibeData.accentTheme,
    '--surface-theme': vibeData.surfaceTheme,
    '--text-theme': vibeData.contrastTheme || vibeData.textTheme
  });

  if (vibeData.imagePrompt && vibeData.imagePrompt !== 'default') {
    this.generateBackgroundImage(vibeData.imagePrompt);
  } else {
    this.bgImageUrl = ''; // clear background or set a fallback seed
  }

  // Parse playlist structure safely
  let flatManifest: string[] = [];
  if (this.tagsManifest && this.tagsManifest.categories) {
    Object.values(this.tagsManifest.categories).forEach((tagArray: any) => {
      if (Array.isArray(tagArray)) flatManifest = [...flatManifest, ...tagArray];
    });
  }

  const sanitizedTags = vibeData.suggestedTags.map((geminiTag: string) => {
    const exactMatch = flatManifest.find(mTag => mTag.toLowerCase() === geminiTag.toLowerCase());
    return exactMatch || geminiTag;
  });

  await this.musicService.createVibePlaylist(sanitizedTags);
}

  private updateMediaMetadata(song: any) {
    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: song.title,
        artist: song.artist,
        artwork: [{ src: song.albumArt || 'https://mr3anderson.pro/images/no-image.jpg', sizes: '512x512', type: 'image/jpeg' }]
      });
    }
  }

  private generateBackgroundImage(promptStr: string): void {
    const imageUrl = `https://picsum.photos/seed/${Math.floor(Math.random() * 10000)}/1280/720`;
    const preloader = new Image();
    preloader.onload = () => {
      if ('decode' in preloader) {
        preloader.decode().then(() => { this.bgImageUrl = imageUrl; }).catch(() => { this.bgImageUrl = imageUrl; });
      } else {
        this.bgImageUrl = imageUrl;
      }
    };
    preloader.src = imageUrl;
  }

  playNow(song: any): void { this.musicService.playNow(song); }
  playNext(song: any): void { this.musicService.playNext(song); }
  addToQueue(song: any): void { this.musicService.addToQueue(song); }

  playTrack(song: any): void {
    const index = this.activePlaylist.indexOf(song);
    if (index !== -1) this.musicService.jumpToTrack(index);
  }

  togglePlayPause(): void { this.musicService.togglePlay(); }
  playNextSong(): void { this.musicService.playNextSong(); }
  playPreviousSong(): void { this.musicService.playPreviousSong(); }
}