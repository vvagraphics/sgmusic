// podcast.model.ts
export interface PodcastWord {
  text: string;
  start: number;
  duration: number;
  confidence?: number;
}

export interface PodcastSegment {
  words: PodcastWord[];
  start: number;
  duration: number;
  speaker?: string;
}

export interface PodcastData {
  segments: PodcastSegment[];
}