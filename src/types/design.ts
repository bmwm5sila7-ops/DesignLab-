export type FormatPresetId =
  | 'instagram-post'
  | 'instagram-story'
  | 'youtube-thumbnail'
  | 'web-banner'
  | 'ad-poster'
  | 'phone-wallpaper'
  | 'custom';

export interface FormatPreset {
  id: FormatPresetId;
  name: string;
  description: string;
  width: number;
  height: number;
  aspectLabel: string;
}

export interface ArtboardBackground {
  type: 'solid' | 'linear-gradient' | 'radial-gradient';
  color: string;
  gradientFrom?: string;
  gradientVia?: string;
  gradientTo?: string;
  gradientAngle?: number;
}

export type DesignElementType = 'text' | 'shape' | 'line' | 'image';

export type ShapeVariant =
  | 'rectangle'
  | 'circle'
  | 'triangle'
  | 'star'
  | 'polygon'
  | 'pill';

export type LineVariant = 'solid' | 'dashed' | 'arrow';

export interface ElementFill {
  type: 'solid' | 'linear-gradient';
  color: string;
  gradientFrom?: string;
  gradientTo?: string;
  gradientAngle?: number;
}

export interface DesignElement {
  id: string;
  type: DesignElementType;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  visible: boolean;
  locked: boolean;
  groupId?: string;
  shadowColor?: string;
  shadowBlur?: number;
  shadowOffsetX?: number;
  shadowOffsetY?: number;
  borderColor?: string;
  borderWidth?: number;
  borderRadius?: number;
  // Text properties
  text?: string;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: number;
  lineHeight?: number;
  letterSpacing?: number;
  textAlign?: 'left' | 'center' | 'right';
  textTransform?: 'none' | 'uppercase';
  // Shape / Text fill
  fill?: ElementFill;
  // Shape variant
  shape?: ShapeVariant;
  // Line properties
  lineVariant?: LineVariant;
  strokeColor?: string;
  strokeWidth?: number;
  // Image properties
  src?: string;
  objectFit?: 'cover' | 'contain';
}

export interface DesignProject {
  id: string;
  name: string;
  formatId: FormatPresetId;
  width: number;
  height: number;
  background: ArtboardBackground;
  elements: DesignElement[];
  createdAt: number;
  updatedAt: number;
  thumbnailDataUrl?: string;
}

export interface StudioSettings {
  gridEnabled: boolean;
  gridSize: number;
  snapToGrid: boolean;
  showGuides: boolean;
  autoSaveEnabled: boolean;
  autoSaveIntervalSec: number;
  defaultExportScale: 1 | 2 | 3;
}

export interface DesignTemplate {
  id: string;
  name: string;
  category: string;
  formatId: FormatPresetId;
  width: number;
  height: number;
  background: ArtboardBackground;
  elements: DesignElement[];
  previewAccent: string;
}

export interface ColorPalettePreset {
  id: string;
  name: string;
  mood: string;
  colors: string[];
  gradient: {
    from: string;
    via?: string;
    to: string;
    angle: number;
  };
}

export interface AiIdeaItem {
  title: string;
  concept: string;
  visualDirection: string;
  layoutTips: string[];
}

export interface AiPaletteItem {
  name: string;
  mood: string;
  colors: string[];
  roles: string[];
  gradientFrom: string;
  gradientTo: string;
}

export interface AiCopyItem {
  headline: string;
  subheadline: string;
  cta: string;
  tone: string;
}

export interface AiGeneratedTemplate {
  name: string;
  background: ArtboardBackground;
  elements: DesignElement[];
}

export type StudioSection =
  | 'home'
  | 'create'
  | 'templates'
  | 'projects'
  | 'palettes'
  | 'typography'
  | 'assets'
  | 'export'
  | 'settings'
  | 'editor';
