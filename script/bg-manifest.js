/**
 * Single Source of Truth for AI-Generated Background Video Clips.
 * Missing files are detected at runtime and silently skipped (CSS aurora fallback).
 */
export const BG_MANIFEST = [
  {
    id: 'hero',
    section: '#home',
    file: 'hero',
    flip: true,
    overlay: 'left-dark',
    brightness: 0.75,
    position: 'right bottom',
  },
  {
    id: 'sparc-costly',
    section: '#sparc',
    file: 'sparc-costly',
    stage: 1,
    overlay: 'even',
    brightness: 0.75,
    amber: true,
  },
  {
    id: 'sparc-cache',
    section: '#sparc',
    file: 'sparc-cache',
    stage: 2,
    overlay: 'even',
    brightness: 0.75,
  },
  {
    id: 'sparc-efficient',
    section: '#sparc',
    file: 'sparc-efficient',
    stage: 3,
    overlay: 'even',
    brightness: 0.75,
  },
  {
    id: 'publications',
    section: '#publications',
    file: 'publications',
    overlay: 'heavy',
    brightness: 0.45,
  },
  {
    id: 'projects',
    section: '#portfolio',
    file: 'projects',
    overlay: 'medium',
    brightness: 0.55,
  },
  {
    id: 'profile',
    section: '#qualification',
    file: 'profile',
    overlay: 'heavy',
    brightness: 0.45,
  },
  {
    id: 'contact',
    section: '#reach',
    file: 'contact',
    overlay: 'medium',
    brightness: 0.55,
  },
  {
    id: 'dim',
    section: '#peer-review',
    file: 'dim',
    overlay: 'heavy',
    brightness: 0.4,
    fallbackFor: ['publications', 'profile', 'projects', 'contact'],
  },
];
