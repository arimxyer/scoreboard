/**
 * Sport-specific helper functions for GameDetail component
 */

/**
 * Returns period labels for linescore display based on sport type
 * @param sport - Sport type (basketball, football, hockey, baseball, soccer)
 * @param numPeriods - Number of periods in the game
 * @returns Array of period labels
 */
export function getPeriodLabels(sport: string, numPeriods: number): string[] {
  if (numPeriods === 0) return [];

  // Baseball uses numbered innings
  if (sport === 'baseball') {
    return Array.from({ length: numPeriods }, (_, i) => String(i + 1));
  }

  // Soccer uses halves
  if (sport === 'soccer') {
    const labels: string[] = [];
    for (let i = 0; i < numPeriods; i++) {
      if (i === 0) labels.push('1H');
      else if (i === 1) labels.push('2H');
      else labels.push('ET'); // Extra time
    }
    return labels;
  }

  // Hockey uses ordinal periods
  if (sport === 'hockey') {
    const labels: string[] = [];
    for (let i = 0; i < numPeriods; i++) {
      if (i === 0) labels.push('1st');
      else if (i === 1) labels.push('2nd');
      else if (i === 2) labels.push('3rd');
      else labels.push('OT'); // Overtime
    }
    return labels;
  }

  // Basketball and Football use quarters (Q1, Q2, Q3, Q4)
  if (sport === 'basketball' || sport === 'football') {
    const labels: string[] = [];
    for (let i = 0; i < numPeriods; i++) {
      if (i < 4) {
        labels.push(`Q${i + 1}`);
      } else {
        // Overtime periods
        labels.push(i === 4 ? 'OT' : `OT${i - 3}`);
      }
    }
    return labels;
  }

  // Default: numbered periods
  return Array.from({ length: numPeriods }, (_, i) => String(i + 1));
}

/**
 * Returns the header text for linescore table based on sport
 * @param sport - Sport type
 * @returns Header text (e.g., "Scoring by Quarter")
 */
export function getLinescoreHeader(sport: string): string {
  if (sport === 'baseball') return 'Scoring by Inning';
  if (sport === 'soccer') return 'Scoring by Half';
  if (sport === 'hockey') return 'Scoring by Period';
  return 'Scoring by Quarter';
}

/**
 * Returns the default leader categories for a sport (in priority order)
 * @param sport - Sport type
 * @returns Array of category names
 */
export function getDefaultLeaderCategories(sport: string): string[] {
  if (sport === 'basketball') {
    return ['points', 'rebounds', 'assists'];
  }
  if (sport === 'football') {
    return ['passingYards', 'rushingYards', 'receivingYards'];
  }
  if (sport === 'baseball') {
    return ['hits', 'rbi', 'strikeouts'];
  }
  if (sport === 'hockey') {
    return ['goals', 'assists', 'saves'];
  }
  if (sport === 'soccer') {
    return ['goals', 'assists', 'shots'];
  }
  return [];
}

/**
 * Returns the betting spread terminology for a sport
 * @param sport - Sport type
 * @returns Spread label (e.g., "Spread", "Puck Line", "Run Line")
 */
export function getSpreadLabel(sport: string): string {
  if (sport === 'hockey') return 'Puck Line';
  if (sport === 'baseball') return 'Run Line';
  return 'Spread';
}
