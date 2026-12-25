import { Component, OnInit, OnDestroy, ViewChild, ElementRef, AfterViewInit } from '@angular/core';
import { MusicService, Song } from '../shared/music.service';
import { Subscription, Observable, BehaviorSubject } from 'rxjs';
import { switchMap, delay } from 'rxjs/operators';

@Component({
  selector: 'app-mini-player',
  templateUrl: './mini-player.component.html',
  styleUrls: ['./mini-player.component.scss']
})
export class MiniPlayerComponent implements OnInit, OnDestroy, AfterViewInit {
  @ViewChild('miniCanvas') canvasRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('volumeInput') volumeInput!: ElementRef<HTMLInputElement>;
  @ViewChild('scrubber') scrubberRef!: ElementRef<HTMLInputElement>;

  minimized: boolean = false;
  currentSong: any = null;
  paused: boolean = true;
  currentTime: number = 0;
  duration: number = 0;
  volume: number = 1;

  // Local Subject ensures notifications flow locally even if the main service is quiet
  private localNotification$ = new BehaviorSubject<{ message: string; type: string } | null>(null);
  notification$ = this.localNotification$.asObservable();

  genres: string[] = [];
  activePlaylist: any[] = [];
  songs: any[] = [];

  readonly FALLBACK_IMAGE = 'https://mr3anderson.pro/images/no-image.jpg';
  private subscriptions = new Subscription();
  private animationFrameId: number = 0;
  private cachedThemeColor: string = '#d4af37';
  private dataArray?: Uint8Array;
  private themeColor: string = '#d4af37';
  private canvasWidth: number = 0;
  private canvasHeight: number = 0;
  private activeTimerId: any = null;

  constructor(public musicService: MusicService) {}

  ngOnInit(): void {
    this.genres = ['UK Drill', 'Dancehall', 'K-Pop', 'R&B', 'Afrobeats', 'Synthwave', 'Ambient'];

    // 1. Listen to service messages and mirror them locally
    this.subscriptions.add(
      this.musicService.playerNotification$.subscribe(note => {
        if (note) {
          this.triggerLiveMessage(note.message, note.type);
          // Stop drawing the visualizer if an error occurs
          if (note.type === 'error') {
            cancelAnimationFrame(this.animationFrameId);
          }
        } else {
          this.localNotification$.next(null);
        }
      })
    );

    // 2. Playlist, song and playback subscriptions
    this.subscriptions.add(this.musicService.currentPlaylist$.subscribe(list => {
      this.activePlaylist = list;
      this.songs = list;
    }));

    this.subscriptions.add(this.musicService.currentSong$.subscribe(song => this.currentSong = song));

    this.subscriptions.add(this.musicService.isPaused$.subscribe(p => {
      this.paused = p;
      if (!p) {
        this.startRenderLoop();
      } else {
        cancelAnimationFrame(this.animationFrameId);
      }
    }));

    this.subscriptions.add(this.musicService.currentTime$.subscribe(t => {
      if (this.paused) {
        this.currentTime = t;
      }
    }));
    this.subscriptions.add(this.musicService.duration$.subscribe(d => this.duration = d));

    this.setVolume(this.volume);
    window.addEventListener('resize', this.updateCanvasDimensions);
  }

  private triggerLiveMessage(fallbackText: string, type: string = 'info'): void {
    if (this.activeTimerId) {
      clearTimeout(this.activeTimerId);
    }

    let message = fallbackText;

    // Organic Pools of Variant Phrases
    const pools: Record<string, string[]> = {
      play:     ['Engaged.', 'Flowing.', 'Active.', 'On Air.', 'Resumed.'],
      pause:    ['Halted.', 'Paused.', 'Frozen.', 'Standing by.'],
      next:     ['Skipped.', 'Next Track.', 'Advancing.', 'Shifting.'],
      previous: ['Rewound.', 'Stepping Back.', 'Previous.'],
      queue:    ['Queued.', 'Stacked.', 'Pool Updated.', 'Added.'],
      volume:   ['Gains Adjusted.', 'Vol Drift.', 'Level Changed.'],
      error:    ['Hiccup.', 'Dropped.', 'Pipeline Break.', 'Fault.'],
      minimize: ['Player Minimized.', 'Tucked Away.', 'Background Mode.'],
      maximize: ['Player Restored.', 'Console Expanded.', 'Maximized.']
    };

    // EXACT MATCH check instead of greedy .includes()
    if (pools[fallbackText]) {
      const alternatives = pools[fallbackText];
      message = alternatives[Math.floor(Math.random() * alternatives.length)];
    }

    // Set the reactive text
    this.localNotification$.next({ message, type });

    // Critical: Let standard alerts auto-dismiss, but keep CRITICAL errors visible
    if (type !== 'error') {
      this.activeTimerId = setTimeout(() => {
        this.clearNotification();
      }, 4000);
    }
  }

