/**
 * Single Source of Truth for AI-Generated Background Video Clips.
 * 1 dedicated video per section (7 sections, 0 unused clips).
 */
export const BG_MANIFEST = [
  {
    id: 'hero',
    section: '#home',
    file: 'hero',
    formats: ['mp4'],
    flip: true,
    overlay: 'left-dark',
    brightness: 0.55,
    position: 'right bottom',
  },
  {
    id: 'sparc-cache',
    section: '#sparc',
    file: 'sparc-cache',
    formats: ['mp4'],
    overlay: 'even',
    brightness: 0.55,
  },
  {
    id: 'publications',
    section: '#publications',
    file: 'publications',
    formats: ['mp4'],
    overlay: 'heavy',
    brightness: 0.36,
  },
  {
    id: 'peer-review',
    section: '#peer-review',
    file: 'peer-review',
    formats: ['mp4'],
    overlay: 'heavy',
    brightness: 0.36,
  },
  {
    id: 'projects',
    section: '#portfolio',
    file: 'projects',
    formats: ['mp4'],
    overlay: 'medium',
    brightness: 0.42,
  },
  {
    id: 'profile',
    section: '#qualification',
    file: 'profile',
    formats: ['mp4'],
    overlay: 'heavy',
    brightness: 0.36,
  },
  {
    id: 'contact',
    section: '#reach',
    file: 'contact',
    formats: ['mp4'],
    overlay: 'medium',
    brightness: 0.42,
  },
];
