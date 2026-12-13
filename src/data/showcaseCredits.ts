export interface FilmCreditItem {
  id: string;
  index: string;
  title: string;
  year: string;
  format: 'Feature Film' | 'Episodic Series' | 'Limited Series' | 'Global Commercial';
  role: string;
  studio: string;
  shotsInfo: string;
  previewImage?: string;
  previewGradient: string;
}

export interface ShowcaseVideoItem {
  id: string;
  index: string;
  title: string;
  category: string;
  role: string;
  year?: string;
  duration?: string;
  posterSrc?: string;
  videoSrc?: string;
  youtubeEmbedUrl?: string;
  previewGradient?: string;
}

/**
 * Editable Film & TV Credits filmography list.
 * Each credit references its local poster thumbnail in `previewImage`,
 * with `previewGradient` as a volumetric obsidian-emerald fallback.
 */
export const FILM_CREDITS_LIST: FilmCreditItem[] = [
  {
    id: 'insidious-out-of-the-further',
    index: '01',
    title: 'Insidious: Out of the Further',
    year: '2026',
    format: 'Feature Film',
    role: 'Visual Effects · Compositing',
    studio: 'Blumhouse · Sony Pictures',
    shotsInfo:
      'Supernatural atmosphere design, volumetric fog & Further realm extensions, creature integration, and theatrical compositing.',
    previewImage: '/assets/aistudio/Insidious-out-of-the-further-poster_ed7652b6.png',
    previewGradient:
      'radial-gradient(118% 95% at 30% 22%, rgba(28, 106, 98, 0.46) 0%, rgba(8, 32, 30, 0.8) 50%, rgba(3, 12, 8, 0.98) 100%)',
  },
  {
    id: 'borderlands',
    index: '02',
    title: 'Borderlands',
    year: '2024',
    format: 'Feature Film',
    role: 'Visual Effects · Compositing',
    studio: 'Lionsgate',
    shotsInfo:
      'Wasteland set extensions, atmospheric dust integration, CG vehicle passes, and theatrical final compositing.',
    previewImage: '/assets/aistudio/boarderlands_ce0184aa.webp',
    previewGradient:
      'radial-gradient(120% 95% at 22% 18%, rgba(44, 128, 92, 0.42) 0%, rgba(12, 44, 32, 0.72) 45%, rgba(3, 12, 8, 0.98) 100%)',
  },
  {
    id: 'ripley',
    index: '03',
    title: 'Ripley',
    year: '2024',
    format: 'Limited Series',
    role: 'Visual Effects · Compositing',
    studio: 'Netflix',
    shotsInfo:
      'High-contrast monochrome period restorations, architectural set extensions, and precision grain matching.',
    previewImage: '/assets/aistudio/ripley_db104972.webp',
    previewGradient:
      'radial-gradient(118% 92% at 50% 15%, rgba(92, 146, 120, 0.32) 0%, rgba(14, 34, 27, 0.78) 52%, rgba(3, 12, 8, 0.98) 100%)',
  },
  {
    id: 'fighter',
    index: '04',
    title: 'Fighter',
    year: '2024',
    format: 'Feature Film',
    role: 'Visual Effects · Compositing',
    studio: 'Viacom18 · Netflix',
    shotsInfo:
      'High-altitude volumetric cloudscapes, jet trails, cockpit reflections, and dynamic aerial battle compositing.',
    previewImage: '/assets/aistudio/fighter_83476efd.jpg',
    previewGradient:
      'radial-gradient(120% 95% at 72% 20%, rgba(52, 134, 108, 0.42) 0%, rgba(12, 42, 34, 0.76) 48%, rgba(3, 12, 8, 0.98) 100%)',
  },
  {
    id: 'beacon-23',
    index: '05',
    title: 'Beacon 23',
    year: '2023',
    format: 'Episodic Series',
    role: 'Visual Effects · Compositing',
    studio: 'MGM+',
    shotsInfo:
      'Orbital beacon exteriors, holographic UI composites, nebular backdrops, and subtle optical lens flares.',
    previewImage: '/assets/aistudio/beacon23website_b87f2546.jpg',
    previewGradient:
      'radial-gradient(110% 95% at 24% 72%, rgba(42, 126, 112, 0.42) 0%, rgba(10, 38, 32, 0.78) 52%, rgba(3, 12, 8, 0.98) 100%)',
  },
  {
    id: 'scream-vi',
    index: '06',
    title: 'Scream VI',
    year: '2023',
    format: 'Feature Film',
    role: 'Visual Effects · Compositing',
    studio: 'Paramount Pictures',
    shotsInfo:
      'New York skyline extensions, subway & alleyway atmospheric enhancement, and practical-to-CG shot finishing.',
    previewImage: '/assets/aistudio/screamvi_b5792be4.jpg',
    previewGradient:
      'radial-gradient(115% 95% at 80% 30%, rgba(32, 98, 76, 0.46) 0%, rgba(10, 32, 24, 0.8) 50%, rgba(3, 12, 8, 0.98) 100%)',
  },
  {
    id: 'joe-pickett',
    index: '07',
    title: 'Joe Pickett',
    year: '2023',
    format: 'Episodic Series',
    role: 'Visual Effects · Compositing',
    studio: 'Paramount+',
    shotsInfo:
      'Wyoming wilderness extensions, seasonal weather continuity, sky replacements, and photorealistic plate work.',
    previewImage: '/assets/aistudio/joepickett_29a4cb92.jpg',
    previewGradient:
      'radial-gradient(116% 96% at 64% 70%, rgba(38, 114, 82, 0.42) 0%, rgba(9, 36, 26, 0.78) 52%, rgba(3, 12, 8, 0.98) 100%)',
  },
  {
    id: 'titans',
    index: '08',
    title: 'Titans',
    year: '2022',
    format: 'Episodic Series',
    role: 'Visual Effects · Compositing',
    studio: 'DC · HBO Max',
    shotsInfo:
      'Nocturnal city extensions, energy FX integration, hero plate cleanups, and multi-pass lighting continuity.',
    previewImage: '/assets/aistudio/titans-season-4_b38b5fde.jpg',
    previewGradient:
      'radial-gradient(110% 90% at 78% 22%, rgba(36, 114, 102, 0.44) 0%, rgba(9, 36, 32, 0.74) 48%, rgba(3, 12, 8, 0.98) 100%)',
  },
  {
    id: 'the-offer',
    index: '09',
    title: 'The Offer',
    year: '2022',
    format: 'Limited Series',
    role: 'Visual Effects · Compositing',
    studio: 'Paramount+',
    shotsInfo:
      '1970s Los Angeles & New York period set extensions, backlot sky replacements, and seamless invisible compositing.',
    previewImage: '/assets/aistudio/the_offer_season_1_c2ed73a5.webp',
    previewGradient:
      'radial-gradient(115% 100% at 32% 28%, rgba(56, 118, 86, 0.38) 0%, rgba(15, 42, 30, 0.76) 50%, rgba(3, 12, 8, 0.98) 100%)',
  },
  {
    id: 'halo-season-one',
    index: '10',
    title: 'Halo — Season One',
    year: '2022',
    format: 'Episodic Series',
    role: 'Visual Effects · Compositing',
    studio: 'Paramount+',
    shotsInfo:
      'Off-world planetary environments, volumetric atmosphere layers, armor integration, and deep-space lighting.',
    previewImage: '/assets/aistudio/halo_1_ee1e9da9.jpg',
    previewGradient:
      'radial-gradient(125% 90% at 70% 18%, rgba(48, 138, 106, 0.44) 0%, rgba(11, 44, 35, 0.74) 48%, rgba(3, 12, 8, 0.98) 100%)',
  },
  {
    id: 'from',
    index: '11',
    title: 'From',
    year: '2022',
    format: 'Episodic Series',
    role: 'Visual Effects · Compositing',
    studio: 'EPIX · MGM+',
    shotsInfo:
      'Nocturnal forest fog, eerie town perimeter extensions, day-for-night look development, and creature compositing.',
    previewImage: '/assets/aistudio/fromwebsite_34ba4e03.jpg',
    previewGradient:
      'radial-gradient(110% 95% at 20% 25%, rgba(28, 108, 82, 0.48) 0%, rgba(8, 34, 26, 0.78) 50%, rgba(3, 12, 8, 0.98) 100%)',
  },
  {
    id: 'a-christmas-story-christmas',
    index: '12',
    title: 'A Christmas Story Christmas',
    year: '2022',
    format: 'Feature Film',
    role: 'Visual Effects · Compositing',
    studio: 'HBO Max',
    shotsInfo:
      'Winter neighborhood set extensions, atmospheric snowfall layers, period signage work, and warm lighting comps.',
    previewImage: '/assets/aistudio/a-christmas-story-christmas_82422a93.jpg',
    previewGradient:
      'radial-gradient(115% 95% at 28% 24%, rgba(62, 132, 98, 0.38) 0%, rgba(14, 42, 30, 0.76) 50%, rgba(3, 12, 8, 0.98) 100%)',
  },
  {
    id: 'motherland-fort-salem',
    index: '13',
    title: 'Motherland: Fort Salem',
    year: '2021',
    format: 'Episodic Series',
    role: 'Visual Effects · Compositing',
    studio: 'Freeform',
    shotsInfo:
      'Atmospheric storm simulations, sonic wave distortions, matte painting extensions, and final compositing.',
    previewImage: '/assets/aistudio/motherland_seaons2_f7a36d25.webp',
    previewGradient:
      'radial-gradient(112% 94% at 35% 22%, rgba(44, 118, 90, 0.44) 0%, rgba(11, 36, 28, 0.78) 52%, rgba(3, 12, 8, 0.98) 100%)',
  },
  {
    id: 'el-candidato',
    index: '14',
    title: 'El Candidato',
    year: '2020',
    format: 'Episodic Series',
    role: 'Visual Effects · Compositing',
    studio: 'Amazon Prime Video',
    shotsInfo:
      'Mexico City skyline extensions, tactical action plate enhancements, invisible cleanups, and final compositing.',
    previewImage: '/assets/aistudio/elcandidato_dbcca62b.png',
    previewGradient:
      'radial-gradient(114% 94% at 30% 24%, rgba(46, 116, 86, 0.4) 0%, rgba(11, 36, 26, 0.78) 52%, rgba(3, 12, 8, 0.98) 100%)',
  },
  {
    id: 'aqui-en-la-tierra',
    index: '15',
    title: 'Aquí en la Tierra',
    year: '2018',
    format: 'Episodic Series',
    role: 'Visual Effects · Compositing',
    studio: 'FOX Premium',
    shotsInfo:
      'Architectural environment extensions, atmospheric day-for-night comps, and seamless invisible VFX finishing.',
    previewImage: '/assets/aistudio/aquienlatierrawebsite_80111395.jpg',
    previewGradient:
      'radial-gradient(116% 96% at 68% 26%, rgba(52, 122, 92, 0.38) 0%, rgba(12, 38, 28, 0.78) 52%, rgba(3, 12, 8, 0.98) 100%)',
  },
  {
    id: 'un-extrano-enemigo',
    index: '16',
    title: 'Un Extraño Enemigo',
    year: '2018',
    format: 'Episodic Series',
    role: 'Visual Effects · Compositing',
    studio: 'Amazon Original',
    shotsInfo:
      '1968 Mexico City historical set extensions, crowd augmentation, period signage cleanup, and atmospheric compositing.',
    previewImage: '/assets/aistudio/extranoenemigowebsite_24fb7695.jpg',
    previewGradient:
      'radial-gradient(118% 92% at 24% 30%, rgba(40, 108, 80, 0.44) 0%, rgba(10, 34, 24, 0.8) 52%, rgba(3, 12, 8, 0.98) 100%)',
  },
];

