import {
  CompetitionId,
  FormationId,
  MatchDifficulty,
  ProCareerStats,
  QualityMode,
  SavedCareerData,
  SavedMatchRecord,
  TacticStyle,
  TournamentState,
} from './types';
import { getTeamsForCompetition } from './teams';

const STORAGE_KEY = 'trible_football_3d_v1';

const DEFAULT_PRO: ProCareerStats = {
  playerName: 'Mbappe',
  playerRating: 82,
  playerXp: 0,
  playerGoals: 0,
  playerAssists: 0,
  gkName: 'Courtois',
  gkRating: 83,
  gkSaves: 0,
  gkCleanSheets: 0,
  managerRating: 78,
  managerTrophies: 0,
};

const DEFAULT_CAREER: SavedCareerData = {
  played: 0,
  wins: 0,
  draws: 0,
  losses: 0,
  goalsFor: 0,
  goalsAgainst: 0,
  lastTeam: 'Real Madrid',
  quality: 'auto',
  formation: '4-3-3',
  tactic: 'possession',
  history: [],
  pro: { ...DEFAULT_PRO },
  tournaments: {},
  customSquads: {},
};

export function loadCareer(): SavedCareerData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_CAREER, pro: { ...DEFAULT_PRO }, tournaments: {} };
    const p = JSON.parse(raw) as Partial<SavedCareerData>;
    return {
      played: typeof p.played === 'number' ? p.played : 0,
      wins: typeof p.wins === 'number' ? p.wins : 0,
      draws: typeof p.draws === 'number' ? p.draws : 0,
      losses: typeof p.losses === 'number' ? p.losses : 0,
      goalsFor: typeof p.goalsFor === 'number' ? p.goalsFor : 0,
      goalsAgainst: typeof p.goalsAgainst === 'number' ? p.goalsAgainst : 0,
      lastTeam: typeof p.lastTeam === 'string' ? p.lastTeam : 'Real Madrid',
      quality: p.quality === 'high' || p.quality === 'medium' || p.quality === 'lite' ? p.quality : 'auto',
      formation: p.formation === '4-4-2' || p.formation === '4-2-3-1' || p.formation === '3-5-2' ? p.formation : '4-3-3',
      tactic: p.tactic === 'counter' || p.tactic === 'pressing' ? p.tactic : 'possession',
      history: Array.isArray(p.history) ? p.history.slice(0, 16) : [],
      pro: { ...DEFAULT_PRO, ...(p.pro || {}) },
      tournaments: p.tournaments && typeof p.tournaments === 'object' ? p.tournaments : {},
      customSquads: p.customSquads && typeof p.customSquads === 'object' ? p.customSquads : {},
    };
  } catch {
    return { ...DEFAULT_CAREER, pro: { ...DEFAULT_PRO }, tournaments: {}, customSquads: {} };
  }
}

function writeCareer(c: SavedCareerData) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(c));
  } catch {
    // ignore storage limits
  }
}

export function savePreferences(
  teamName: string,
  quality: QualityMode,
  formation?: FormationId,
  tactic?: TacticStyle
) {
  const c = loadCareer();
  c.lastTeam = teamName;
  c.quality = quality;
  if (formation) c.formation = formation;
  if (tactic) c.tactic = tactic;
  writeCareer(c);
}

export function saveCustomSquad(teamName: string, players: string[]): SavedCareerData {
  const c = loadCareer();
  c.customSquads[teamName] = players.slice(0, 11);
  writeCareer(c);
  return c;
}

export function resetCustomSquad(teamName: string): SavedCareerData {
  const c = loadCareer();
  delete c.customSquads[teamName];
  writeCareer(c);
  return c;
}

export function ensureTournament(comp: CompetitionId, userTeam: string): TournamentState {
  const c = loadCareer();
  const existing = c.tournaments[comp];
  if (existing && existing.rows.some((r) => r.team === userTeam)) return existing;

  const pool = getTeamsForCompetition(comp, userTeam);
  const teams = pool.includes(userTeam) ? pool.slice(0, 8) : [userTeam, ...pool.slice(0, 7)];
  const fresh: TournamentState = {
    id: comp,
    userTeam,
    matchday: 1,
    champion: null,
    rows: teams.map((team) => ({
      team,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      gf: 0,
      ga: 0,
      pts: 0,
    })),
  };
  c.tournaments[comp] = fresh;
  writeCareer(c);
  return fresh;
}

