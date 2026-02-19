
export enum ProcessingStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  DONE = 'DONE',
  ERROR = 'ERROR'
}

export interface ImageMetadata {
  title: string;
  description: string;
  keywords: string[];
}

export interface ImageFile {
  id: string;
  file: File;
  previewUrl: string;
  base64: string;
  status: ProcessingStatus;
  metadata?: ImageMetadata;
  error?: string;
  sizeFormatted: string;
  dimensions?: string;
  
  // Selection and Bulk Edit State
  isSelected?: boolean;
  customTheme?: string;
  customIncludeKeywords?: string;
}

export interface AppSettings {
  titleLength: number;
  descriptionLength: number;
  keywordCount: number;
  keywordFormat: 'single' | 'double' | 'auto';
  includeKeywords: string;
  excludeKeywords: string;
  theme: string;
  selectedModel: string;
  customPrompt: string;
  exportOptions: string[];
  includeSvg: boolean;
  apiKeys: {
    gemini: string[];
    openai: string[];
    grok: string[];
  };
}
