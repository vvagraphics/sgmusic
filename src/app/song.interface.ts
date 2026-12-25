export interface Song {
  title: string;
  artist: string;
  album: string;
  albumArt: string;
  audioSrc: string;
  genre: string;
  file: string;
  analysisFile:string;
  url: string;
  isHiRes?: boolean;
  tags?: string[];
}
