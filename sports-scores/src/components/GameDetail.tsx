import { Detail } from '@raycast/api';
import { Game, Statistic } from '../types';
import React from 'react';
import { usePromise } from '@raycast/utils';
import { getGameSummary } from '../api/espn';

interface Props {
  game: Game;
  sport: string;
  league: string;
}

export default function GameDetail({ game, sport, league }: Props) {
  const competition = game.competitions[0];
  const homeTeam = competition.competitors.find((c) => c.homeAway === 'home');
  const awayTeam = competition.competitors.find((c) => c.homeAway === 'away');

  const { data: summary, isLoading } = usePromise(getGameSummary, [sport, league, game.id]);

  if (!homeTeam || !awayTeam) return null;

  const gameSummary = summary;

  let markdown = `
# ${game.name}

## Score
**${awayTeam.team.displayName}**: ${awayTeam.score}
**${homeTeam.team.displayName}**: ${homeTeam.score}

## Status
${game.status.type.detail}
`;

  if (gameSummary) {
    // --- LEADERS ---
    if (gameSummary.leaders) {
      markdown += `\n## Leaders\n`;
      gameSummary.leaders.forEach((teamLeaders) => {
        const team = teamLeaders.team.id === homeTeam.team.id ? homeTeam.team : awayTeam.team;
        markdown += `**${team.abbreviation}**: `;
        markdown += teamLeaders.leaders
          .map((l) => (l.athlete ? `${l.athlete.fullName} (${l.displayValue})` : l.displayValue))
          .join(', ');
        markdown += `\n\n`;
      });
    }

    // --- TEAM STATS ---
    if (gameSummary.boxscore?.teams) {
      markdown += `\n## Team Stats\n`;
      markdown += `| Stat | ${awayTeam.team.abbreviation} | ${homeTeam.team.abbreviation} |\n`;
      markdown += `| --- | --- | --- |\n`;

      // Assuming both teams have same stats in same order
      const awayStats = gameSummary.boxscore.teams.find(
        (t) => t.team.id === awayTeam.team.id,
      )?.statistics;
      const homeStats = gameSummary.boxscore.teams.find(
        (t) => t.team.id === homeTeam.team.id,
      )?.statistics;

      if (awayStats && homeStats) {
        awayStats.forEach((stat) => {
          const hStat = homeStats.find((s) => s.name === stat.name);
          if (hStat) {
            markdown += `| ${stat.label} | ${stat.displayValue} | ${hStat.displayValue} |\n`;
          }
        });
      }
    }

    // --- BOX SCORE ---
    if (gameSummary.boxscore?.players) {
      markdown += `\n## Box Score\n`;
      gameSummary.boxscore.players.forEach((teamPlayers) => {
        const team = teamPlayers.team.id === homeTeam.team.id ? homeTeam.team : awayTeam.team;
        markdown += `### ${team.displayName}\n`;

        // Dynamic headers based on sport
        const headers = ['Player', ...teamPlayers.statistics[0].labels];
        markdown += `| ${headers.join(' | ')} |\n`;
        markdown += `| ${headers.map(() => '---').join(' | ')} |\n`;

        teamPlayers.statistics.forEach((playerStats) => {
          playerStats.athletes.forEach((athleteEntry) => {
            const row = [athleteEntry.athlete.displayName, ...athleteEntry.stats];
            markdown += `| ${row.join(' | ')} |\n`;
          });
        });
        markdown += `\n`;
      });
    }

    // --- ODDS ---
    if (gameSummary.pickcenter) {
      markdown += `\n## Odds\n`;
      gameSummary.pickcenter.forEach((pick) => {
        markdown += `**${pick.provider.name}**: ${pick.details} (O/U: ${pick.overUnder})\n`;
      });
    }

    // --- WIN PROBABILITY ---
    if (gameSummary.winProbability && gameSummary.winProbability.length > 0) {
      const lastProb = gameSummary.winProbability[gameSummary.winProbability.length - 1];
      markdown += `\n## Win Probability\n`;
      markdown += `**${homeTeam.team.abbreviation} Win %**: ${(lastProb.homeWinPercentage * 100).toFixed(1)}%\n`;
      markdown += `**Tie %**: ${(lastProb.tiePercentage * 100).toFixed(1)}%\n`;
    }
  }

  markdown += `\n${competition.venue ? `## Venue\n${competition.venue.fullName} - ${competition.venue.address?.city}, ${competition.venue.address?.state}` : ''}`;

  const broadcasts = competition.broadcasts?.map((b) => b.names.join(', ')).join('\n');

  return (
    <Detail
      isLoading={isLoading}
      markdown={markdown}
      metadata={
        <Detail.Metadata>
          <Detail.Metadata.Label title="Status" text={game.status.type.shortDetail} />
          <Detail.Metadata.Label title="Date" text={new Date(game.date).toLocaleString()} />
          {broadcasts && <Detail.Metadata.Label title="Broadcast" text={broadcasts} />}

          <Detail.Metadata.Separator />

          <Detail.Metadata.Label title="Away Team Stats" text={awayTeam.team.abbreviation} />
          {awayTeam.statistics?.map((stat: Statistic) => (
            <Detail.Metadata.Label
              key={stat.name}
              title={stat.abbreviation}
              text={stat.displayValue}
            />
          ))}

          <Detail.Metadata.Separator />

          <Detail.Metadata.Label title="Home Team Stats" text={homeTeam.team.abbreviation} />
          {homeTeam.statistics?.map((stat: Statistic) => (
            <Detail.Metadata.Label
              key={stat.name}
              title={stat.abbreviation}
              text={stat.displayValue}
            />
          ))}
        </Detail.Metadata>
      }
    />
  );
}
