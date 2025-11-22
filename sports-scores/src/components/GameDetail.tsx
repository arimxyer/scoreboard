import { Detail } from '@raycast/api';
import { Game } from '../types';
import React from 'react';

interface Props {
  game: Game;
}

export default function GameDetail({ game }: Props) {
  const competition = game.competitions[0];
  const homeTeam = competition.competitors.find((c) => c.homeAway === 'home');
  const awayTeam = competition.competitors.find((c) => c.homeAway === 'away');

  if (!homeTeam || !awayTeam) return null;

  const markdown = `
# ${game.name}

## Score
  ** ${awayTeam.team.displayName}**: ${awayTeam.score}
** ${homeTeam.team.displayName}**: ${homeTeam.score}

## Status
${game.status.type.detail}

${competition.venue ? `## Venue\n${competition.venue.fullName} - ${competition.venue.address?.city}, ${competition.venue.address?.state}` : ''}
`;

  const broadcasts = competition.broadcasts?.map((b) => b.names.join(', ')).join('\n');

  return (
    <Detail
      markdown={markdown}
      metadata={
        <Detail.Metadata>
          <Detail.Metadata.Label title="Status" text={game.status.type.shortDetail} />
          <Detail.Metadata.Label title="Date" text={new Date(game.date).toLocaleString()} />
          {broadcasts && <Detail.Metadata.Label title="Broadcast" text={broadcasts} />}

          <Detail.Metadata.Separator />

          <Detail.Metadata.Label title="Away Team Stats" text={awayTeam.team.abbreviation} />
          {awayTeam.statistics?.map(
            (stat: { name: string; abbreviation: string; displayValue: string }) => (
              <Detail.Metadata.Label
                key={stat.name}
                title={stat.abbreviation}
                text={stat.displayValue}
              />
            ),
          )}

          <Detail.Metadata.Separator />

          <Detail.Metadata.Label title="Home Team Stats" text={homeTeam.team.abbreviation} />
          {homeTeam.statistics?.map(
            (stat: { name: string; abbreviation: string; displayValue: string }) => (
              <Detail.Metadata.Label
                key={stat.name}
                title={stat.abbreviation}
                text={stat.displayValue}
              />
            ),
          )}
        </Detail.Metadata>
      }
    />
  );
}
