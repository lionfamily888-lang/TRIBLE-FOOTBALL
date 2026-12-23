import {
  CardTier,
  CompetitionId,
  CompetitionInfo,
  FormationId,
  LeagueId,
  LeagueInfo,
  PlayerCardInfo,
  TeamData,
} from './types';

export const LEAGUES: Record<LeagueId, LeagueInfo> = {
  laliga: {
    id: 'laliga',
    name: 'La Liga',
    arabicName: 'الدوري الإسباني',
    shortName: 'LAL',
    primaryHex: '#ff4b44',
    accentHex: '#ffd900',
    countryAr: 'إسبانيا',
  },
  epl: {
    id: 'epl',
    name: 'Premier League',
    arabicName: 'الدوري الإنجليزي',
    shortName: 'EPL',
    primaryHex: '#38003c',
    accentHex: '#00ff85',
    countryAr: 'إنجلترا',
  },
  egypt: {
    id: 'egypt',
    name: 'Egyptian League',
    arabicName: 'الدوري المصري',
    shortName: 'EGY',
    primaryHex: '#b91c1c',
    accentHex: '#ffd900',
    countryAr: 'مصر',
  },
  saudi: {
    id: 'saudi',
    name: 'Saudi Pro League',
    arabicName: 'دوري روشن السعودي',
    shortName: 'SPL',
    primaryHex: '#006c35',
    accentHex: '#ffd900',
    countryAr: 'السعودية',
  },
  seriea: {
    id: 'seriea',
    name: 'Serie A',
    arabicName: 'الدوري الإيطالي',
    shortName: 'SER',
    primaryHex: '#0072ce',
    accentHex: '#00e5ff',
    countryAr: 'إيطاليا',
  },
  bundesliga: {
    id: 'bundesliga',
    name: 'Bundesliga',
    arabicName: 'الدوري الألماني',
    shortName: 'BUN',
    primaryHex: '#d20515',
    accentHex: '#ffffff',
    countryAr: 'ألمانيا',
  },
  ligue1: {
    id: 'ligue1',
    name: 'Ligue 1',
    arabicName: 'الدوري الفرنسي',
    shortName: 'L1',
    primaryHex: '#091c3e',
    accentHex: '#00e5ff',
    countryAr: 'فرنسا',
  },
};

export const LEAGUE_ORDER: LeagueId[] = [
  'laliga',
  'epl',
  'egypt',
  'saudi',
  'seriea',
  'bundesliga',
  'ligue1',
];

export const COMPETITIONS: Record<CompetitionId, CompetitionInfo> = {
  friendly: {
    id: 'friendly',
    name: 'Friendly Match',
    arabicName: 'مباراة ودية',
    primaryHex: '#1532b8',
    accentHex: '#ffd900',
    leaguePool: LEAGUE_ORDER,
  },
  league: {
    id: 'league',
    name: 'League Season',
    arabicName: 'الدوري المحلي',
    primaryHex: '#0ea5e9',
    accentHex: '#ffd900',
    leaguePool: ['laliga'],
  },
  ucl: {
    id: 'ucl',
    name: 'UEFA Champions League',
    arabicName: 'دوري أبطال أوروبا',
    primaryHex: '#0b1e5b',
    accentHex: '#7dd3fc',
    leaguePool: ['laliga', 'epl', 'seriea', 'bundesliga', 'ligue1'],
  },
  caf: {
    id: 'caf',
    name: 'CAF Champions League',
    arabicName: 'دوري أبطال أفريقيا',
    primaryHex: '#14532d',
    accentHex: '#f59e0b',
    leaguePool: ['egypt'],
  },
  afc: {
    id: 'afc',
    name: 'AFC Champions League',
    arabicName: 'دوري أبطال آسيا',
    primaryHex: '#1e1b4b',
    accentHex: '#fbbf24',
    leaguePool: ['saudi'],
  },
};

// Formation anchor coordinates in normalized pitch ratio (-1..+1) for user side (attacking +X)
export const FORMATIONS: Record<
  FormationId,
  { label: string; positions: { pos: 'GK' | 'DF' | 'MF' | 'FW'; rx: number; rz: number }[] }
