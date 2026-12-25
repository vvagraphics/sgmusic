import { Injectable, OnDestroy } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import {
  Firestore,
  collection,
  query,
  where,
  limit,
  getDocs,
  collectionData
} from '@angular/fire/firestore';

export interface Song {
  id: string;
  title: string;
  artist: string;
  genre: string;
  audioUrl: string;
  albumArt: string;
  uploadedAt?: any;
  tags?: string[];
}

@Injectable({
  providedIn: 'root'
})
export class MusicService implements OnDestroy {
  // --- Reactive State Management ---
  private currentSongSubject = new BehaviorSubject<Song | null>(null);
  public currentSong$ = this.currentSongSubject.asObservable();

  private currentPlaylistSubject = new BehaviorSubject<Song[]>([]);
  private queueSubject = new BehaviorSubject<Song[]>([]);
  public queue$ = this.queueSubject.asObservable();
  public currentPlaylist$ = this.currentPlaylistSubject.asObservable();

  private isPausedSubject = new BehaviorSubject<boolean>(true);
  public isPaused$ = this.isPausedSubject.asObservable();

  private currentTimeSubject = new BehaviorSubject<number>(0);
  public currentTime$ = this.currentTimeSubject.asObservable();

  private durationSubject = new BehaviorSubject<number>(0);
  public duration$ = this.durationSubject.asObservable();
  

  // notfications
  private notificationQueue: { message: string, type: 'error' | 'info' | 'warning' }[] = [];
  // private notificationQueue: any[] = [];


  // --- Audio Context and Elements ---
  public audio = new Audio();
  public preloaderAudio = new Audio(); // Background fetcher for Gapless Playback
  public isPreloadingNext: boolean = false;

  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private sourceNode: MediaElementAudioSourceNode | null = null;

  // --- Caching ---
  private masterLibrary: Song[] = [];
  public activeIndex: number = 0;
  
  // Bounded LRU cache strategy to prevent Blob memory explosion
  private blobCache = new Map<string, string>();
  private readonly MAX_CACHE_SIZE = 15; 

  // --- Visualizer Strategy Channels ---
  public visualizerTrigger$ = new BehaviorSubject<boolean>(false);

  // --- Vibe Check Status States ---
  public isLibraryLoading: boolean = true;
  public isAiLoading: boolean = false;
  public aiErrorMessage: string | null = null;

private playerNotificationSource = new BehaviorSubject<any>(null);
  public playerNotification$ = this.playerNotificationSource.asObservable();

  constructor(private firestore: Firestore) {
    this.setupAudioListeners();
    this.loadStarterPack();
    this.setupMediaActionHandlers();
  }

  public toggleVisualizer(state: boolean): void {
    this.visualizerTrigger$.next(state);
  }

  // ==========================================
  // PHASE A: FIREBASE HYBRID DATA QUERIES
  // ==========================================

  async loadStarterPack(): Promise<void> {
    const songsRef = collection(this.firestore, 'songs');
    const q = query(songsRef, limit(1000));

    this.isLibraryLoading = true;
    this.aiErrorMessage = null;

    try {
      const snapshot = await getDocs(q);
      const songs: Song[] = [];
      snapshot.forEach(doc => {
        songs.push({ ...doc.data(), id: doc.id } as Song);
      });

      this.masterLibrary = songs;
      console.log(`[MusicService] Master library successfully cached with ${songs.length} tracks.`);

      this.isLibraryLoading = false;

      const initialPack = [...songs].sort(() => Math.random() - 0.5).slice(0, 20);
      this.updateActivePlaylist(initialPack, false);
    } catch (error) {
      console.error("Error loading starter pack:", error);
      this.isLibraryLoading = false;
    }
  }

  async getSongsByGenre(genre: string): Promise<Song[]> {
    const songsRef = collection(this.firestore, 'songs');
    const q = query(songsRef, where('genre', '==', genre), limit(20));

    const snapshot = await getDocs(q);
    const songs: Song[] = [];
    snapshot.forEach(doc => {
      songs.push({ ...doc.data(), id: doc.id } as Song);
    });
    return songs;
  }

