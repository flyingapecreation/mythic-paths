export interface StoryNode {
  narrative: string;
  choices: string[];
  inventory: string[];
  quest: string;
  visualDescription: string;
}

export interface ChatMessage {
  role: 'user' | 'model' | 'system';
  text: string;
  image?: string; // Base64 data URL
  isImageLoading?: boolean;
  type?: 'story' | 'oracle'; // 'story' for main game, 'oracle' for fast helper
}

export enum ImageSize {
  OneK = '1K',
  TwoK = '2K',
  FourK = '4K',
}

export interface GameState {
  history: ChatMessage[];
  inventory: string[];
  currentQuest: string;
  isLoading: boolean;
  imageSize: ImageSize;
}