export function resetTournament(comp: CompetitionId, userTeam: string): TournamentState {
  const c = loadCareer();
  delete c.tournaments[comp];
  writeCareer(c);
  return ensureTournament(comp, userTeam);
}

export function recordMatchResult(
  userTeam: string,
  oppTeam: string,
  scoreU: number,
  scoreA: number,
  difficulty: MatchDifficulty,
  competition: CompetitionId = 'friendly',
  extra?: { playerGoals?: number; gkSaves?: number }
): SavedCareerData {
  const c = loadCareer();
  c.played += 1;
  c.goalsFor += scoreU;
  c.goalsAgainst += scoreA;
  c.lastTeam = userTeam;
  if (scoreU > scoreA) c.wins += 1;
  else if (scoreU === scoreA) c.draws += 1;
  else c.losses += 1;

  // Upgrade Pro Career stats
  if (extra?.playerGoals) {
    c.pro.playerGoals += extra.playerGoals;
    c.pro.playerXp += extra.playerGoals * 35 + (scoreU > scoreA ? 40 : 15);
    while (c.pro.playerXp >= 100 && c.pro.playerRating < 97) {
      c.pro.playerXp -= 100;
      c.pro.playerRating += 1;
    }
  }
  if (extra?.gkSaves) {
    c.pro.gkSaves += extra.gkSaves;
    if (scoreA === 0) c.pro.gkCleanSheets += 1;
    c.pro.gkRating = Math.min(97, c.pro.gkRating + (extra.gkSaves >= 3 || scoreA === 0 ? 1 : 0));
  }
  if (scoreU > scoreA) c.pro.managerRating = Math.min(99, c.pro.managerRating + 1);

  // Update active tournament standings table
  if (competition !== 'friendly') {
    const t = c.tournaments[competition] || ensureTournament(competition, userTeam);
    const uRow = t.rows.find((r) => r.team === userTeam);
    const oRow = t.rows.find((r) => r.team === oppTeam);
    if (uRow) {
      uRow.played += 1; uRow.gf += scoreU; uRow.ga += scoreA;
      if (scoreU > scoreA) { uRow.won += 1; uRow.pts += 3; }
      else if (scoreU === scoreA) { uRow.drawn += 1; uRow.pts += 1; }
      else uRow.lost += 1;
    }
    if (oRow) {
      oRow.played += 1; oRow.gf += scoreA; oRow.ga += scoreU;
      if (scoreA > scoreU) { oRow.won += 1; oRow.pts += 3; }
      else if (scoreA === scoreU) { oRow.drawn += 1; oRow.pts += 1; }
      else oRow.lost += 1;
    }
    // Quick-sim remaining AI matches in same matchday
    const aiRows = t.rows.filter((r) => r.team !== userTeam && r.team !== oppTeam);
    for (let i = 0; i + 1 < aiRows.length; i += 2) {
      const a = aiRows[i]; const b = aiRows[i + 1];
      const ga = Math.floor(Math.random() * 4);
      const gb = Math.floor(Math.random() * 4);
      a.played += 1; b.played += 1;
      a.gf += ga; a.ga += gb; b.gf += gb; b.ga += ga;
      if (ga > gb) { a.won += 1; a.pts += 3; b.lost += 1; }
      else if (gb > ga) { b.won += 1; b.pts += 3; a.lost += 1; }
      else { a.drawn += 1; b.drawn += 1; a.pts += 1; b.pts += 1; }
    }
    t.rows.sort((a, b) => b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga));
    t.matchday += 1;
    const maxDays = Math.max(3, t.rows.length - 1);
    if (t.matchday > maxDays && !t.champion) {
      t.champion = t.rows[0]?.team || userTeam;
      if (t.champion === userTeam) c.pro.managerTrophies += 1;
    }
    c.tournaments[competition] = t;
  }

  const entry: SavedMatchRecord = {
    id: `${Date.now()}`,
    date: new Date().toISOString().slice(0, 10),
    userTeam,
    oppTeam,
    scoreU,
    scoreA,
    difficulty,
    competition,
  };
  c.history = [entry, ...c.history].slice(0, 16);
  writeCareer(c);
  return c;
}
