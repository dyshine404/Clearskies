import type { CSSProperties } from 'react';

const P: Record<string, string> = {
  home: 'M3 11.5 12 4l9 7.5M5.5 10v9.5h13V10M10 19.5v-5h4v5',
  learn: 'M4 5.5c2.5-1 5.5-1 8 .7 2.5-1.7 5.5-1.7 8-.700V18c-2.5-1-5.5-1-8 .700-2.5-1.7-5.5-1.7-8-.700zM12 6.200v12.5',
  practice: 'M12 3a9 9 0 1 0 9 9M12 8a4 4 0 1 0 4 4M12 12l8-8M17 4h3v3',
  tools: 'M14.5 6.500a4 4 0 0 0 5 5L11 20a2.1 2.1 0 0 1-3-3l8.5-8.500a4 4 0 0 0-2-2zM8.5 18.500l-.01.01',
  me: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20c.800-3.5 3.8-5.5 7.5-5.500s6.7 2 7.5 5.5',
  flame: 'M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5.300 1.7 1.1 2.4 1.8 2.700C10.3 8 11 5.2 12 3z',
  snow: 'M12 3v18M4.2 7.500l15.6 9M19.8 7.500l-15.6 9M9.5 4.5 12 7l2.5-2.500M9.5 19.5 12 17l2.5 2.5',
  check: 'M5 12.5 10 17.5 19 7',
  x: 'M6 6l12 12M18 6 6 18',
  right: 'M9 5l7 7-7 7',
  left: 'M15 5l-7 7 7 7',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7.500V12l3 2',
  bolt: 'M13 3 5 13.500h6L10 21l8-10.500h-6z',
  gauge: 'M4 16a8 8 0 1 1 16 0M12 16l4-5.500M12 16.01v0',
  wind: 'M3 9h10.500a2.5 2.5 0 1 0-2.5-2.500M3 13h15a2.5 2.5 0 1 1-2.5 2.500M3 17h6',
  drop: 'M12 3.500c3 4 6 7 6 10.500a6 6 0 0 1-12 0c0-3.5 3-6.5 6-10.500z',
  shield: 'M12 3.5 5 6v6c0 4.5 3 7.5 7 8.5 4-1 7-4 7-8.500V6zM9 12l2.2 2.200L15.2 10',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.700l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.700l1-1',
  star: 'M12 3.500l2.6 5.4 5.9.800-4.3 4.1 1 5.900L12 16.9 6.8 19.700l1-5.900L3.5 9.700l5.9-.800z',
  repeat: 'M4 12a8 8 0 0 1 13.7-5.700L20 8.500M20 4v4.500h-4.500M20 12a8 8 0 0 1-13.7 5.700L4 15.500M4 20v-4.500h4.5',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l4.5 4.5',
  layers: 'M12 3.5 3.5 8 12 12.5 20.5 8zM3.5 12 12 16.5 20.5 12M3.5 16 12 20.5 20.5 16',
  award: 'M12 14a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zM8.5 13 7 21l5-2.500L17 21l-1.5-8',
  music: 'M9 18V6l10-2v12M9 18a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0zM19 16a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0z',
  play: 'M7 5v14l12-7z',
  pause: 'M8 5v14M16 5v14',
  mute: 'M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5',
  sound: 'M4 9.500v5h3.500L12 18.500v-13L7.5 9.500zM15.5 9a4 4 0 0 1 0 6M18 6.500a7.5 7.5 0 0 1 0 11',
  thermo: 'M12 3.500a2 2 0 0 0-2 2v8.200a4 4 0 1 0 4 0V5.500a2 2 0 0 0-2-2zM12 9v8',
  fan: 'M12 12c0-4 1-7 3.5-7s3 3 .500 5M12 12c4 0 7 1 7 3.500s-3 3-5 .500M12 12c0 4-1 7-3.5 7s-3-3-.500-5M12 12c-4 0-7-1-7-3.500s3-3 5-.500',
  pipe: 'M4 8h9a4 4 0 0 1 4 4v8M4 12h9M13 20h8M2.5 6.500v7',
  calc: 'M6 3.500h12v17H6zM9 7.500h6M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01',
  lock: 'M7 11V8a5 5 0 0 1 10 0v3M5.5 11h13v9.500h-13z',
  spark: 'M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.500M15.5 15.5 18 18M18 6l-2.5 2.500M8.5 15.5 6 18',
  book: 'M5 4.500h11a3 3 0 0 1 3 3v12H8a3 3 0 0 1-3-3zM5 16.500a3 3 0 0 1 3-3h11',
};

export function Icon({ name, size = 22, style, stroke = 1.8 }: { name: string; size?: number; style?: CSSProperties; stroke?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke}
      strokeLinecap="round" strokeLinejoin="round" style={style} aria-hidden="true">
      <path d={P[name] || P.star} />
    </svg>
  );
}

const TAG_ICON: Record<string, string> = {
  safety: 'shield', heat: 'flame', pressure: 'gauge', cycle: 'repeat', tools: 'tools', 'superheat-subcool': 'thermo', electrical: 'bolt',
  components: 'layers', airflow: 'wind', refrigerants: 'drop', epa608: 'award', charging: 'gauge', evacuation: 'drop', brazing: 'flame',
  controls: 'bolt', 'heat-pumps': 'repeat', 'gas-heat': 'flame', diagnostics: 'search', psychrometrics: 'drop', motors: 'fan', ducts: 'wind',
  'commercial-refrigeration': 'snow', defrost: 'snow', a2l: 'drop', co2: 'drop', vrf: 'layers', commissioning: 'check', 'load-calc': 'calc', chillers: 'snow', compressors: 'repeat', rack: 'layers', rtu: 'wind', 'walk-ins': 'snow',
};
export const tagIcon = (tags: string[]) => TAG_ICON[tags[0]] || 'book';