  searchSongs(term: string): Observable<Song[]> {
    const songsRef = collection(this.firestore, 'songs');
    const q = query(
      songsRef,
      where('title', '>=', term),
      where('title', '<=', term + '\uf8ff'),
      limit(20)
    );
    return collectionData(q, { idField: 'id' }) as Observable<Song[]>;
  }

  async createVibePlaylist(tags: string[]): Promise<void> {
    console.log('%c[Vibe Pipeline] Outgoing Tags Received:', 'color: #6366f1; font-weight: bold;', tags);

    this.isAiLoading = true;
    this.aiErrorMessage = null;
    this.clearPlayerNotification();

    const targetSize = 20;

    if (!tags || tags.length === 0) {
      console.warn('[Vibe Pipeline] No tags provided. Loading default starter pack.');
      this.isAiLoading = false;
      await this.loadStarterPack();
      return;
    }

    try {
      const processedTags = tags.map(t => t.toLowerCase().trim());

      const checkMatch = (fieldStr: string, tagStr: string): boolean => {
        const f = fieldStr.toLowerCase().replace(/[^a-z0-9]/g, '').replace('koreandrama', 'kdrama');
        const t = tagStr.toLowerCase().replace(/[^a-z0-9]/g, '').replace('koreandrama', 'kdrama');
        return f.includes(t) || t.includes(f);
      };

      const tier1HighMatches: Song[] = [];
      const tier2SingleMatches: Song[] = [];
      const matchDetails: any[] = [];

      this.masterLibrary.forEach(song => {
        const songGenre = song.genre || '';
        const songTags = song.tags || [];
        const songTitle = song.title || '';

        const matchedTags = processedTags.filter(tag => {
          const titleMatch = checkMatch(songTitle, tag);
          const genreMatch = checkMatch(songGenre, tag);
          const tagsMatch = songTags.some((t: string) => checkMatch(t, tag));
          return titleMatch || genreMatch || tagsMatch;
        });

        if (matchedTags.length > 1) {
          tier1HighMatches.push(song);
          matchDetails.push({
            Title: song.title,
            Artist: song.artist,
            Genre: song.genre,
            Priority: 'TIER 1 (Multi-Match)',
            Matches: matchedTags.join(', '),
            Count: matchedTags.length
          });
        } else if (matchedTags.length === 1) {
          tier2SingleMatches.push(song);
          matchDetails.push({
            Title: song.title,
            Artist: song.artist,
            Genre: song.genre,
            Priority: 'TIER 2 (Single Match)',
            Matches: matchedTags.join(', '),
            Count: 1
          });
        }
      });

      tier1HighMatches.sort(() => Math.random() - 0.5);
      tier2SingleMatches.sort(() => Math.random() - 0.5);

      let finalSelection: Song[] = [];

      finalSelection = [...tier1HighMatches].slice(0, targetSize);
      let loadedFromTier1 = finalSelection.length;

      if (finalSelection.length < targetSize) {
        const remainingSlots = targetSize - finalSelection.length;
        const tier2Slice = tier2SingleMatches.slice(0, remainingSlots);
        finalSelection = [...finalSelection, ...tier2Slice];
      }
      let loadedFromTier2 = finalSelection.length - loadedFromTier1;

      console.group(`%c[Vibe Pipeline] Priority Cascading Summary (${finalSelection.length} songs picked)`, 'color: #10b981; font-weight: bold;');
      console.log(`-> Loaded ${loadedFromTier1} songs from Tier 1 (High Density Multi-Matches)`);
      console.log(`-> Loaded ${loadedFromTier2} songs from Tier 2 (Single Core Attribute Matches)`);
      console.groupEnd();

      if (finalSelection.length < targetSize) {
        const remainingSlots = targetSize - finalSelection.length;
        console.log(`[Vibe Pipeline] Total database match selection short by ${remainingSlots}. Injecting random library filler...`);

        const fillerPool = this.masterLibrary.filter(song =>
          !finalSelection.some(selected => selected.id === song.id)
        ).sort(() => Math.random() - 0.5);

        finalSelection = [...finalSelection, ...fillerPool.slice(0, remainingSlots)];
      }

      finalSelection.sort(() => Math.random() - 0.5);

      this.updateActivePlaylist(finalSelection, true);

      if (matchDetails.length > 0) {
        const activeIds = finalSelection.map(s => s.id);
        const filteredTable = matchDetails.filter(item => {
          const foundSong = finalSelection.find(fs => fs.title === item.Title);
          return foundSong && activeIds.includes(foundSong.id);
        });
        console.table(filteredTable);
      }

      // this.showPlayerNotification(`Successfully injected ${finalSelection.length} vibe-matched tracks!`, 'info');
      this.isAiLoading = false;

    } catch (error: any) {
      console.error("[Vibe Pipeline] Dynamic assembly line structure failed:", error);
      this.isAiLoading = false;
      // this.showPlayerNotification(error?.message || 'Vibe Check pipeline failure.', 'error');
      await this.loadStarterPack();
    }
  }

