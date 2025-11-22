import { List } from '@raycast/api';
import { useState } from 'react';
import React from 'react';
import { getScoreboard, LEAGUES } from './api/espn';
import GameListItem from './components/GameListItem';
import { usePromise } from '@raycast/utils';

export default function Command() {
  const [selectedLeagueKey, setSelectedLeagueKey] = useState<string>(
    `${LEAGUES[0].sport}/${LEAGUES[0].league}`,
  );
  const [searchText, setSearchText] = useState<string>('');

  const [sport, league] = selectedLeagueKey.split('/');

  const { isLoading, data: games } = usePromise(getScoreboard, [sport, league, searchText], {
    execute: !!sport && !!league,
  });

  return (
    <List
      isLoading={isLoading}
      onSearchTextChange={setSearchText}
      searchBarPlaceholder="Filter by team..."
      throttle
      searchBarAccessory={
        <List.Dropdown
          tooltip="Select League"
          value={selectedLeagueKey}
          onChange={setSelectedLeagueKey}
        >
          {LEAGUES.map((l) => (
            <List.Dropdown.Item
              key={`${l.sport}/${l.league}`}
              title={l.name}
              value={`${l.sport}/${l.league}`}
            />
          ))}
        </List.Dropdown>
      }
    >
      <List.EmptyView
        title="No games found"
        description="Try changing the league or search query"
      />
      {games?.map((game) => (
        <GameListItem key={game.id} game={game} sport={sport} league={league} />
      ))}
    </List>
  );
}
