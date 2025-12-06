
export type LayoutType = 'default' | 'intro' | 'image_left' | 'image_right' | 'centered';
export type ImageResolution = '1K' | '2K' | '4K';

export interface Slide {
  title: string;
  content: string[];
  imagePrompt: string;
  backgroundImage?: string;
  layout: LayoutType;
}

export type Presentation = Slide[];

export interface Source {
  title: string;
  uri: string;
}

export interface Theme {
  id: string;
  name: string;
  colors: {
    background: string;
    text: string;
    accent: string;
    secondary: string;
  };
  font: string;
}

export interface HistoryItem {
  id: string;
  title: string;
  timestamp: number;
  presentation: Presentation;
  sources: Source[];
  themeId: string;
}
