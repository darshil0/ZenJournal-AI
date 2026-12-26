import type { AccentTheme, FontPairing } from '../types';

export interface AccentThemeOption {
  id: AccentTheme;
  name: string;
  description: string;
  swatch: string;
}

export interface FontPairingOption {
  id: FontPairing;
  name: string;
  description: string;
  previewFont: string;
}

export const ACCENT_THEMES: AccentThemeOption[] = [
  { id: 'sage', name: 'Sage', description: 'Botanical green', swatch: '#059669' },
  { id: 'ocean', name: 'Ocean', description: 'Coastal blue', swatch: '#0284c7' },
  { id: 'lavender', name: 'Lavender', description: 'Twilight violet', swatch: '#7c3aed' },
  { id: 'terracotta', name: 'Terracotta', description: 'Warm rose', swatch: '#e11d48' },
  { id: 'amber', name: 'Amber', description: 'Golden warmth', swatch: '#d97706' },
  { id: 'slate', name: 'Ink', description: 'Minimal slate', swatch: '#475569' },
];

export const FONT_PAIRINGS: FontPairingOption[] = [
  {
    id: 'modern',
    name: 'Modern Sans',
    description: 'Clean Inter throughout',
    previewFont: '"Inter", ui-sans-serif, system-ui, sans-serif',
  },
  {
    id: 'editorial',
    name: 'Editorial Serif',
    description: 'Cormorant headings & editor',
    previewFont: '"Cormorant Garamond", Georgia, serif',
  },
  {
    id: 'literary',
    name: 'Classic Literary',
    description: 'Lora serif throughout',
    previewFont: '"Lora", Georgia, serif',
  },
  {
    id: 'mono',
    name: 'Studio Mono',
    description: 'Focused typewriter rhythm',
    previewFont: '"JetBrains Mono", ui-monospace, monospace',
  },
];
