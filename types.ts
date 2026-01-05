export interface Suggestion {
  title: string;
  emoji: string;
  summary: string;
  detailed_plan: string;
  recommended_gift_search_query: string | null;
}

export interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  groundingLinks?: { title: string; url: string }[];
  isThinking?: boolean;
}

export interface AppState {
  view: 'input' | 'processing' | 'results' | 'chat';
  suggestions: Suggestion[];
  selectedSuggestion: Suggestion | null;
  messages: Message[];
  error: string | null;
}

export interface UploadedFile {
  file: File;
  previewUrl: string;
  base64: string;
  mimeType: string;
}
