import vfxAetherDrift from '../assets/images/vfx_aether_drift_1796846108733.jpg';

export type ProjectCategory =
  | 'Compositing'
  | 'Environment'
  | 'Lighting'
  | 'AI Workflows';

export interface ShowcaseProject {
  id: string;
  title: string;
  categories: ProjectCategory[];
  /** Optional custom role/workflow subtitle displayed in place of category tags. */
  roleLine?: string;
  format: string;
  year: string;
  duration: string;
  poster?: string;
  /** Optional direct URL to a hosted .mp4 file. When omitted, an H.264 breakdown .mp4 is synthesized on demand. */
  videoUrl?: string;
  breakdown: string;
  accentHex: string;
}

export const SHOWCASE_PROJECTS: ShowcaseProject[] = [
  {
    id: 'netflix-playground',
    title: 'Netflix Playground',
    categories: ['Compositing', 'AI Workflows'],
    roleLine: 'Compositor / AI Artist - Hybrid workflow traditional VFX + AI',
    format: 'Netflix Commercial',
    year: '2025',
    duration: '0:04',
    videoUrl: '/assets/aistudio/netflix_shots_1ebb2192.mp4',
    breakdown:
      'Visual effects were produced by PSYOP, who hired me as part of their compositing team for this campaign. I am only showcasing the final published version of the project as released.',
    accentHex: '#84c9a0',
  },
  {
    id: 'amd-commercial',
    title: 'AMD',
    categories: ['Compositing', 'AI Workflows'],
    roleLine: 'Compositor / AI Artist - Hybrid workflow traditional VFX + AI',
    format: 'AMD Commercial',
    year: '2025',
    duration: '0:02',
    videoUrl: '/assets/aistudio/amd_shot_a54f043d.mp4',
    breakdown:
      'Visual effects were produced by PSYOP, who hired me as part of their compositing team for this campaign. I am only showcasing the final published version of the project.',
    accentHex: '#b9eed0',
  },
  {
    id: 'mclaren-automotive-rd',
    title: 'Automotive R&D',
    categories: ['Environment', 'Lighting', 'Compositing'],
    roleLine:
      'VFX Creative Director: Layout, Set Dressing, LookDev, Lighting, and Compositing',
    format: 'McLaren Automotive R&D',
    year: '2025',
    duration: '0:04',
    poster: vfxAetherDrift,
    breakdown: '',
    accentHex: '#7ad3b0',
  },
  {
    id: 'etrade-morgan-stanley',
    title: 'E*TRADE FROM MORGAN STANLEY',
    categories: ['Compositing'],
    roleLine: 'Compositor',
    format: 'E*TRADE FROM MORGAN STANLEY campaign',
    year: '2025',
    duration: '0:05',
    videoUrl: '/assets/aistudio/etrade_website_web.mp4',
    breakdown:
      'Visual effects were produced by PSYOP, who hired me as part of their compositing team for this campaign. I am only showcasing the final published version of the project.',
    accentHex: '#93dfba',
  },
  {
    id: 'predator-commercial',
    title: 'Predator',
    categories: ['Compositing', 'Environment', 'Lighting'],
    roleLine:
      'VFX Creative Director, On-Set Supervisor, and VFX Generalist Artist',
    format: 'Predator Commercial',
    year: '2025',
    duration: '0:06',
    videoUrl: '/assets/aistudio/predator_combined_web.mp4',
    breakdown: '',
    accentHex: '#7ec4a2',
  },
];
