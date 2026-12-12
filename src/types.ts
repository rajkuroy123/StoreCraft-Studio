export type StoreCategory = 'app_store' | 'play_store' | 'custom';

export interface ExportFormat {
  id: string;
  name: string;
  store: StoreCategory;
  width: number;
  height: number;
  badge: string;
  description: string;
  isLandscape?: boolean;
}

export type DeviceFrameType =
  | 'iphone_16_pro'
  | 'iphone_classic'
  | 'android_pixel'
  | 'ipad_pro'
  | 'frameless'
  | 'none';

export type DeviceFinish =
  | 'space_black'
  | 'natural_titanium'
  | 'silver'
  | 'gold'
  | 'white';

export type SlideLayout =
  | 'top_text'
  | 'bottom_text'
  | 'tilted_left'
  | 'tilted_right'
  | 'dual_overlap'
  | 'zoom_bleed'
  | 'feature_banner';

export type BackgroundType = 'solid' | 'linear' | 'radial' | 'aurora';

export type BackgroundPattern = 'none' | 'grid' | 'dots' | 'orbs' | 'diagonal';

export type BadgeIcon = 'star' | 'sparkles' | 'shield' | 'zap' | 'award' | 'check' | 'none';

export interface FloatingBadge {
  id: string;
  text: string;
  icon: BadgeIcon;
  x: number; // 0..100 percentage of canvas width
  y: number; // 0..100 percentage of canvas height
  style: 'glass' | 'solid' | 'outline';
  color: string;
  textColor: string;
}

export type MockScreenId =
  | 'fintech'
  | 'fitness'
  | 'ai_chat'
  | 'music'
  | 'analytics'
  | 'travel';

export interface SlideConfig {
  id: string;
  label: string;
  layout: SlideLayout;
  eyebrow: string;
  headline: string; // Supports *word* for accent color highlight
  subtitle: string;
  textAlign: 'left' | 'center' | 'right';
  fontFamily: string;
  headlineScale: number;
  textColor: string;
  accentColor: string;
  eyebrowBg: string;
  eyebrowColor: string;
  backgroundType: BackgroundType;
  bgColor1: string;
  bgColor2: string;
  bgColor3: string;
  bgAngle: number;
  pattern: BackgroundPattern;
  patternOpacity: number;
  deviceFrame: DeviceFrameType;
  deviceFinish: DeviceFinish;
  deviceScale: number;
  deviceOffsetX: number;
  deviceOffsetY: number;
  deviceRotation: number;
  deviceShadow: number;
  screenRadius: number;
  primaryImage: string | null;
  secondaryImage: string | null;
  mockScreen: MockScreenId;
  secondaryMockScreen: MockScreenId;
  imageFit: 'cover' | 'contain';
  badges: FloatingBadge[];
}

export interface ShowcaseTemplate {
  id: string;
  name: string;
  category: 'App Store' | 'Play Store' | 'Universal' | 'Feature Graphic';
  description: string;
  tags: string[];
  recommendedFormatId: string;
  panoramicBg: boolean;
  previewColors: [string, string, string];
  slides: Omit<SlideConfig, 'id'>[];
}

export interface AppListingMeta {
  name: string;
  developer: string;
  rating: string;
  reviewsCount: string;
  category: string;
  ageRating: string;
  priceLabel: string;
  tagline: string;
}

export interface MediaItem {
  id: string;
  name: string;
  dataUrl: string;
  width: number;
  height: number;
  addedAt: number;
}

export interface ProjectState {
  projectName: string;
  activeTemplateId: string;
  formatId: string;
  customWidth: number;
  customHeight: number;
  panoramicBg: boolean;
  slides: SlideConfig[];
  activeSlideId: string;
  appMeta: AppListingMeta;
  mediaLibrary?: MediaItem[];
}
