import { List } from '@raycast/api';
import { useState, useMemo } from 'react';
import React from 'react';
import {
  getScoreboard,
  LEAGUES,
  ScoreboardOptions,
  getTeamByName,
  getTeamSchedule,
} from './api/espn';
import GameListItem from './components/GameListItem';
import { usePromise } from '@raycast/utils';
import { format, getYear, addDays, subDays } from 'date-fns';
import { NFLSeasonType, getWeekDates, getCurrentNFLWeek } from './utils/dateHelpers';
import { parseSearchQuery, getSearchHints } from './utils/searchParser';
import { findMostRecentGame, findNextGame } from './utils/scheduleHelpers';
import { Game, Competitor } from './types';

export default function Command() {
  const [searchText, setSearchText] = useState<string>('');

  // Date navigation state
  const [selectedDate, setSelectedDate] = useState<string>(format(new Date(), 'yyyyMMdd'));
  const [selectedWeek, setSelectedWeek] = useState<number | null>(null);
  const [selectedSeasonType, setSelectedSeasonType] = useState<number>(NFLSeasonType.RegularSeason);
  const [dateMode, setDateMode] = useState<'daily' | 'weekly'>('daily');

  // Parse search query
  const searchResult = useMemo(() => parseSearchQuery(searchText), [searchText]);

  // Current season year
  const currentSeason = useMemo(() => {
    return getYear(new Date());
  }, []);

  // Build scoreboard options based on date mode
  // Stringify to create stable key for preventing unnecessary refetches
  const scoreboardOptionsKey = useMemo(() => {
    if (dateMode === 'weekly' && selectedWeek !== null) {
      return `week:${selectedWeek}:${selectedSeasonType}:${currentSeason}`;
    } else if (dateMode === 'daily' && selectedDate) {
      return `date:${selectedDate}`;
    }
    return 'undefined';
  }, [dateMode, selectedDate, selectedWeek, selectedSeasonType, currentSeason]);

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
  }, [scoreboardOptionsKey]);

  // Fetch all leagues in parallel
  const { isLoading, data: allLeaguesGames } = usePromise(
    async (options: ScoreboardOptions | undefined) => {
      try {
        const results = await Promise.all(
          LEAGUES.map((league) => getScoreboard(league.sport, league.league, undefined, options)),
        );
        return LEAGUES.map((league, i) => ({
          league,
          games: results[i],
        }));
      } catch (err) {
        console.error('Error fetching scoreboard data:', err);
        // Return empty results on error rather than crashing
        return LEAGUES.map((league) => ({
          league,
          games: [],
        }));
      }
    },
    [scoreboardOptions],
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

  // Group and filter games by league
  const gamesByLeague = useMemo(() => {
    if (!allLeaguesGames) return [];

    let leaguesData = allLeaguesGames
      .map(({ league, games }) => {
        // Sort games by time within league
        const sortedGames = [...games].sort(
          (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
        );

        return {
          league,
          games: sortedGames,
          count: sortedGames.length,
        };
      })
      .filter((lg) => lg.count > 0); // Only show leagues with games

    // Apply search filter
    if (searchResult.type === 'league') {
      // Show only specific league
      leaguesData = leaguesData.filter(
        (lg) => `${lg.league.sport}/${lg.league.league}` === searchResult.league,
      );
    } else if (searchResult.type === 'team' || searchResult.type === 'combined') {
      // If combined, first filter to specific league
      if (searchResult.type === 'combined') {
        leaguesData = leaguesData.filter(
          (lg) => `${lg.league.sport}/${lg.league.league}` === searchResult.league,
        );
      }

      // Then filter games by team
      leaguesData = leaguesData
        .map((lg) => {
          const filteredGames = lg.games.filter((game) =>
            game.competitions[0].competitors.some(
              (comp: Competitor) =>
                comp.team.displayName.toLowerCase().includes(searchResult.teamQuery || '') ||
                comp.team.abbreviation.toLowerCase().includes(searchResult.teamQuery || ''),
            ),
          );
          return {
            ...lg,
            games: filteredGames,
            count: filteredGames.length,
          };
        })
        .filter((lg) => lg.count > 0);
    }

    return leaguesData;
  }, [allLeaguesGames, searchResult]);

  // Check if we need to fetch team schedule (when team search returns no games)
  const shouldFetchTeamSchedule = useMemo(() => {
    return Boolean(
      (searchResult.type === 'team' || searchResult.type === 'combined') &&
        gamesByLeague.length === 0 &&
        searchResult.teamQuery,
    );
  }, [searchResult, gamesByLeague]);

  // Fetch team schedule if needed
  const { data: teamScheduleData } = usePromise(
    async (shouldFetch: boolean, teamQuery: string, searchType: string) => {
      if (!shouldFetch || !teamQuery) {
        return null;
      }

      // Try to find team in each league
      for (const league of LEAGUES) {
        // For combined search, only search in the specific league
        if (searchType === 'combined' && searchResult.league) {
          const [sport, leagueName] = searchResult.league.split('/');
          if (league.sport !== sport || league.league !== leagueName) {
            continue;
          }
        }

        const team = await getTeamByName(league.sport, league.league, teamQuery);
        if (team) {
          // Don't pass season parameter - let API return current active schedule
          const schedule = await getTeamSchedule(league.sport, league.league, team.id);
          return {
            league,
            schedule,
            teamName: team.displayName,
          };
        }
      }

      return null;
    },
    [shouldFetchTeamSchedule, searchResult.teamQuery ?? '', searchResult.type],
  );

  // Extract recent and next games from team schedule
  const teamRecentNext = useMemo(() => {
    if (!teamScheduleData?.schedule) {
      return null;
    }

    const recentGame = findMostRecentGame(teamScheduleData.schedule);
    const nextGame = findNextGame(teamScheduleData.schedule);

    if (!recentGame && !nextGame) {
      return null;
    }

    return {
      league: teamScheduleData.league,
      teamName: teamScheduleData.teamName,
      recentGame,
      nextGame,
    };
  }, [teamScheduleData]);

  // Group games by day for football weekly view
  const gamesByDay = useMemo(() => {
    // Weekly view - group football games by day
    if (dateMode === 'weekly' && selectedWeek !== null) {
      // Only include football leagues
      const footballLeagues = gamesByLeague.filter((lg) => lg.league.sport === 'football');

      // Combine all football games and group by day
      const allFootballGames = footballLeagues.flatMap((lg) => lg.games);

      if (allFootballGames.length === 0) {
        return {};
      }

      return allFootballGames.reduce(
        (acc, game) => {
          const gameDate = new Date(game.date);
          const dayKey = format(gameDate, 'EEEE M/d');
          if (!acc[dayKey]) {
            acc[dayKey] = [];
          }
          acc[dayKey].push(game);
          return acc;
        },
        {} as Record<string, Game[]>,
      );
    }

    // Daily mode or no week selected - return empty (use gamesByLeague instead)
    return {};
  }, [gamesByLeague, dateMode, selectedWeek]);

  return (
    <List
      isLoading={isLoading}
      onSearchTextChange={setSearchText}
      searchBarPlaceholder="Search leagues or teams (e.g., 'NBA', 'Lakers', 'nba:lakers')"
      throttle
      searchBarAccessory={
        <React.Fragment>
          {searchResult.type === 'league' && searchResult.league === 'football/nfl' ? (
            // NFL: Week dropdown with playoffs
            <List.Dropdown
              tooltip="Select Week"
              value={
                dateMode === 'weekly' && selectedWeek
                  ? `${selectedWeek}-${selectedSeasonType}`
                  : 'this-week'
              }
              onChange={(value) => {
                if (value === 'this-week') {
                  const currentWeek = getCurrentNFLWeek();
                  if (currentWeek) {
                    setSelectedWeek(currentWeek.week);
                    setSelectedSeasonType(currentWeek.seasonType);
                    setDateMode('weekly');
                  } else {
                    // Fallback to daily if no current week
                    setDateMode('daily');
                    setSelectedDate(format(new Date(), 'yyyyMMdd'));
                    setSelectedWeek(null);
                  }
                } else {
                  const [week, seasonType] = value.split('-').map(Number);
                  setSelectedWeek(week);
                  setSelectedSeasonType(seasonType);
                  setDateMode('weekly');
                }
              }}
            >
              <List.Dropdown.Item title="This Week" value="this-week" />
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
          ) : searchResult.type === 'league' &&
            searchResult.league === 'football/college-football' ? (
            // CFB: Week dropdown (regular season only)
            <List.Dropdown
              tooltip="Select Week"
              value={
                dateMode === 'weekly' && selectedWeek
                  ? `${selectedWeek}-${NFLSeasonType.RegularSeason}`
                  : 'this-week'
              }
              onChange={(value) => {
                if (value === 'this-week') {
                  const currentWeek = getCurrentNFLWeek();
                  if (currentWeek) {
                    setSelectedWeek(currentWeek.week);
                    setSelectedSeasonType(NFLSeasonType.RegularSeason);
                    setDateMode('weekly');
                  } else {
                    // Fallback to daily if no current week
                    setDateMode('daily');
                    setSelectedDate(format(new Date(), 'yyyyMMdd'));
                    setSelectedWeek(null);
                  }
                } else {
                  const [week] = value.split('-').map(Number);
                  setSelectedWeek(week);
                  setSelectedSeasonType(NFLSeasonType.RegularSeason);
                  setDateMode('weekly');
                }
              }}
            >
              <List.Dropdown.Item title="This Week" value="this-week" />
              <List.Dropdown.Section title="Regular Season">
                {Array.from({ length: 15 }, (_, i) => (
                  <List.Dropdown.Item
                    key={`week-${i + 1}`}
                    title={`Week ${i + 1}`}
                    value={`${i + 1}-${NFLSeasonType.RegularSeason}`}
                  />
                ))}
              </List.Dropdown.Section>
              <List.Dropdown.Section title="Postseason">
                <List.Dropdown.Item
                  title="Bowl Games"
                  value={`16-${NFLSeasonType.RegularSeason}`}
                />
                <List.Dropdown.Item
                  title="CFP Quarterfinals"
                  value={`17-${NFLSeasonType.RegularSeason}`}
                />
                <List.Dropdown.Item
                  title="CFP Semifinals"
                  value={`18-${NFLSeasonType.RegularSeason}`}
                />
                <List.Dropdown.Item
                  title="CFP Championship"
                  value={`19-${NFLSeasonType.RegularSeason}`}
                />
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
                {getWeekDates(new Date())
                  .filter((date) => {
                    const dateStr = format(date, 'yyyyMMdd');
                    const today = format(new Date(), 'yyyyMMdd');
                    const yesterday = format(subDays(new Date(), 1), 'yyyyMMdd');
                    const tomorrow = format(addDays(new Date(), 1), 'yyyyMMdd');
                    // Exclude dates already shown in Quick Dates
                    return dateStr !== today && dateStr !== yesterday && dateStr !== tomorrow;
                  })
                  .map((date) => (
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
      <List.EmptyView title="No games found" description={getSearchHints(searchText)} />

      {/* Team Schedule View - Recent and Next games */}
      {teamRecentNext && (
        <List.Section title={`${teamRecentNext.teamName} - Recent & Upcoming`}>
          {teamRecentNext.recentGame && (
            <GameListItem
              key={teamRecentNext.recentGame.id}
              game={teamRecentNext.recentGame}
              sport={teamRecentNext.league.sport}
              league={teamRecentNext.league.league}
              onPreviousDate={handlePreviousDate}
              onNextDate={handleNextDate}
              onPickDate={handlePickDate}
              dateMode={dateMode}
            />
          )}
          {teamRecentNext.nextGame && (
            <GameListItem
              key={teamRecentNext.nextGame.id}
              game={teamRecentNext.nextGame}
              sport={teamRecentNext.league.sport}
              league={teamRecentNext.league.league}
              onPreviousDate={handlePreviousDate}
              onNextDate={handleNextDate}
              onPickDate={handlePickDate}
              dateMode={dateMode}
            />
          )}
        </List.Section>
      )}

      {/* Football Weekly View - Games grouped by day */}
      {Object.keys(gamesByDay).length > 0 &&
        Object.entries(gamesByDay).map(([day, dayGames]) => {
          // Determine sport/league for these games (all football in weekly view)
          const footballLeague = LEAGUES.find((l) => l.sport === 'football') || LEAGUES[0];
          const games = dayGames as Game[];

          return (
            <List.Section
              key={day}
              title={day}
              subtitle={`${games.length} game${games.length !== 1 ? 's' : ''}`}
            >
              {games.map((game) => (
                <GameListItem
                  key={game.id}
                  game={game}
                  sport={footballLeague.sport}
                  league={footballLeague.league}
                  onPreviousDate={handlePreviousDate}
                  onNextDate={handleNextDate}
                  onPickDate={handlePickDate}
                  dateMode={dateMode}
                />
              ))}
            </List.Section>
          );
        })}

      {/* Regular View - All leagues as sections */}
      {Object.keys(gamesByDay).length === 0 &&
        gamesByLeague.map(({ league, games, count }) => (
          <List.Section
            key={`${league.sport}/${league.league}`}
            title={league.name}
            subtitle={`${count} game${count !== 1 ? 's' : ''}`}
          >
            {games.map((game) => (
              <GameListItem
                key={game.id}
                game={game}
                sport={league.sport}
                league={league.league}
                onPreviousDate={handlePreviousDate}
                onNextDate={handleNextDate}
                onPickDate={handlePickDate}
                dateMode={dateMode}
              />
            ))}
          </List.Section>
        ))}
    </List>
  );
}
