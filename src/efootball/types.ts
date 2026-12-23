export type KitPattern = 'solid' | 'stripes' | 'halves' | 'sash' | 'hoops';

export type LeagueId =
  | 'laliga'
  | 'epl'
  | 'egypt'
  | 'saudi'
  | 'seriea'
  | 'bundesliga'
  | 'ligue1';

export type CompetitionId = 'friendly' | 'league' | 'ucl' | 'caf' | 'afc';

export type FormationId = '4-3-3' | '4-4-2' | '4-2-3-1' | '3-5-2';
export type TacticStyle = 'possession' | 'counter' | 'pressing';

export type CareerModeType = 'none' | 'manager' | 'player' | 'gk';

export type CardTier = 'iconic' | 'featured' | 'gold' | 'silver';

export interface PlayerCardInfo {
  slotIndex: number;
  name: string;
  position: 'GK' | 'DF' | 'MF' | 'FW';
  rating: number;
  tier: CardTier;
  pac: number;
  sho: number;
  pas: number;
  dri: number;
  def: number;
  phy: number;
}

export interface LeagueInfo {
  id: LeagueId;
  name: string;
  arabicName: string;
  shortName: string;
  primaryHex: string;
  accentHex: string;
  countryAr: string;
}

export interface CompetitionInfo {
  id: CompetitionId;
  name: string;
  arabicName: string;
  primaryHex: string;
  accentHex: string;
  leaguePool: LeagueId[];
}

export interface TeamData {
  name: string;
  arabicName: string;
  shortName: string;
  rating: number;
  league: LeagueId;
  manager: string;
  managerAr: string;
  crestStyle: 'shield' | 'circle' | 'diamond' | 'banner';
  primaryColor: number;
  secondaryColor: number;
  shortsColor: number;
  socksColor: number;
  accentHex: string;
  secondaryHex: string;
  pattern: KitPattern;
  players: string[];
}

export type TimeOfDay = 'day' | 'sunset' | 'night';
export type CameraPreset = 'broadcast' | 'dynamic' | 'endline' | 'fpv' | 'gk_fpv';
export type MatchDifficulty = 'amateur' | 'pro' | 'legend';
export type MatchDuration = 120 | 180 | 300 | 600;
export type QualityMode = 'auto' | 'high' | 'medium' | 'lite';
export type MatchMode = 'match' | 'penalties' | 'player_career' | 'gk_career' | 'online';

export interface TransferPlayer {
  id: string;
  name: string;
  fromClub: string;
  toClub: string;
  position: 'GK' | 'DF' | 'MF' | 'FW';
  rating: number;
  feeLabel: string;
  tier: CardTier;
}

export type MatchPhase =
  | 'menu'
  | 'loading'
  | 'kickoff'
  | 'playing'
  | 'halftime'
  | 'goal'
  | 'foul'
  | 'throwin'
  | 'corner'
  | 'goalkick'
  | 'penalty'
  | 'penalty_shootout'
  | 'paused'
  | 'fulltime';

export type PenaltyTurn = 'user_shoot' | 'user_save' | 'resolving' | 'done';
export type PenaltyResult = 'scored' | 'missed';

export interface PenaltyState {
  active: boolean;
  isShootout: boolean;
  round: number;
  turn: PenaltyTurn;
  userHistory: PenaltyResult[];
  oppHistory: PenaltyResult[];
  userScore: number;
  oppScore: number;
  aimX: number;
  aimY: number;
  keeperDive: number;
  power: number;
  charging: boolean;
  lastOutcome: '' | 'scored' | 'saved' | 'post' | 'miss';
  shooterName: string;
  keeperName: string;
  winner: 'user' | 'opp' | null;
}

export interface MatchSettings {
  mode: MatchMode;
  competition: CompetitionId;
  userTeam: string;
  oppTeam: string;
  formation: FormationId;
  tactic: TacticStyle;
  lineupOrder: number[]; // indices into team.players length 11
  customSquad?: string[]; // optional overridden 11 player names with transfers
  onlineRoomCode?: string;
  onlineRole?: 'host' | 'guest';
  duration: MatchDuration;
  timeOfDay: TimeOfDay;
  difficulty: MatchDifficulty;
  cameraPreset: CameraPreset;
  quality: QualityMode;
  muted: boolean;
  commentatorVoice: boolean;
}

export interface MatchStats {
  userGoals: number;
  oppGoals: number;
  userShots: number;
  oppShots: number;
  userShotsOnTarget: number;
  oppShotsOnTarget: number;
  userPasses: number;
  oppPasses: number;
  userTackles: number;
  oppTackles: number;
  userFouls: number;
  oppFouls: number;
  userYellows: number;
  oppYellows: number;
  userCorners: number;
  oppCorners: number;
  userSaves: number;
  userPossessionTime: number;
  oppPossessionTime: number;
}

export interface RadarDot {
  x: number;
  z: number;
  team: 'user' | 'opp' | 'ball' | 'ref';
  selected?: boolean;
}

export interface HudSnapshot {
  phase: MatchPhase;
  mode: MatchMode;
  competition: CompetitionId;
  userTeam: string;
  oppTeam: string;
  scoreU: number;
  scoreA: number;
  clockSeconds: number;
  duration: number;
  half: 1 | 2;
  stoppageMinutes: number;
  inStoppage: boolean;
  commentary: string;
  bannerTitle: string;
  bannerSubtitle: string;
  cardType: 'none' | 'yellow' | 'red';
  setPieceUserAction: boolean;
  activePlayerName: string;
  activePlayerNumber: number;
  hasPossession: boolean;
  stamina: number;
  shotCharge: number;
  blitzActive: boolean;
  chasing: boolean;
  fps: number;
  activeQuality: 'high' | 'medium' | 'lite';
  stats: MatchStats;
  radar: RadarDot[];
  lastScorer: string;
  lastScorerTeam: 'user' | 'opp' | null;
  penalty: PenaltyState;
}

export interface SavedMatchRecord {
  id: string;
  date: string;
  userTeam: string;
  oppTeam: string;
  scoreU: number;
  scoreA: number;
  difficulty: MatchDifficulty;
  competition?: CompetitionId;
}

export interface TournamentTableRow {
  team: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  pts: number;
}

export interface TournamentState {
  id: CompetitionId;
  userTeam: string;
  matchday: number;
  rows: TournamentTableRow[];
  champion: string | null;
}

export interface ProCareerStats {
  playerName: string;
  playerRating: number;
  playerXp: number;
  playerGoals: number;
  playerAssists: number;
  gkName: string;
  gkRating: number;
  gkSaves: number;
  gkCleanSheets: number;
  managerRating: number;
  managerTrophies: number;
}

export interface SavedCareerData {
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  lastTeam: string;
  quality: QualityMode;
  formation: FormationId;
  tactic: TacticStyle;
  history: SavedMatchRecord[];
  pro: ProCareerStats;
  tournaments: Partial<Record<CompetitionId, TournamentState>>;
  customSquads: Record<string, string[]>;
}

export interface JoyInput {
  x: number;
  y: number;
}