  getMasterLibrary(): any[] {
    return this.masterLibrary;
  }

  // ==========================================
  // AUDIO & PLAYBACK LOGIC
  // ==========================================

  setupAudioListeners(): void {
    this.audio.addEventListener('play', () => {
      if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing';
    });

    this.audio.addEventListener('pause', () => {
      if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
    });

    this.audio.addEventListener('timeupdate', () => {
      const currentTime = this.audio.currentTime;
      const duration = this.audio.duration;
      this.currentTimeSubject.next(currentTime);

      // GAPLESS PLAYBACK LOGIC
      if (duration && (duration - currentTime <= 10) && !this.isPreloadingNext) {
        const nextSong = this.peekNextSong();
        if (nextSong) {
          this.isPreloadingNext = true;
          this.preloaderAudio.src = nextSong.audioUrl;
          this.preloaderAudio.preload = 'auto';
          console.log(`[Cache Buffering] Preloading next track: ${nextSong.title}`);
        }
      }
    });

    this.audio.addEventListener('loadedmetadata', () => {
      this.durationSubject.next(this.audio.duration);
    });

    this.audio.addEventListener('ended', () => {
      this.playNextSong();
    });

    // CRITICAL FIX: Safe loop handlers for CORS failures or missing stream elements
    this.audio.addEventListener('error', () => {
      const error = this.audio.error;
      console.error(`[Audio Core] Pipeline stalled. Error Code: ${error?.code} - ${error?.message}`);
      this.isPausedSubject.next(true);
      this.isPreloadingNext = false;
      this.showPlayerNotification('Track source load failed. Skipping track.', 'error');
      
      // Prevent infinite lock loops by auto-advancing if a track is unreadable
      setTimeout(() => this.playNextSong(), 1500);
    });

    this.preloaderAudio.addEventListener('error', () => {
      console.warn('[Cache Buffering] Background pipeline failed to pre-fetch track asset.');
      this.isPreloadingNext = false; // Release lock so alternative runs can re-evaluate
    });

    this.audio.crossOrigin = 'anonymous';
  }

  initAudioContext(): void {
    if (!this.audioCtx) {
      this.audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.smoothingTimeConstant = 0.55;
      this.analyser.fftSize = 256;

      this.sourceNode = this.audioCtx.createMediaElementSource(this.audio);
      this.sourceNode.connect(this.analyser);
      this.analyser.connect(this.audioCtx.destination);
    }
  }

  getAnalyser(): AnalyserNode | null {
    return this.analyser;
  }

  getAnalyserNode(): AnalyserNode | null {
    return this.analyser;
  }

  getAudioContext(): AudioContext | null {
    return this.audioCtx;
  }

  getAudioElement(): HTMLAudioElement {
    return this.audio;
  }

  updateActivePlaylist(songs: Song[], playFirst: boolean = false): void {
    this.currentPlaylistSubject.next(songs);
    this.activeIndex = 0;
    if (playFirst && songs.length > 0) {
      this.playNow(songs[0]);
    }
  }

  async jumpToTrack(index: number): Promise<void> {
    const list = this.currentPlaylistSubject.value;
    if (index >= 0 && index < list.length) {
      this.activeIndex = index;
      const song = { ...list[this.activeIndex] };
      this.isPreloadingNext = false;

      this.showPlayerNotification(`Playing: ${song.title}`, 'info');

      if (song.albumArt) {
        try {
          song.albumArt = await this.getSecureBlobUrl(song.albumArt);
        } catch (err) {
          console.error("Failed to safely hydrate album artwork blob:", err);
        }
      }

      this.currentSongSubject.next(song);

      // Clean flush of previous buffer streams before introducing a fresh asset
      this.audio.src = song.audioUrl;
      this.audio.load(); 

      if (this.audioCtx && this.audioCtx.state === 'suspended') {
        this.audioCtx.resume();
      }

      this.audio.play().then(() => {
        this.isPausedSubject.next(false);
      }).catch(err => console.error("Playback prevented:", err));

      this.initAudioContext();
    }
  }

