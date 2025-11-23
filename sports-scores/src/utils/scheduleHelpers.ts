/**
 * Helper functions for filtering team schedules
 */

import { Game } from '../types';

/**
 * Finds the most recent completed game from a list of games
 */
export function findMostRecentGame(games: Game[]): Game | null {
  const now = new Date();

  // Filter for completed games (games in the past with scores)
  const completedGames = games.filter((game) => {
    const gameDate = new Date(game.date);
    const isPast = gameDate < now;

    if (!isPast) return false;

    // Check if game has scores (indicating it's been played)
    const hasScores =
      game.competitions?.[0]?.competitors?.some((comp) => {
        // Score can be a string or an object with 'value' property
        const scoreValue =
          typeof comp.score === 'object' && comp.score !== null
            ? (comp.score as { value?: number }).value || 0
            : parseInt((comp.score as string) || '0');
        return scoreValue > 0;
      }) || false;

    return hasScores;
  });

  if (completedGames.length === 0) {
    return null;
  }

  // Sort by date descending and return the most recent
  return completedGames.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
}

/**
 * Finds the next upcoming game from a list of games
 */
export function findNextGame(games: Game[]): Game | null {
  const now = new Date();

  // Filter for upcoming games (games in the future)
  const upcomingGames = games.filter((game) => {
    const gameDate = new Date(game.date);
    return gameDate >= now;
  });

  if (upcomingGames.length === 0) {
    return null;
  }

  // Sort by date ascending and return the soonest
  return upcomingGames.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())[0];
}
