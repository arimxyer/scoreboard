import { Detail } from '@raycast/api';
import { Game } from '../types';
import React from 'react';
import { usePromise } from '@raycast/utils';
import { getGameSummary } from '../api/espn';
import { getPeriodLabels, getLinescoreHeader, getSpreadLabel } from '../utils/sportHelpers';
import {
  formatPlayerStat,
  formatRecord,
  formatBettingOdds,
  getTopItems,
} from '../utils/formatters';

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

  // Build markdown content
  let markdown = `# ${game.name}\n\n`;
  markdown += `**${game.status.type.detail}** - ${awayTeam.team.abbreviation} ${awayTeam.score}, ${homeTeam.team.abbreviation} ${homeTeam.score}\n\n`;

  // --- LINESCORE TABLE ---
  if (awayTeam.linescores && homeTeam.linescores && awayTeam.linescores.length > 0) {
    const numPeriods = awayTeam.linescores.length;
    const periodLabels = getPeriodLabels(sport, numPeriods);
    const linescoreHeader = getLinescoreHeader(sport);

    markdown += `## ${linescoreHeader}\n\n`;
    markdown += `| Team | ${periodLabels.join(' | ')} | Total |\n`;
    markdown += `| --- | ${periodLabels.map(() => '---').join(' | ')} | --- |\n`;
    markdown += `| **${awayTeam.team.abbreviation}** | ${awayTeam.linescores.map((ls) => ls.value).join(' | ')} | **${awayTeam.score}** |\n`;
    markdown += `| **${homeTeam.team.abbreviation}** | ${homeTeam.linescores.map((ls) => ls.value).join(' | ')} | **${homeTeam.score}** |\n\n`;
  }

  // --- BOX SCORE ---
  if (gameSummary && gameSummary.boxscore?.players) {
    markdown += `## Box Score\n\n`;
    gameSummary.boxscore.players.forEach((teamPlayers) => {
      const team = teamPlayers.team.id === homeTeam.team.id ? homeTeam.team : awayTeam.team;
      markdown += `### ${team.displayName}\n\n`;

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

  const broadcasts = competition.broadcasts?.map((b) => b.names.join(', ')).join(', ');

  return (
    <Detail
      isLoading={isLoading}
      markdown={markdown}
      metadata={
        <Detail.Metadata>
          {/* Status */}
          <Detail.Metadata.Label title="Status" text={game.status.type.shortDetail} />
          <Detail.Metadata.Label title="Date" text={new Date(game.date).toLocaleString()} />

          {/* Team Header */}
          <Detail.Metadata.Label
            title="Matchup"
            text={`${awayTeam.team.abbreviation} vs ${homeTeam.team.abbreviation}`}
          />

          {/* Records */}
          <Detail.Metadata.Label
            title="Records"
            text={`${formatRecord(awayTeam.records)} | ${formatRecord(homeTeam.records)}`}
          />

          <Detail.Metadata.Separator />

          {/* Game Leaders */}
          {gameSummary?.leaders && (
            <>
              <Detail.Metadata.Label title="Game Leaders" text="" />
              {
                gameSummary.leaders.map((teamLeaders) => {
                  const isHomeTeam = teamLeaders.team.id === homeTeam.team.id;
                  const team = isHomeTeam ? homeTeam.team : awayTeam.team;
                  const otherTeamLeaders = gameSummary.leaders?.find(
                    (tl) => tl.team.id !== teamLeaders.team.id,
                  );

                  return getTopItems(teamLeaders.leaders, 3).map((category, idx) => {
                    const otherCategory = otherTeamLeaders?.leaders[idx];
                    if (!otherCategory) return null;

                    const awayLeader = isHomeTeam ? otherCategory.leaders[0] : category.leaders[0];
                    const homeLeader = isHomeTeam ? category.leaders[0] : otherCategory.leaders[0];

                    const awayText = formatPlayerStat(
                      awayLeader?.athlete,
                      awayLeader?.displayValue || '0',
                    );
                    const homeText = formatPlayerStat(
                      homeLeader?.athlete,
                      homeLeader?.displayValue || '0',
                    );

                    return (
                      <Detail.Metadata.Label
                        key={`${team.id}-${category.name}`}
                        title={category.displayName || category.name}
                        text={`${awayText} | ${homeText}`}
                      />
                    );
                  });
                })[0]
              }
              <Detail.Metadata.Separator />
            </>
          )}

          {/* Team Statistics */}
          {gameSummary?.boxscore?.teams && (
            <>
              <Detail.Metadata.Label title="Team Statistics" text="" />
              {(() => {
                const awayStats = gameSummary.boxscore.teams.find(
                  (t) => t.team.id === awayTeam.team.id,
                )?.statistics;
                const homeStats = gameSummary.boxscore.teams.find(
                  (t) => t.team.id === homeTeam.team.id,
                )?.statistics;

                if (!awayStats || !homeStats) return null;

                return getTopItems(awayStats, 6).map((stat) => {
                  const hStat = homeStats.find((s) => s.name === stat.name);
                  if (!hStat) return null;

                  return (
                    <Detail.Metadata.Label
                      key={stat.name}
                      title={stat.label}
                      text={`${stat.displayValue} | ${hStat.displayValue}`}
                    />
                  );
                });
              })()}
              <Detail.Metadata.Separator />
            </>
          )}

          {/* Betting */}
          {gameSummary?.pickcenter && (
            <>
              <Detail.Metadata.Label title="Betting" text="" />
              {(() => {
                const odds = formatBettingOdds(
                  gameSummary.pickcenter,
                  homeTeam.team.abbreviation,
                  awayTeam.team.abbreviation,
                );
                if (!odds) return null;

                return (
                  <>
                    <Detail.Metadata.Label
                      title={getSpreadLabel(sport)}
                      text={`${odds.spread.away} | ${odds.spread.home}`}
                    />
                    {odds.moneyline && (
                      <Detail.Metadata.Label
                        title="Moneyline"
                        text={`${odds.moneyline.away} | ${odds.moneyline.home}`}
                      />
                    )}
                    <Detail.Metadata.Label title="Over/Under" text={odds.overUnder} />
                  </>
                );
              })()}
              <Detail.Metadata.Separator />
            </>
          )}

          {/* Broadcast */}
          {broadcasts && <Detail.Metadata.Label title="Broadcast" text={broadcasts} />}

          {/* Venue */}
          {competition.venue && (
            <Detail.Metadata.Label
              title="Venue"
              text={`${competition.venue.fullName}${competition.venue.address ? ` - ${competition.venue.address.city}, ${competition.venue.address.state}` : ''}`}
            />
          )}
        </Detail.Metadata>
      }
    />
  );
}
