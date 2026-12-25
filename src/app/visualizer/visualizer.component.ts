import { Component, ElementRef, ViewChild, AfterViewInit, OnDestroy, HostListener, OnInit, NgZone } from '@angular/core';
import { MusicService } from '../shared/music.service';
import * as butterchurn from 'butterchurn';
import * as butterchurnPresets from 'butterchurn-presets';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-visualizer',
  templateUrl: './visualizer.component.html',
  styleUrls: ['./visualizer.component.scss']
})
export class VisualizerComponent implements AfterViewInit, OnInit, OnDestroy {
  @ViewChild('canvas') canvasRef!: ElementRef<HTMLCanvasElement>;

  private visualizer: any;
  private animationFrameId: number = 0;
  private isRendering: boolean = false;
  private isResizing = false;

  // Preset Rotator Management Variables
  private presets: any = {};
  private presetKeys: string[] = [];
  private currentPresetIdx: number = 0;
  private presetCycleIntervalId: any = null;

  // Persistent booster node reference to prevent layout blackout bug
  private visualizerGainNode: any = null;

  // Track RxJS subscriptions cleanly to prevent memory leaks
  private musicSub!: Subscription;

  public isVisible: boolean = false;
  public currentPresetName: string = '';

  constructor(private musicService: MusicService, private ngZone: NgZone) {}

  ngAfterViewInit(): void {}

  public openVisualizer() {
    this.isVisible = true;
    this.initButterchurn();
    this.enterFullscreen();
  }

  public closeVisualizer() {
    this.isVisible = false;
    this.stopRendering();
    this.exitFullscreen();
  }

  private initButterchurn() {
    const canvas = this.canvasRef.nativeElement;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const audioContext = this.musicService.getAudioContext();
    const analyserNode = this.musicService.getAnalyser();

    if (!audioContext || !analyserNode) {
      console.warn('AudioContext not ready!');
      return;
    }

    const performancePixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);

    // 1. Initialize core renderer exactly once
    if (!this.visualizer) {
      this.visualizer = butterchurn.default.createVisualizer(
        audioContext as AudioContext,
        canvas,
        {
          width: canvas.width,
          height: canvas.height,
          pixelRatio: performancePixelRatio
        }
      );

      this.presets = butterchurnPresets.default.getPresets();
      const allKeys = Object.keys(this.presets);

      // Smart responsive selection pool
      this.presetKeys = allKeys.filter(key => {
        const name = key.toLowerCase();
        const isHighlyReactive = name.includes('geiss') ||
                                 name.includes('rovistar') ||
                                 name.includes('wave') ||
                                 name.includes('tunnel') ||
                                 name.includes('pulse') ||
                                 name.includes('spectrum');

        const isSplashOfMath = name.includes('flexi') && Math.random() > 0.90;
        return isHighlyReactive || isSplashOfMath;
      });

      if (this.presetKeys.length === 0) {
        this.presetKeys = allKeys;
      }

      this.currentPresetIdx = Math.floor(Math.random() * this.presetKeys.length);
    } else {
      this.visualizer.setRendererSize(canvas.width, canvas.height);
    }

    // 2. DETONATE OLD AUDIO LINKS: Sever old node graphs completely so Garbage Collection works
    if (this.visualizerGainNode) {
      try {
        analyserNode.disconnect(this.visualizerGainNode);
        this.visualizerGainNode.disconnect(); 
      } catch (e) {
        // Safe catch container for structural boot cycles
      }
    }

    // Create a fresh node for the new track
    this.visualizerGainNode = audioContext.createGain();
    this.visualizerGainNode.gain.value = 1.7;

    // 3. Re-wire the clean audio stream
    analyserNode.connect(this.visualizerGainNode);
    this.visualizer.connectAudio(this.visualizerGainNode);

    // FIX: Delay calculation layout initialization by 100ms 
    // to give the brand-new GainNode graph a moment to pump active bytes!
    setTimeout(() => {
      this.loadCurrentPreset(0.0);

      if (!this.isRendering) {
        this.isRendering = true;
        this.ngZone.runOutsideAngular(() => {
          this.renderLoop();
        });
      }
    }, 100);
  }

  private loadCurrentPreset(blendTime: number = 4.5) {
    if (!this.visualizer || this.presetKeys.length === 0) return;

    const presetName = this.presetKeys[this.currentPresetIdx];
    this.currentPresetName = presetName;

    const preset = this.presets[presetName];
    this.visualizer.loadPreset(preset, blendTime);

    // Calculate Adaptive Display Timing Rules
    const nameLower = presetName.toLowerCase();
    const isHighlyReactive = nameLower.includes('geiss') ||
                             nameLower.includes('rovistar') ||
                             nameLower.includes('wave') ||
                             nameLower.includes('tunnel') ||
                             nameLower.includes('pulse') ||
                             nameLower.includes('spectrum');

    // 45 seconds for lightweight favorites; 12 seconds for complex math
    const displayDuration = isHighlyReactive ? 45000 : 12000;

    // SAFE CLEANUP: Wipe out any existing running interval timer before opening a new one
    this.startPresetCycle(displayDuration);
  }

  private startPresetCycle(durationMs: number) {
    this.clearPresetCycle(); 
    this.presetCycleIntervalId = setInterval(() => {
      this.nextPreset();
    }, durationMs);
  }

  public nextPreset() {
    if (this.presetKeys.length === 0) return;
    this.currentPresetIdx = (this.currentPresetIdx + 1) % this.presetKeys.length;
    this.loadCurrentPreset(1.5);
  }

  private clearPresetCycle() {
    if (this.presetCycleIntervalId) {
      clearInterval(this.presetCycleIntervalId);
      this.presetCycleIntervalId = null;
    }
  }

  private renderLoop = () => {
    if (!this.isRendering) return;
    this.visualizer.render();
    this.animationFrameId = requestAnimationFrame(this.renderLoop);
  }

  private stopRendering() {
    this.isRendering = false;
    this.clearPresetCycle();
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = 0;
    }
  }

  @HostListener('window:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent) {
    if (this.isVisible) {
      if (event.code === 'Space') {
        event.preventDefault();
        this.nextPreset();
      }
      if (event.code === 'Escape') {
        this.closeVisualizer();
      }
    }
  }

  @HostListener('window:resize', ['$event'])
  onResize() {
    if (this.visualizer && this.isVisible && !this.isResizing) {
      this.isResizing = true;
      requestAnimationFrame(() => {
        const canvas = this.canvasRef.nativeElement;
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        this.visualizer.setRendererSize(canvas.width, canvas.height);
        this.isResizing = false;
      });
    }
  }

  private enterFullscreen() {
    // FIX: Check if an element is already filling the screen.
    // If it is, do nothing and prevent the browser from stacking duplicate document state logs!
    if (document.fullscreenElement) {
      return;
    }

    const elem = document.documentElement;
    if (elem.requestFullscreen) {
      elem.requestFullscreen().catch(err => console.log('Fullscreen blocked:', err));
    }
  }

  private exitFullscreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(err => console.log('Fullscreen exit error:', err));
    }
  }

  ngOnInit() {
    this.musicSub = this.musicService.visualizerTrigger$.subscribe(isOpen => {
      if (isOpen) {
        this.openVisualizer();
      } else {
        this.closeVisualizer();
      }
    });
  }

  ngOnDestroy(): void {
    this.stopRendering();

    // Explicit teardown closure to flush out lingering background listeners
    if (this.musicSub) {
      this.musicSub.unsubscribe();
    }
  }
}