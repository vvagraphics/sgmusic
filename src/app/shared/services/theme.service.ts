import { Injectable, Renderer2, RendererFactory2, Inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  private renderer: Renderer2;

  constructor(
    rendererFactory: RendererFactory2,
    @Inject(DOCUMENT) private document: Document
  ) {
    this.renderer = rendererFactory.createRenderer(null, null);
  }

  
  public applyTheme(themeConfig: { [key: string]: string }): void {
    const rootElement = this.document.documentElement;

    Object.keys(themeConfig).forEach(key => {
      rootElement.style.setProperty(key, themeConfig[key]);
    });

    console.log('🎨 Theme updated successfully:', themeConfig);
  }

  public resetTheme(): void {
    const rootElement = this.document.documentElement;
    this.renderer.removeStyle(rootElement, '--primary-theme');
    this.renderer.removeStyle(rootElement, '--text-theme');
    this.renderer.removeStyle(rootElement, '--vibe-background');
    console.log('🎨 Theme reset to default.');
  }
}