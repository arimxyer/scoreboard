import { List } from '@raycast/api';
import { useState, useMemo } from 'react';
import React from 'react';
import { getScoreboard, LEAGUES, ScoreboardOptions } from './api/espn';
import GameListItem from './components/GameListItem';
import { usePromise } from '@raycast/utils';
import { format, getYear, addDays, subDays } from 'date-fns';
import { NFLSeasonType, getWeekDates } from './utils/dateHelpers';

export default function Command() {
  const [selectedLeagueKey, setSelectedLeagueKey] = useState<string>(
    `${LEAGUES[0].sport}/${LEAGUES[0].league}`,
  );
  const [searchText, setSearchText] = useState<string>('');

  // Date navigation state
  const [selectedDate, setSelectedDate] = useState<string>(format(new Date(), 'yyyyMMdd'));
  const [selectedWeek, setSelectedWeek] = useState<number | null>(null);
  const [selectedSeasonType, setSelectedSeasonType] = useState<number>(NFLSeasonType.RegularSeason);
  const [dateMode, setDateMode] = useState<'daily' | 'weekly'>('daily');

  const [sport, league] = selectedLeagueKey.split('/');

  // Determine if current league is football
  const isFootball = useMemo(() => {
    return sport === 'football';
  }, [sport]);

  // Current season year
  const currentSeason = useMemo(() => {
    return getYear(new Date());
  }, []);

  // Build scoreboard options based on date mode
  const scoreboardOptions = useMemo<ScoreboardOptions | undefined>(() => {
    if (dateMode === 'weekly' && selectedWeek !== null) {
      // Week-based query for football
      return {
        week: selectedWeek,
        seasonType: selectedSeasonType,
        season: currentSeason,
      };
    } else if (dateMode === 'daily' && selectedDate) {
      // Daily date query
      return {
        date: selectedDate,
      };
    }
    return undefined;
  }, [dateMode, selectedDate, selectedWeek, selectedSeasonType, currentSeason]);

  const { isLoading, data: games } = usePromise(
    getScoreboard,
    [sport, league, searchText, scoreboardOptions],
    {
      execute: !!sport && !!league,
    },
  );

  // Navigation callbacks
  const handlePreviousDate = () => {
    if (dateMode === 'weekly' && selectedWeek !== null) {
      // Previous week for football
      setSelectedWeek((prev) => Math.max(1, (prev || 1) - 1));
    } else {
      // Previous day for other sports
      const currentDate = new Date(
        parseInt(selectedDate.substring(0, 4)),
        parseInt(selectedDate.substring(4, 6)) - 1,
        parseInt(selectedDate.substring(6, 8)),
      );
      const previousDate = subDays(currentDate, 1);
      setSelectedDate(format(previousDate, 'yyyyMMdd'));
    }
  };

  const handleNextDate = () => {
    if (dateMode === 'weekly' && selectedWeek !== null) {
      // Next week for football
      const maxWeek = selectedSeasonType === NFLSeasonType.RegularSeason ? 18 : 4;
      setSelectedWeek((prev) => Math.min(maxWeek, (prev || 1) + 1));
    } else {
      // Next day for other sports
      const currentDate = new Date(
        parseInt(selectedDate.substring(0, 4)),
        parseInt(selectedDate.substring(4, 6)) - 1,
        parseInt(selectedDate.substring(6, 8)),
      );
      const nextDate = addDays(currentDate, 1);
      setSelectedDate(format(nextDate, 'yyyyMMdd'));
    }
  };

  const handlePickDate = (date: Date | null) => {
    if (date) {
      setSelectedDate(format(date, 'yyyyMMdd'));
      setDateMode('daily');
      setSelectedWeek(null);
    }
  };

  // Group games by day for football weekly view
  const gamesByDay = useMemo(() => {
    if (!games || games.length === 0) {
      return {};
    }

    // If football in weekly mode, group by day
    if (isFootball && dateMode === 'weekly') {
      return games.reduce(
        (acc, game) => {
          const gameDate = new Date(game.date);
          const dayKey = format(gameDate, 'EEEE M/d');
          if (!acc[dayKey]) {
            acc[dayKey] = [];
          }
          acc[dayKey].push(game);
          return acc;
        },
        {} as Record<string, typeof games>,
      );
    }

    // For non-football or daily mode, return all games in single group
    return { 'All Games': games };
  }, [games, isFootball, dateMode]);

  return (
    <List
      isLoading={isLoading}
      onSearchTextChange={setSearchText}
      searchBarPlaceholder="Filter by team..."
      throttle
      searchBarAccessory={
        <React.Fragment>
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

          {isFootball ? (
            // Football: Week dropdown
            <List.Dropdown
              tooltip="Select Week"
              value={
                dateMode === 'weekly' && selectedWeek
                  ? `${selectedWeek}-${selectedSeasonType}`
                  : 'today'
              }
              onChange={(value) => {
                if (value === 'today') {
                  setDateMode('daily');
                  setSelectedDate(format(new Date(), 'yyyyMMdd'));
                  setSelectedWeek(null);
                } else {
                  const [week, seasonType] = value.split('-').map(Number);
                  setSelectedWeek(week);
                  setSelectedSeasonType(seasonType);
                  setDateMode('weekly');
                }
              }}
            >
              <List.Dropdown.Item title="Today's Games" value="today" />
              <List.Dropdown.Section title="Regular Season">
                {Array.from({ length: 18 }, (_, i) => (
                  <List.Dropdown.Item
                    key={`week-${i + 1}`}
                    title={`Week ${i + 1}`}
                    value={`${i + 1}-${NFLSeasonType.RegularSeason}`}
                  />
                ))}
              </List.Dropdown.Section>
              <List.Dropdown.Section title="Postseason">
                <List.Dropdown.Item title="Wild Card" value={`1-${NFLSeasonType.Postseason}`} />
                <List.Dropdown.Item title="Divisional" value={`2-${NFLSeasonType.Postseason}`} />
                <List.Dropdown.Item title="Conference" value={`3-${NFLSeasonType.Postseason}`} />
                <List.Dropdown.Item title="Super Bowl" value={`4-${NFLSeasonType.Postseason}`} />
              </List.Dropdown.Section>
            </List.Dropdown>
          ) : (
            // Other Sports: Date dropdown
            <List.Dropdown
              tooltip="Select Date"
              value={selectedDate}
              onChange={(value) => {
                setSelectedDate(value);
                setDateMode('daily');
                setSelectedWeek(null);
              }}
            >
              <List.Dropdown.Section title="Quick Dates">
                <List.Dropdown.Item title="Today" value={format(new Date(), 'yyyyMMdd')} />
                <List.Dropdown.Item
                  title="Yesterday"
                  value={format(subDays(new Date(), 1), 'yyyyMMdd')}
                />
                <List.Dropdown.Item
                  title="Tomorrow"
                  value={format(addDays(new Date(), 1), 'yyyyMMdd')}
                />
              </List.Dropdown.Section>
              <List.Dropdown.Section title="This Week">
                {getWeekDates(new Date()).map((date) => (
                  <List.Dropdown.Item
                    key={format(date, 'yyyyMMdd')}
                    title={format(date, 'EEEE M/d')}
                    value={format(date, 'yyyyMMdd')}
                  />
                ))}
              </List.Dropdown.Section>
            </List.Dropdown>
          )}
        </React.Fragment>
      }
    >
      <List.EmptyView
        title="No games found"
        description="Try changing the league or search query"
      />
      {Object.entries(gamesByDay).map(([day, dayGames]) => {
        // If only one group and it's "All Games", don't use section
        if (day === 'All Games' && Object.keys(gamesByDay).length === 1) {
          return dayGames.map((game) => (
            <GameListItem
              key={game.id}
              game={game}
              sport={sport}
              league={league}
              onPreviousDate={handlePreviousDate}
              onNextDate={handleNextDate}
              onPickDate={handlePickDate}
              dateMode={dateMode}
            />
          ));
        }

        // Use List.Section for grouped games
        return (
          <List.Section
            key={day}
            title={day}
            subtitle={`${dayGames.length} game${dayGames.length !== 1 ? 's' : ''}`}
          >
            {dayGames.map((game) => (
              <GameListItem
                key={game.id}
                game={game}
                sport={sport}
                league={league}
                onPreviousDate={handlePreviousDate}
                onNextDate={handleNextDate}
                onPickDate={handlePickDate}
                dateMode={dateMode}
              />
            ))}
          </List.Section>
        );
      })}
    </List>
  );
}
