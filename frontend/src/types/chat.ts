
export type GenerationMode = "image" | "video";

export type MessageAttachment = {
  name: string;
  mimeType: string;
  previewDataUrl: string;
};

export type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  attachment?: MessageAttachment;
  generatedImageUrl?: string;
};

export type Conversation = {
  id: string;
  title: string;
  messages: Message[];
  updatedAt: string;
};

export type Prompt = {
  id: number;
  title: string;
  category: string;
  mode: "image" | "video";
  prompt: string;
  style: string;
  aspectRatio: string;
  tags: string[];
};

export type GenerationRecord = {
  id: string;
  prompt: string;
  mode: GenerationMode;
  settings?: GenerationSettings;
  status: "processing" | "completed" | "demo" | "failed";
  message: string;
  createdAt: string;
  imageUrl?: string;
  model?: string;
  requestId?: string;
  width?: number;
  height?: number;
};

export type GenerationSettings = {
  aspectRatio: "1:1" | "16:9" | "9:16" | "4:3";
  style: "Realistic" | "Cinematic" | "Anime" | "3D" | "Digital Art";
  quality: "Standard" | "High";
  duration: "5" | "10";
};

export const DEFAULT_GENERATION_SETTINGS: GenerationSettings = {
  aspectRatio: "1:1",
  style: "Realistic",
  quality: "High",
  duration: "5",
};