  clearNotification(): void {
    this.localNotification$.next(null);
    this.musicService.clearPlayerNotification();
  }

  ngAfterViewInit(): void {
    this.updateCanvasDimensions();
    if (!this.paused) {
      this.startRenderLoop();
    }
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
    cancelAnimationFrame(this.animationFrameId);
    window.removeEventListener('resize', this.updateCanvasDimensions);
  }

  private updateCanvasDimensions = (): void => {
    if (this.canvasRef) {
      const canvas = this.canvasRef.nativeElement;
      this.canvasWidth = canvas.offsetWidth;
      this.canvasHeight = canvas.offsetHeight;
      canvas.width = this.canvasWidth;
      canvas.height = this.canvasHeight;
    }
  }

  togglePlayPause(): void { this.musicService.togglePlay(); }
  playNextSong(): void { this.musicService.playNextSong(); }
  playPreviousSong(): void { this.musicService.playPreviousSong(); }
  playNow(song: any): void { this.musicService.playNow(song); }
  playNext(song: any): void { this.musicService.playNext(song); }
  addToQueue(song: any): void { this.musicService.addToQueue(song); }

  toggleMinimize(): void {
    this.minimized = !this.minimized;
    this.triggerLiveMessage(this.minimized ? 'minimize' : 'maximize');
  }

  seekTo(event: any): void {
    const percentage = event.target.value;
    const time = (percentage / 100) * this.duration;
    if (this.musicService.seek) {
      this.musicService.seek(time);
    }
  }

  onVolumeMenuOpen() {
    setTimeout(() => {
      if (this.volumeInput) {
        this.volumeInput.nativeElement.focus();
      }
    }, 50);
  }

  setVolume(vol: number): void {
    this.volume = vol;
    if (this.musicService.setVolume) {
      this.musicService.setVolume(this.volume);
    }
  }

  updateVolume(event: any): void {
    const vol = parseFloat(event.target.value);
    this.setVolume(vol);
    this.triggerLiveMessage('volume');
  }

  startRenderLoop = (): void => {
    if (this.paused) return;

    const audioEl = this.musicService.getAudioElement();
    const scrubber = this.scrubberRef?.nativeElement;
    if (audioEl && scrubber) {
      const progress = (audioEl.currentTime / audioEl.duration) * 100 || 0;
      scrubber.value = progress.toString();
    }

    if (this.canvasRef && !this.minimized) {
      this.drawVisualizer();
    }

    this.animationFrameId = requestAnimationFrame(this.startRenderLoop);
  }

  drawVisualizer(): void {
    const canvas = this.canvasRef.nativeElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const analyser = this.musicService.getAnalyser();
    if (!analyser) return;

    if (canvas.width !== this.canvasWidth || canvas.height !== this.canvasHeight) {
      canvas.width = this.canvasWidth;
      canvas.height = this.canvasHeight;
    }

    if (!this.dataArray) {
      this.dataArray = new Uint8Array(analyser.frequencyBinCount);
    }

    analyser.getByteTimeDomainData(this.dataArray as any);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (!this.animationFrameId || this.animationFrameId % 60 === 0) {
      this.themeColor = getComputedStyle(document.documentElement).getPropertyValue('--primary-theme').trim() || '#d4af37';
    }

    ctx.lineWidth = 2;
    ctx.strokeStyle = this.themeColor;
    ctx.lineCap = 'round';
    ctx.beginPath();

    const sliceWidth = (canvas.width * 1.0) / this.dataArray.length;
    let x = 0;

    for (let i = 0; i < this.dataArray.length; i++) {
      const v = this.dataArray[i] / 128.0;
      const y = v * (canvas.height / 2);

      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
      x += sliceWidth;
    }

    ctx.lineTo(canvas.width, canvas.height / 2);
    ctx.stroke();
  }

  openVisualizer() {
    this.musicService.toggleVisualizer(true);
  }

  handleMissingImage(event: Event): void {
    const element = event.target as HTMLImageElement;
    if (element.src !== this.FALLBACK_IMAGE) {
      element.src = this.FALLBACK_IMAGE;
      this.triggerLiveMessage('Warning: Asset missing. Loaded default placeholder artwork.', 'warning');
    }
  }
}