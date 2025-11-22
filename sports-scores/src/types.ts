export interface League {
  id: string;
  name: string;
  abbreviation: string;
  slug: string;
}

export interface Team {
  id: string;
  location: string;
  name: string;
  abbreviation: string;
  displayName: string;
  shortDisplayName: string;
  color?: string;
  alternateColor?: string;
  logo?: string;
  record?: string;
}

export interface Statistic {
  name: string;
  abbreviation: string;
  displayValue: string;
}

export interface Competitor {
  id: string;
  uid: string;
  type: string;
  order: number;
  homeAway: string;
  team: Team;
  score: string;
  linescores?: { value: number }[];
  statistics?: Statistic[];
  records?: { summary: string }[];
}

export interface Status {
  clock: number;
  displayClock: string;
  period: number;
  type: {
    id: string;
    name: string;
    state: 'pre' | 'in' | 'post';
    completed: boolean;
    description: string;
    detail: string;
    shortDetail: string;
  };
}

export interface Broadcast {
  market: string;
  names: string[];
}

export interface Game {
  id: string;
  uid: string;
  date: string;
  name: string;
  shortName: string;
  status: Status;
  competitions: {
    id: string;
    uid: string;
    date: string;
    competitors: Competitor[];
    broadcasts?: Broadcast[];
    venue?: { fullName: string; address?: { city: string; state: string } };
  }[];
  links: { href: string; text: string }[];
}

export interface ScoreboardResponse {
  leagues: League[];
  events: Game[];
}
