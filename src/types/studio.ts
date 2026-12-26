export const CANVAS_WIDTH = 960;
export const CANVAS_HEIGHT = 540;

export type Tool =
  | 'pen'
  | 'brush'
  | 'highlighter'
  | 'eraser'
  | 'line'
  | 'rect'
  | 'circle'
  | 'fill'
  | 'bubble'
  | 'stamp';

export type BackgroundPreset =
  | 'paper'
  | 'hills'
  | 'night'
  | 'ocean'
  | 'city'
  | 'halftone'
  | 'grid'
  | 'solid';

export type BubbleStyle = 'speech' | 'thought' | 'shout';

export type StampKind =
  | 'eyes-happy'
  | 'eyes-surprised'
  | 'eyes-wink'
  | 'eyes-grumpy'
  | 'star'
  | 'heart'
  | 'sparkle'
  | 'lightning'
  | 'cloud'
  | 'sun'
  | 'note'
  | 'boom';

export type WorkspaceView = 'studio' | 'comic';

export type ComicLayout = '2-panel' | '4-grid' | '6-strip';

export interface CartoonFrame {
  id: string;
  /** Data URL (PNG with transparent background) containing drawn ink/color artwork */
  dataUrl: string;
  /** Optional caption shown in Comic Strip view */
  caption: string;
}

export interface CartoonProject {
  id: string;
  title: string;
  fps: number;
  background: BackgroundPreset;
  backgroundColor: string;
  frames: CartoonFrame[];
  updatedAt: number;
  comicTitle?: string;
  comicLayout?: ComicLayout;
}

export interface PaletteColor {
  name: string;
  hex: string;
}

export const CARTOON_PALETTE: PaletteColor[] = [
  {name: 'Ink Black', hex: '#181816'},
  {name: 'Col-Erase Red', hex: '#D94330'},
  {name: 'Sunset Orange', hex: '#F07E2E'},
  {name: 'Sunbeam Yellow', hex: '#F5C932'},
  {name: 'Meadow Green', hex: '#3D9C5D'},
  {name: 'Sky Blue', hex: '#2B7FFF'},
  {name: 'Royal Indigo', hex: '#4B55A8'},
  {name: 'Berry Pink', hex: '#D94B8B'},
  {name: 'Warm Cocoa', hex: '#7A4B2E'},
  {name: 'Cloud White', hex: '#FFFFFF'},
];

export const BACKGROUND_OPTIONS: {id: BackgroundPreset; label: string}[] = [
  {id: 'paper', label: 'Paper'},
  {id: 'hills', label: 'Sunny Hills'},
  {id: 'night', label: 'Starry Night'},
  {id: 'ocean', label: 'Ocean'},
  {id: 'city', label: 'Rooftops'},
  {id: 'halftone', label: 'Halftone'},
  {id: 'grid', label: 'Graph'},
  {id: 'solid', label: 'Solid Color'},
];

export const STAMP_OPTIONS: {id: StampKind; label: string}[] = [
  {id: 'eyes-happy', label: 'Happy Eyes'},
  {id: 'eyes-surprised', label: 'Wide Eyes'},
  {id: 'eyes-wink', label: 'Wink Eyes'},
  {id: 'eyes-grumpy', label: 'Grumpy Eyes'},
  {id: 'boom', label: 'Action Burst'},
  {id: 'star', label: 'Star'},
  {id: 'sparkle', label: 'Sparkle'},
  {id: 'heart', label: 'Heart'},
  {id: 'lightning', label: 'Zap'},
  {id: 'cloud', label: 'Cloud'},
  {id: 'sun', label: 'Sun'},
  {id: 'note', label: 'Music Note'},
];
