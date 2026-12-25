import { Injectable } from '@angular/core';
import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';
import { environment } from '../../../environments/environment'; 
import fallbackData from '../../../assets/data/fallback-vibes.json';
import { MusicService } from '../music.service';

export interface GeminiUIResponse {
  primaryTheme: string;
  secondaryTheme: string;
  accentTheme: string;
  surfaceTheme: string;
  contrastTheme: string;
  imagePrompt: string;
  suggestedTags: string[];
  tier: string;
  loadMessage?: string;
}

@Injectable({
  providedIn: 'root'
})
export class GeminiService {
  private genAI: GoogleGenerativeAI;
  private fallbackVibes = (fallbackData as any).vibes;

  constructor(private musicService: MusicService) {
    // Initialize the official SDK with your key
    this.genAI = new GoogleGenerativeAI(environment.YOUR_GEMINI_API_KEY);
  }

  /**
   * LIVE VERSION: Calls the real Google Gemini API via the SDK
   */
  public async getVibeFromGemini(userInput: string, manifest: any): Promise<GeminiUIResponse> {
    console.log(`🚀 GEMINI CALL triggered for: ${userInput}`);

    const systemInstruction = `
You are a music theme data extractor. 
Given a user request, return a JSON object with UI colors, an image prompt, and matching music tags.

AVAILABLE TAGS (You MUST strictly use only these): 
${JSON.stringify(manifest)}

RULES:
1. 'primaryTheme': A hex color matching the genre's typical vibe (e.g., purple/blue for R&B, neon pink for Synthwave), unless the user specifically asks for a color.
2. 'surfaceTheme': A very dark, nearly black version of the primary theme for backgrounds.try not to use #000000.
3. 'contrastTheme': Ensure this hex code is easily readable against the primaryTheme.
4. 'suggestedTags': Return an array of EXACTLY 3 tags from AVAILABLE TAGS. 
   - The FIRST tag must be the most specific Genre match (e.g., 'industrial drill').
   - The SECOND and THIRD tags should be Mood/Texture matches (e.g., 'aggressive').
   - Rank them in order of importance to the user's request.
   - Avoid generic tags like 'professional studio mix' unless specifically requested.

EXAMPLE INPUT: 
"Give me late night RnB but make it neon green"

EXAMPLE OUTPUT:
{
  "primaryTheme": "#39FF14",
  "secondaryTheme": "#00FF00",(or use complementary colors)
  "accentTheme": "#FFFFFF",(try not to use #000000.)
  "surfaceTheme": "#051A05",
  "contrastTheme": "#000000",
  "imagePrompt": "A moody, dimly lit studio interior at night, bathed in vibrant neon green lighting, relaxed R&B aesthetic.",
  "suggestedTags": ["r&b", "ambient", "soul"]
}

Now, process the following user request and output valid JSON.
`;

    try {
      // The SDK automatically maps this to the correct, non-404 endpoint
      const model = this.genAI.getGenerativeModel({
  model: 'gemini-flash-lite-latest', 
  systemInstruction: systemInstruction, 
  generationConfig: {
    temperature: 0.7, 
    responseMimeType: 'application/json', // 
    responseSchema: {
      type: SchemaType.OBJECT,
      properties: {
        primaryTheme: { type: SchemaType.STRING },
        secondaryTheme: { type: SchemaType.STRING },
        accentTheme: { type: SchemaType.STRING },
        surfaceTheme: { type: SchemaType.STRING },
        contrastTheme: { type: SchemaType.STRING },
        imagePrompt: { type: SchemaType.STRING },
        suggestedTags: { 
          type: SchemaType.ARRAY, 
          items: { type: SchemaType.STRING } 
        }
      },
      required: ["primaryTheme", "secondaryTheme", "accentTheme", "surfaceTheme", "contrastTheme", "imagePrompt", "suggestedTags"]
    }
  }
});

      const result = await model.generateContent(userInput);
    const parsedData = JSON.parse(result.response.text()) as GeminiUIResponse;
    
    // SUCCESS NOTIFICATION
    this.musicService.showPlayerNotification(
      `Vibe matched: ${parsedData.suggestedTags[0]} playlist loaded!`, 
      'info'
    );
    console.log('🤖 AI Orchestrator Response:', parsedData);
    return { ...parsedData, tier: 'ai-generated-tier' };
    
  } catch (error) {
    console.error('Gemini Failed:', error);
    
    // FAILURE NOTIFICATIONS (These will now stack perfectly thanks to the queue)
    this.musicService.showPlayerNotification('Gemini search failed.', 'error');
    this.musicService.showPlayerNotification('Switching to a curated random vibe...', 'warning');
    
    return this.getRandomFallbackVibe(); 
  }
  }

  private getRandomFallbackVibe(): GeminiUIResponse {
    // 1. Pick a random vibe object from the 'vibes' array
    const randomVibe = this.fallbackVibes[Math.floor(Math.random() * this.fallbackVibes.length)];
    
    // 2. Pick a random variant from the themeVariants array
    const variant = randomVibe.themeVariants[Math.floor(Math.random() * randomVibe.themeVariants.length)];

    return {
      primaryTheme: variant.primaryTheme,
      secondaryTheme: variant.secondaryTheme,
      accentTheme: variant.accentTheme,
      surfaceTheme: variant.surfaceTheme,
      contrastTheme: variant.contrastTheme,
      imagePrompt: randomVibe.imagePrompt,
      suggestedTags: randomVibe.suggestedTags,
      tier: 'fallback-vibe-tier'
    };
  }
}