import { List, Icon, Color, ActionPanel, Action, useNavigation } from '@raycast/api';
import { Game } from '../types';
import { format } from 'date-fns';
import GameDetail from './GameDetail';
import React from 'react';

interface Props {
  game: Game;
  sport: string;
  league: string;
  onPreviousDate?: () => void;
  onNextDate?: () => void;
  onPickDate?: (date: Date | null) => void;
  dateMode?: 'daily' | 'weekly';
}

export default function GameListItem({
  game,
  sport,
  league,
  onPreviousDate,
  onNextDate,
  onPickDate,
  dateMode = 'daily',
}: Props) {
  const { push } = useNavigation();
  const competition = game.competitions[0];
  const homeTeam = competition.competitors.find((c) => c.homeAway === 'home');
  const awayTeam = competition.competitors.find((c) => c.homeAway === 'away');

  if (!homeTeam || !awayTeam) return null;

  const status = game.status.type.state;
  const isLive = status === 'in';
  const isCompleted = status === 'post';

  let accessoryTitle = '';
  let accessoryColor = Color.SecondaryText;

  if (isLive) {
    accessoryTitle = game.status.type.shortDetail; // e.g. "4th 2:00"
    accessoryColor = Color.Green;
  } else if (isCompleted) {
    accessoryTitle = 'Final';
  } else {
    accessoryTitle = format(new Date(game.date), 'h:mm a');
  }

  const title = `${awayTeam.team.abbreviation} ${awayTeam.score} @ ${homeTeam.team.abbreviation} ${homeTeam.score}`;

  // Broadcast info for accessories
  const broadcasts = competition.broadcasts?.map((b) => b.names.join(', ')).join(' | ');

  return (
    <List.Item
      title={title}
      subtitle={game.shortName}
      accessories={[
        { text: broadcasts, icon: broadcasts ? Icon.Monitor : undefined },
        { text: { value: accessoryTitle, color: accessoryColor } },
      ]}
      actions={
        <ActionPanel>
          <Action
            title="Show Details"
            icon={Icon.Sidebar}
            onAction={() => push(<GameDetail game={game} sport={sport} league={league} />)}
          />

          <ActionPanel.Section title="Navigation">
            {onPreviousDate && (
              <Action
                title={dateMode === 'weekly' ? 'Previous Week' : 'Previous Day'}
                icon={Icon.ChevronLeft}
                shortcut={{ modifiers: ['cmd'], key: '[' }}
                onAction={onPreviousDate}
              />
            )}
            {onNextDate && (
              <Action
                title={dateMode === 'weekly' ? 'Next Week' : 'Next Day'}
                icon={Icon.ChevronRight}
                shortcut={{ modifiers: ['cmd'], key: ']' }}
                onAction={onNextDate}
              />
            )}
            {onPickDate && (
              <Action.PickDate
                title="Pick Specific Date"
                icon={Icon.Calendar}
                onChange={onPickDate}
              />
            )}
          </ActionPanel.Section>
        </ActionPanel>
      }
    />
  );
}