/**
 * Motion & Video Showcase reels.
 * Ready to receive uploaded video clips (`videoSrc`), posters (`posterSrc`), or embeds (`youtubeEmbedUrl`).
 */
export const SHOWCASE_VIDEOS: ShowcaseVideoItem[] = [
  {
    id: 'dunkin-good-will-dunkin-2026',
    index: '01',
    title: "Dunkin' — Good Will Dunkin' (Super Bowl 2026)",
    category: "Dunkin' · Commercial",
    role: 'Compositor',
    posterSrc: 'https://i.ytimg.com/vi/RCr6uVGZOUc/hqdefault.jpg',
    youtubeEmbedUrl:
      'https://www.youtube.com/embed/RCr6uVGZOUc?autoplay=1&rel=0&modestbranding=1&color=white',
    previewGradient:
      'radial-gradient(116% 94% at 62% 24%, rgba(44, 126, 94, 0.42) 0%, rgba(11, 38, 28, 0.8) 52%, rgba(3, 12, 8, 0.98) 100%)',
  },
  {
    id: 'amd-advancing-ai-2026',
    index: '02',
    title: 'AMD Advancing AI 2026 | Opening Video',
    category: 'AMD · Commercial',
    role: 'Compositor / AI Artist · Hybrid VFX + AI',
    posterSrc: 'https://i.ytimg.com/vi/YgOgBju_nfs/hqdefault.jpg',
    youtubeEmbedUrl:
      'https://www.youtube.com/embed/YgOgBju_nfs?autoplay=1&rel=0&modestbranding=1&color=white',
    previewGradient:
      'radial-gradient(115% 95% at 74% 22%, rgba(44, 128, 96, 0.4) 0%, rgba(11, 38, 30, 0.78) 52%, rgba(3, 12, 8, 0.98) 100%)',
  },
  {
    id: 'netflix-playground-trailer',
    index: '03',
    title: 'Netflix Playground | Official Trailer',
    category: 'Netflix · Commercial',
    role: 'Compositor / AI Artist · Hybrid VFX + AI',
    posterSrc: 'https://i.ytimg.com/vi/Va83MtpbUto/hqdefault.jpg',
    youtubeEmbedUrl:
      'https://www.youtube.com/embed/Va83MtpbUto?autoplay=1&rel=0&modestbranding=1&color=white',
    previewGradient:
      'radial-gradient(112% 96% at 32% 72%, rgba(32, 112, 92, 0.42) 0%, rgba(9, 34, 26, 0.8) 52%, rgba(3, 12, 8, 0.98) 100%)',
  },
  {
    id: 'etrade-elevate-trading',
    index: '04',
    title: 'Elevate your trading with E*TRADE',
    category: 'E*TRADE · Commercial',
    role: 'Visual Effects · Compositing',
    posterSrc: 'https://i.ytimg.com/vi/Ju_ZucYGFVQ/hqdefault.jpg',
    youtubeEmbedUrl:
      'https://www.youtube.com/embed/Ju_ZucYGFVQ?autoplay=1&rel=0&modestbranding=1&color=white',
    previewGradient:
      'radial-gradient(118% 95% at 24% 24%, rgba(36, 120, 94, 0.44) 0%, rgba(10, 38, 28, 0.78) 52%, rgba(3, 12, 8, 0.98) 100%)',
  },
  {
    id: 'predator-commercial-yt',
    index: '05',
    title: 'Predator — Commercial',
    category: 'Predator · Commercial',
    role: 'VFX Creative Director, On-Set Supervisor & VFX Generalist',
    posterSrc: 'https://i.ytimg.com/vi/J6Bp6U5z8Xw/hqdefault.jpg',
    youtubeEmbedUrl:
      'https://www.youtube.com/embed/J6Bp6U5z8Xw?autoplay=1&rel=0&modestbranding=1&color=white',
    previewGradient:
      'radial-gradient(116% 94% at 70% 24%, rgba(40, 122, 92, 0.42) 0%, rgba(10, 36, 26, 0.8) 52%, rgba(3, 12, 8, 0.98) 100%)',
  },
  {
    id: 'fooh-ad-unreal-commercial',
    index: '06',
    title: 'FOOH Ad — Unreal Engine',
    category: 'FOOH · Commercial',
    role: 'VFX Creative Director · Unreal Engine & Compositing',
    posterSrc: 'https://i.ytimg.com/vi/uHd9kekKjTk/hqdefault.jpg',
    youtubeEmbedUrl:
      'https://www.youtube.com/embed/uHd9kekKjTk?autoplay=1&rel=0&modestbranding=1&color=white',
    previewGradient:
      'radial-gradient(118% 96% at 30% 68%, rgba(44, 128, 98, 0.42) 0%, rgba(11, 38, 28, 0.8) 52%, rgba(3, 12, 8, 0.98) 100%)',
  },
  {
    id: 'last-signal-dystopian-teaser-rd',
    index: '07',
    title: 'Last Signal — Dystopian Sci-Fi Teaser + VFX Breakdown',
    category: 'R&D',
    role: 'Creative Director, On-Set VFX Supervisor & VFX Generalist',
    posterSrc: 'https://i.ytimg.com/vi/KRkrLc-Ncpc/hqdefault.jpg',
    youtubeEmbedUrl:
      'https://www.youtube.com/embed/KRkrLc-Ncpc?autoplay=1&rel=0&modestbranding=1&color=white',
    previewGradient:
      'radial-gradient(120% 94% at 64% 68%, rgba(34, 116, 90, 0.44) 0%, rgba(9, 34, 26, 0.8) 52%, rgba(3, 12, 8, 0.98) 100%)',
  },
  {
    id: 'oblivion-unreal-rd',
    index: '08',
    title: "Oblivion — Drone's Shot R&D",
    category: 'R&D',
    role: 'Full CG Shot Reconstruction · Unreal Engine & Compositing',
    posterSrc: 'https://i.ytimg.com/vi/552T7ndf0sg/hqdefault.jpg',
    youtubeEmbedUrl:
      'https://www.youtube.com/embed/552T7ndf0sg?autoplay=1&rel=0&modestbranding=1&color=white',
    previewGradient:
      'radial-gradient(118% 94% at 68% 24%, rgba(42, 124, 108, 0.42) 0%, rgba(10, 36, 30, 0.8) 52%, rgba(3, 12, 8, 0.98) 100%)',
  },
  {
    id: '2100-scifi-cinematic-rd',
    index: '09',
    title: '2100 — Post-Apocalyptic Sci-Fi Cinematic',
    category: 'R&D',
    role: 'Full CG Cinematic · Unreal Engine, Environment & Compositing',
    posterSrc: 'https://i.ytimg.com/vi/_ahuomGBIrQ/hqdefault.jpg',
    youtubeEmbedUrl:
      'https://www.youtube.com/embed/_ahuomGBIrQ?autoplay=1&rel=0&modestbranding=1&color=white',
    previewGradient:
      'radial-gradient(118% 96% at 28% 30%, rgba(46, 124, 94, 0.4) 0%, rgba(11, 36, 26, 0.8) 52%, rgba(3, 12, 8, 0.98) 100%)',
  },
  {
    id: 'mclaren-765-automotive-rd',
    index: '10',
    title: 'McLaren 765 — Automotive Campaign',
    category: 'R&D',
    role: 'VFX Creative Director · Layout, LookDev, Lighting & Compositing',
    posterSrc: 'https://i.ytimg.com/vi/4V_4C0yjAdQ/hqdefault.jpg',
    youtubeEmbedUrl:
      'https://www.youtube.com/embed/4V_4C0yjAdQ?autoplay=1&rel=0&modestbranding=1&color=white',
    previewGradient:
      'radial-gradient(116% 96% at 26% 68%, rgba(48, 130, 98, 0.4) 0%, rgba(11, 38, 28, 0.8) 52%, rgba(3, 12, 8, 0.98) 100%)',
  },
  {
    id: 'escape-ue5-cinematic-rd',
    index: '11',
    title: 'ESCAPE — Unreal Engine 5 Cinematic',
    category: 'R&D',
    role: 'Real-Time Cinematic · Unreal Engine 5, Lighting & Compositing',
    posterSrc: 'https://i.ytimg.com/vi/zZD7F0ILTNg/hqdefault.jpg',
    youtubeEmbedUrl:
      'https://www.youtube.com/embed/zZD7F0ILTNg?autoplay=1&rel=0&modestbranding=1&color=white',
    previewGradient:
      'radial-gradient(116% 94% at 72% 24%, rgba(38, 122, 98, 0.42) 0%, rgba(10, 36, 28, 0.8) 52%, rgba(3, 12, 8, 0.98) 100%)',
  },
];
