import { ThemeId, ThemePreset } from '../types/audio';

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'amber-tube',
    name: 'Amber Tube',
    subtitle: 'Warm Obsidian & Gold',
    colors: {
      bg: '#161513',
      rail: '#141311',
      sheet: '#1C1A17',
      card: '#24211D',
      elevated: '#2C2823',
      border: '#2F2B25',
      borderLight: '#3D372F',
      cream: '#F3EFEA',
      muted: '#A69E92',
      dim: '#756E64',
      gold: '#D4A359',
      goldHover: '#E2B46B',
      onAccent: '#161513',
      emerald: '#4E9F76',
      coral: '#E07A5F',
    },
  },
  {
    id: 'midnight-oled',
    name: 'Midnight OLED',
    subtitle: 'True AMOLED Black',
    colors: {
      bg: '#050507',
      rail: '#08080B',
      sheet: '#0E0F14',
      card: '#121318',
      elevated: '#1B1D24',
      border: '#232630',
      borderLight: '#313644',
      cream: '#F4F6FA',
      muted: '#9CA3B4',
      dim: '#6B7280',
      gold: '#60A5FA',
      goldHover: '#93C5FD',
      onAccent: '#070B14',
      emerald: '#34D399',
      coral: '#F87171',
    },
  },
  {
    id: 'mcintosh-glass',
    name: 'McIntosh Glass',
    subtitle: 'Onyx & Meter Cyan',
    colors: {
      bg: '#0B1014',
      rail: '#090D11',
      sheet: '#10171D',
      card: '#141D24',
      elevated: '#1B2730',
      border: '#22313D',
      borderLight: '#2F4352',
      cream: '#ECF4F8',
      muted: '#8FA6B5',
      dim: '#607685',
      gold: '#38BDF8',
      goldHover: '#7DD3FC',
      onAccent: '#07131A',
      emerald: '#2DD4BF',
      coral: '#FB7185',
    },
  },
  {
    id: 'walkman-copper',
    name: 'Walkman Copper',
    subtitle: 'Milled Bronze & Sand',
    colors: {
      bg: '#181311',
      rail: '#14100E',
      sheet: '#201916',
      card: '#271F1B',
      elevated: '#312722',
      border: '#3A2E28',
      borderLight: '#4C3D35',
      cream: '#F6EDE6',
      muted: '#B5A296',
      dim: '#827167',
      gold: '#DF7D4A',
      goldHover: '#EE9566',
      onAccent: '#18110D',
      emerald: '#55A87E',
      coral: '#E86A5D',
    },
  },
  {
    id: 'studio-slate',
    name: 'Studio Slate',
    subtitle: 'Cool Graphite & Cobalt',
    colors: {
      bg: '#14171D',
      rail: '#111419',
      sheet: '#1B1F27',
      card: '#212630',
      elevated: '#2A303D',
      border: '#303746',
      borderLight: '#40495C',
      cream: '#EFF2F7',
      muted: '#9CA6B8',
      dim: '#6E788C',
      gold: '#7B96FF',
      goldHover: '#9BB0FF',
      onAccent: '#0D1326',
      emerald: '#45B887',
      coral: '#F07178',
    },
  },
  {
    id: 'racing-green',
    name: 'British Green',
    subtitle: 'Deep Forest & Brass',
    colors: {
      bg: '#0E1612',
      rail: '#0B120F',
      sheet: '#141F19',
      card: '#19261F',
      elevated: '#213128',
      border: '#273A30',
      borderLight: '#354E41',
      cream: '#EFF4F0',
      muted: '#99ADA0',
      dim: '#6B7F72',
      gold: '#D8AD58',
      goldHover: '#E7C074',
      onAccent: '#14120A',
      emerald: '#59B886',
      coral: '#E07A5F',
    },
  },
  {
    id: 'burgundy-vinyl',
    name: 'Burgundy Vinyl',
    subtitle: 'Bordeaux & Rose Gold',
    colors: {
      bg: '#1B1114',
      rail: '#170E11',
      sheet: '#24171B',
      card: '#2B1B20',
      elevated: '#362228',
      border: '#422931',
      borderLight: '#563640',
      cream: '#F7ECEE',
      muted: '#BBA3AA',
      dim: '#877077',
      gold: '#E5989B',
      goldHover: '#F0B2B4',
      onAccent: '#1E1013',
      emerald: '#5CB388',
      coral: '#F28482',
    },
  },
  {
    id: 'tokyo-sakura',
    name: 'Tokyo Night',
    subtitle: 'Indigo & Sakura Pink',
    colors: {
      bg: '#15131E',
      rail: '#12101A',
      sheet: '#1C1928',
      card: '#221F30',
      elevated: '#2B273C',
      border: '#342F48',
      borderLight: '#453F60',
      cream: '#F2EFF8',
      muted: '#A69FC0',
      dim: '#766F91',
      gold: '#F472B6',
      goldHover: '#F9A8D4',
      onAccent: '#1E0D17',
      emerald: '#34D399',
      coral: '#FB7185',
    },
  },
  {
    id: 'nordic-moss',
    name: 'Nordic Moss',
    subtitle: 'Olive Charcoal & Sage',
    colors: {
      bg: '#141714',
      rail: '#111411',
      sheet: '#1B1F1B',
      card: '#212621',
      elevated: '#2A302A',
      border: '#313831',
      borderLight: '#424B42',
      cream: '#F0F3EE',
      muted: '#A1ABA0',
      dim: '#717B70',
      gold: '#84C08A',
      goldHover: '#A3D3A8',
      onAccent: '#0E170F',
      emerald: '#63B884',
      coral: '#E07A5F',
    },
  },
  {
    id: 'monochrome-ref',
    name: 'Monochrome Ref',
    subtitle: 'Matte Graphite & Ivory',
    colors: {
      bg: '#121212',
      rail: '#0E0E0E',
      sheet: '#181818',
      card: '#1E1E1E',
      elevated: '#282828',
      border: '#2E2E2E',
      borderLight: '#404040',
      cream: '#FAFAFA',
      muted: '#A3A3A3',
      dim: '#737373',
      gold: '#F5F5F5',
      goldHover: '#D4D4D4',
      onAccent: '#121212',
      emerald: '#4ADE80',
      coral: '#F87171',
    },
  },
  {
    id: 'warm-paper',
    name: 'Warm Paper',
    subtitle: 'Daylight Cream & Amber',
    isLight: true,
    colors: {
      bg: '#F6F2EA',
      rail: '#EFE9DD',
      sheet: '#FBF8F3',
      card: '#ECE5D8',
      elevated: '#E3DACB',
      border: '#D8CEBD',
      borderLight: '#C5B9A5',
      cream: '#1C1814',
      muted: '#5C5449',
      dim: '#857B6E',
      gold: '#B0741E',
      goldHover: '#966115',
      onAccent: '#FFFDF9',
      emerald: '#1E7A50',
      coral: '#C94D38',
    },
  },
  {
    id: 'silver-studio',
    name: 'Silver Studio',
    subtitle: 'Daylight Aluminum & Blue',
    isLight: true,
    colors: {
      bg: '#F1F4F8',
      rail: '#E7ECF2',
      sheet: '#F9FBFD',
      card: '#E3E8F0',
      elevated: '#D8DFEA',
      border: '#CBD4E1',
      borderLight: '#B4C0D2',
      cream: '#121721',
      muted: '#4B5668',
      dim: '#727F94',
      gold: '#2563EB',
      goldHover: '#1D4ED8',
      onAccent: '#FFFFFF',
      emerald: '#15803D',
      coral: '#DC2626',
    },
  },
];