  togglePlay(): void {
    if (this.audio.src) {
      if (this.audio.paused) {
        if (this.audioCtx && this.audioCtx.state === 'suspended') {
          this.audioCtx.resume();
        }
        this.audio.play();
        this.isPausedSubject.next(false);
        this.showPlayerNotification('play', 'info');
      } else {
        this.audio.pause();
        this.isPausedSubject.next(true);
        this.showPlayerNotification('pause', 'info');
      }
    } else {
      const list = this.currentPlaylistSubject.value;
      if (list.length > 0) {
        this.jumpToTrack(0);
      }
    }
  }

  // CRITICAL FIX: Self-revoking memory strategy for Blob allocations
  private async getSecureBlobUrl(url: string): Promise<string> {
    if (this.blobCache.has(url)) {
      return this.blobCache.get(url)!;
    }

    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error('Network response was not ok');

      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);

      // Bounded LRU Cleanup enforcement: Drops and revokes oldest entry if cache boundaries crack
      if (this.blobCache.size >= this.MAX_CACHE_SIZE) {
        const oldestKey = this.blobCache.keys().next().value;
        if (oldestKey) {
          const oldestBlobUrl = this.blobCache.get(oldestKey);
          if (oldestBlobUrl) {
            URL.revokeObjectURL(oldestBlobUrl); // Destroys reference allocation in browser RAM
          }
          this.blobCache.delete(oldestKey);
        }
      }

      this.blobCache.set(url, blobUrl);
      return blobUrl;
    } catch (error) {
      console.error("Failed to generate secure blob for audio. Falling back to raw URL.", error);
      return url;
    }
  }

  // ==========================================
  // PHASE B: QUEUE & PLAYBACK ROUTING
  // ==========================================

  playNow(song: Song): void {
    this.playSongDirectly(song);
  }

  playNext(song: Song): void {
    const currentQueue = this.queueSubject.value;
    this.queueSubject.next([song, ...currentQueue]);
    this.showPlayerNotification('queue', 'info');
  }

  addToQueue(song: Song): void {
    const currentQueue = this.queueSubject.value;
    this.queueSubject.next([...currentQueue, song]);
  }

  private async playSongDirectly(song: Song): Promise<void> {
    this.showPlayerNotification(`Playing: ${song.title}`, 'info');
    this.isPreloadingNext = false;
    this.currentSongSubject.next(song);
    this.updateMediaSession(song);

    this.audio.src = song.audioUrl;
    this.audio.load(); // Flush buffers

    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }

    this.audio.play().then(() => {
      this.isPausedSubject.next(false);
    }).catch(err => console.error("Playback prevented:", err));

    this.initAudioContext();
  }

  private peekNextSong(): Song | null {
    const queue = this.queueSubject.value;

    if (queue.length > 0) {
      return queue[0];
    }

    const list = this.currentPlaylistSubject.value;
    if (list.length > 0) {
      let nextIndex = this.activeIndex + 1;
      if (nextIndex >= list.length) {
        nextIndex = 0;
      }
      return list[nextIndex];
    }

    return null;
  }

  playNextSong(): void {
    this.showPlayerNotification('next', 'info');
    const queue = this.queueSubject.value;

    if (queue.length > 0) {
      const nextQueueSong = queue.shift()!;
      this.queueSubject.next(queue);
      this.playSongDirectly(nextQueueSong);
    } else {
      const list = this.currentPlaylistSubject.value;
      if (list.length > 0) {
        let nextIndex = this.activeIndex + 1;
        if (nextIndex >= list.length) {
          nextIndex = 0;
        }
        this.jumpToTrack(nextIndex);
      }
    }
  }

  playPreviousSong(): void {
    this.showPlayerNotification('previous', 'info');
    const list = this.currentPlaylistSubject.value;
    if (list.length > 0) {
      if (this.audio.currentTime > 3) {
        this.seekTo(0);
      } else {
        let prevIndex = this.activeIndex - 1;
        if (prevIndex < 0) {
          prevIndex = list.length - 1;
        }
        this.jumpToTrack(prevIndex);
      }
    }
  }

  seekTo(time: number): void {
    if (this.audio) {
      this.audio.currentTime = time;
    }
  }

  seek(time: number): void {
    if (this.audio) {
      this.audio.currentTime = time;
    }
  }

  setVolume(volume: number): void {
    if (this.audio) {
      const safeVolume = Math.max(0, Math.min(1, volume));
      this.audio.volume = safeVolume;
    }
  }

  updateVolume(event: any): void {
    const vol = parseFloat(event.target.value);
    this.setVolume(vol);
  }

  private updateMediaSession(song: Song): void {
    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: song.title,
        artist: song.artist,
        album: 'Maestro Vault',
        artwork: [
          { src: song.albumArt, sizes: '512x512', type: 'image/jpeg' }
        ]
      });
    }
  }

  private setupMediaActionHandlers(): void {
    if ('mediaSession' in navigator) {
      navigator.mediaSession.setActionHandler('play', () => {
        this.audio.play();
        this.isPausedSubject.next(false);
      });
      navigator.mediaSession.setActionHandler('pause', () => {
        this.audio.pause();
        this.isPausedSubject.next(true);
      });
      navigator.mediaSession.setActionHandler('previoustrack', () => this.playPreviousSong());
      navigator.mediaSession.setActionHandler('nexttrack', () => this.playNextSong());

      navigator.mediaSession.setActionHandler('seekto', (details) => {
        if (details.seekTime) this.seekTo(details.seekTime);
      });
    }
  }

