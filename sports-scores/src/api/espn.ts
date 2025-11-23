import { ScoreboardResponse, Game, GameSummary } from '../types';

const BASE_URL = 'http://site.api.espn.com/apis/site/v2/sports';

export const LEAGUES = [
  { name: 'NFL', sport: 'football', league: 'nfl' },
  { name: 'NBA', sport: 'basketball', league: 'nba' },
  { name: 'MLB', sport: 'baseball', league: 'mlb' },
  { name: 'NHL', sport: 'hockey', league: 'nhl' },
  { name: 'College Football', sport: 'football', league: 'college-football' },
  { name: 'College Basketball', sport: 'basketball', league: 'mens-college-basketball' },
  { name: 'Soccer (EPL)', sport: 'soccer', league: 'eng.1' },
];

export interface ScoreboardOptions {
  date?: string; // YYYYMMDD format
  dateRange?: string; // YYYYMMDD-YYYYMMDD format
  week?: number; // For football
  seasonType?: number; // For football (1=pre, 2=regular, 3=post)
  season?: number; // Year (for week queries)
}

export async function getScoreboard(
  sport: string,
  league: string,
  team?: string,
  options?: ScoreboardOptions,
): Promise<Game[]> {
  let url = `${BASE_URL}/${sport}/${league}/scoreboard`;

  // Build query parameters based on options
  const params = new URLSearchParams();

  if (options) {
    // Week-based query for football
    if (options.week !== undefined && options.season && options.seasonType) {
      params.append('dates', String(options.season));
      params.append('seasontype', String(options.seasonType));
      params.append('week', String(options.week));
    }
    // Date range query
    else if (options.dateRange) {
      params.append('dates', options.dateRange);
    }
    // Single date query
    else if (options.date) {
      params.append('dates', options.date);
    }
  }

  // Append query string if params exist
  const queryString = params.toString();
  if (queryString) {
    url += `?${queryString}`;
  }

  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch scores: ${response.statusText}`);
    }

    const data = (await response.json()) as ScoreboardResponse;
    let games = data.events || [];

    if (team) {
      const teamLower = team.toLowerCase();
      games = games.filter((game) =>
        game.competitions[0].competitors.some(
          (comp) =>
            comp.team.displayName.toLowerCase().includes(teamLower) ||
            comp.team.abbreviation.toLowerCase().includes(teamLower),
        ),
      );
    }

    return games;
  } catch (error) {
    console.error('Error fetching scoreboard:', error);
    return [];
  }
}

export async function getGameSummary(
  sport: string,
  league: string,
  gameId: string,
): Promise<GameSummary | null> {
  const url = `${BASE_URL}/${sport}/${league}/summary?event=${gameId}`;

  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch summary: ${response.statusText}`);
    }
    return (await response.json()) as GameSummary;
  } catch (error) {
    console.error('Error fetching game summary:', error);
    return null;
  }
}