export function getThemeById(id: ThemeId): ThemePreset {
  return THEME_PRESETS.find((t) => t.id === id) || THEME_PRESETS[0];
}

export function applyThemeToDocument(themeId: ThemeId, customAccent?: string) {
  if (typeof document === 'undefined') return;
  const preset = getThemeById(themeId);
  const root = document.documentElement;
  const c = preset.colors;

  root.classList.toggle('dark', !preset.isLight);
  root.style.setProperty('--color-notora-bg', c.bg);
  root.style.setProperty('--color-notora-rail', c.rail);
  root.style.setProperty('--color-notora-sheet', c.sheet);
  root.style.setProperty('--color-notora-card', c.card);
  root.style.setProperty('--color-notora-elevated', c.elevated);
  root.style.setProperty('--color-notora-border', c.border);
  root.style.setProperty('--color-notora-border-light', c.borderLight);
  root.style.setProperty('--color-notora-cream', c.cream);
  root.style.setProperty('--color-notora-muted', c.muted);
  root.style.setProperty('--color-notora-dim', c.dim);
  root.style.setProperty('--color-notora-gold', customAccent || c.gold);
  root.style.setProperty('--color-notora-gold-hover', customAccent || c.goldHover);
  root.style.setProperty('--color-notora-on-accent', c.onAccent);
  root.style.setProperty('--color-notora-emerald', c.emerald);
  root.style.setProperty('--color-notora-coral', c.coral);

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', c.bg);
  }
}