// handle errors and brokenlinks etc.
public setupAudioErrorInterceptors(): void {
  if (!this.audio) return;

  this.audio.addEventListener('error', (event) => {
    const error = this.audio.error;
    let message = 'error'; // Falls back to your random phrase pool ('Pipeline Break', etc.)

    if (error) {
      switch (error.code) {
        case error.MEDIA_ERR_NETWORK:
          this.showPlayerNotification('Network error: Audio download failed midway.', 'error');
          return;
        case error.MEDIA_ERR_DECODE:
          this.showPlayerNotification('Decode error: Audio file is corrupted.', 'error');
          return;
        case error.MEDIA_ERR_SRC_NOT_SUPPORTED:
          // This captures dead URLs, 404s, and CORS stream blockages
          this.showPlayerNotification('Playback error: Audio link is broken or blocked.', 'error');
          return;
        default:
          this.showPlayerNotification('An unexpected playback error occurred.', 'error');
          return;
      }
    }

    // Fall back to short structural phrase selection if standard error code is missing
    this.showPlayerNotification(message, 'error');
  });
}
  
  showPlayerNotification(message: string, type: 'error' | 'info' | 'warning' = 'info'): void {
  // 1. Add the new message to the queue
  this.notificationQueue.push({ message, type });
  
  // 2. If no message is currently displaying, start processing the queue
  if (!this.playerNotificationSource.getValue()) {
    this.processNotificationQueue();
  }
}

private processNotificationQueue(): void {
  if (this.notificationQueue.length > 0) {
    // Take the first message in line
    const nextNote = this.notificationQueue.shift();
    
    // Display it
    this.playerNotificationSource.next(nextNote);
    if (nextNote?.type === 'error') {
      this.aiErrorMessage = nextNote.message;
    } else {
      this.aiErrorMessage = null;
    }
    
    // Clear it after 4 seconds and check for the next message
    setTimeout(() => {
      this.clearPlayerNotification();
      
      // Slight delay before showing the next message (looks smoother)
      setTimeout(() => {
        if (this.notificationQueue.length > 0) {
          this.processNotificationQueue();
        }
      }, 300); 
    }, 4000);
  }
}

clearPlayerNotification(): void {
  this.playerNotificationSource.next(null);
  this.aiErrorMessage = null;
}

  ngOnDestroy() {
    // Explicit garbage allocation tear down if the application root shifts
    this.blobCache.forEach(url => URL.revokeObjectURL(url));
    this.blobCache.clear();
  }
}