> = {
  '4-3-3': {
    label: '4-3-3 هجومي',
    positions: [
      { pos: 'GK', rx: -0.94, rz: 0 },
      { pos: 'DF', rx: -0.64, rz: -0.65 },
      { pos: 'DF', rx: -0.7, rz: -0.24 },
      { pos: 'DF', rx: -0.7, rz: 0.24 },
      { pos: 'DF', rx: -0.64, rz: 0.65 },
      { pos: 'MF', rx: -0.35, rz: -0.4 },
      { pos: 'MF', rx: -0.41, rz: 0 },
      { pos: 'MF', rx: -0.35, rz: 0.4 },
      { pos: 'FW', rx: -0.09, rz: -0.58 },
      { pos: 'FW', rx: -0.05, rz: 0 },
      { pos: 'FW', rx: -0.09, rz: 0.58 },
    ],
  },
  '4-4-2': {
    label: '4-4-2 كلاسيكي',
    positions: [
      { pos: 'GK', rx: -0.94, rz: 0 },
      { pos: 'DF', rx: -0.66, rz: -0.66 },
      { pos: 'DF', rx: -0.72, rz: -0.24 },
      { pos: 'DF', rx: -0.72, rz: 0.24 },
      { pos: 'DF', rx: -0.66, rz: 0.66 },
      { pos: 'MF', rx: -0.36, rz: -0.62 },
      { pos: 'MF', rx: -0.4, rz: -0.22 },
      { pos: 'MF', rx: -0.4, rz: 0.22 },
      { pos: 'MF', rx: -0.36, rz: 0.62 },
      { pos: 'FW', rx: -0.08, rz: -0.26 },
      { pos: 'FW', rx: -0.08, rz: 0.26 },
    ],
  },
  '4-2-3-1': {
    label: '4-2-3-1 متوازن',
    positions: [
      { pos: 'GK', rx: -0.94, rz: 0 },
      { pos: 'DF', rx: -0.66, rz: -0.66 },
      { pos: 'DF', rx: -0.72, rz: -0.24 },
      { pos: 'DF', rx: -0.72, rz: 0.24 },
      { pos: 'DF', rx: -0.66, rz: 0.66 },
      { pos: 'MF', rx: -0.46, rz: -0.26 },
      { pos: 'MF', rx: -0.46, rz: 0.26 },
      { pos: 'MF', rx: -0.22, rz: -0.54 },
      { pos: 'MF', rx: -0.2, rz: 0 },
      { pos: 'MF', rx: -0.22, rz: 0.54 },
      { pos: 'FW', rx: -0.05, rz: 0 },
    ],
  },
  '3-5-2': {
    label: '3-5-2 سيطرة وسط',
    positions: [
      { pos: 'GK', rx: -0.94, rz: 0 },
      { pos: 'DF', rx: -0.7, rz: -0.42 },
      { pos: 'DF', rx: -0.74, rz: 0 },
      { pos: 'DF', rx: -0.7, rz: 0.42 },
      { pos: 'MF', rx: -0.42, rz: -0.68 },
      { pos: 'MF', rx: -0.44, rz: -0.28 },
      { pos: 'MF', rx: -0.32, rz: 0 },
      { pos: 'MF', rx: -0.44, rz: 0.28 },
      { pos: 'MF', rx: -0.42, rz: 0.68 },
      { pos: 'FW', rx: -0.07, rz: -0.26 },
      { pos: 'FW', rx: -0.07, rz: 0.26 },
    ],
  },
};

// Deterministic realistic PES player card ratings & attributes generator
export function buildTeamPlayerCards(team: TeamData, formation: FormationId): PlayerCardInfo[] {
  const formPos = FORMATIONS[formation].positions;
  return team.players.slice(0, 11).map((name, i) => {
    let hash = (i + 3) * 41 + team.rating * 13;
    for (let c = 0; c < name.length; c++) hash += name.charCodeAt(c) * (c + 5);
    const pos = formPos[i]?.pos || (i === 0 ? 'GK' : i <= 4 ? 'DF' : i <= 7 ? 'MF' : 'FW');
    const starBoost = i === 9 || i === 10 || i === 8 ? 3 : i === 7 ? 2 : 0;
    const rating = Math.min(96, Math.max(72, team.rating - 2 + starBoost + ((hash % 5) - 2)));
    const tier: CardTier =
      rating >= 91 ? 'iconic' : rating >= 86 ? 'featured' : rating >= 81 ? 'gold' : 'silver';

    const pac = Math.min(98, Math.max(58, rating + (pos === 'FW' ? 5 : pos === 'MF' ? 1 : -5) + (hash % 5)));
    const sho = Math.min(98, Math.max(45, rating + (pos === 'FW' ? 6 : pos === 'MF' ? -1 : -16) + ((hash >> 1) % 4)));
    const pas = Math.min(98, Math.max(55, rating + (pos === 'MF' ? 6 : pos === 'FW' ? 0 : -4) + ((hash >> 2) % 4)));
    const dri = Math.min(98, Math.max(52, rating + (pos === 'FW' ? 5 : pos === 'MF' ? 4 : -9) + ((hash >> 3) % 4)));
    const def = Math.min(98, Math.max(38, rating + (pos === 'DF' || pos === 'GK' ? 6 : pos === 'MF' ? -4 : -24) + ((hash >> 1) % 3)));
    const phy = Math.min(98, Math.max(60, rating + (pos === 'DF' ? 5 : -2) + ((hash >> 2) % 5)));

    return {
      slotIndex: i,
      name,
      position: pos,
      rating,
      tier,
      pac,
      sho,
      pas,
      dri,
      def,
      phy,
    };
  });
}
