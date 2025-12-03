export enum MediaType {
  IMAGE = 'IMAGE',
  VIDEO = 'VIDEO'
}

export interface ProcessedMedia {
  originalUrl: string;
  processedUrl: string | null;
  status: 'idle' | 'processing' | 'completed' | 'error';
  error?: string;
  type: MediaType;
}

export interface VideoGenerationConfig {
  prompt: string;
}

// Global interface for AI Studio key selection
declare global {
  interface AIStudio {
    hasSelectedApiKey: () => Promise<boolean>;
    openSelectKey: () => Promise<void>;
  }
}