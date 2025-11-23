/**
 * Test script to check what player and team data ESPN API returns for all leagues
 */

const BASE_URL = 'http://site.api.espn.com/apis/site/v2/sports';

const LEAGUES = [
  { name: 'NFL', sport: 'football', league: 'nfl' },
  { name: 'NBA', sport: 'basketball', league: 'nba' },
  { name: 'MLB', sport: 'baseball', league: 'mlb' },
  { name: 'NHL', sport: 'hockey', league: 'nhl' },
  { name: 'College Football', sport: 'football', league: 'college-football' },
  { name: 'College Basketball', sport: 'basketball', league: 'mens-college-basketball' },
  { name: 'Soccer (EPL)', sport: 'soccer', league: 'eng.1' },
];

async function testLeague(leagueInfo) {
  console.log('\n' + '='.repeat(80));
  console.log(`TESTING: ${leagueInfo.name} (${leagueInfo.sport}/${leagueInfo.league})`);
  console.log('='.repeat(80));

  try {
    // Get scoreboard
    const scoreboardUrl = `${BASE_URL}/${leagueInfo.sport}/${leagueInfo.league}/scoreboard`;
    const scoreboardResponse = await fetch(scoreboardUrl);
    const scoreboardData = await scoreboardResponse.json();

    if (!scoreboardData.events || scoreboardData.events.length === 0) {
      console.log('❌ No games found');
      return;
    }

    // Get first game
    const game = scoreboardData.events[0];
    console.log(`\n✅ Found game: ${game.name}`);
    console.log(`   Game ID: ${game.id}`);

    // Get game summary
    const summaryUrl = `${BASE_URL}/${leagueInfo.sport}/${leagueInfo.league}/summary?event=${game.id}`;
    const summaryResponse = await fetch(summaryUrl);
    const summaryData = await summaryResponse.json();

    // Check box score player data
    if (summaryData.boxscore && summaryData.boxscore.players) {
      console.log('\n📊 BOX SCORE - PLAYER DATA');
      console.log('-'.repeat(80));

      const teamPlayers = summaryData.boxscore.players[0];
      console.log(`Team: ${teamPlayers.team.displayName}`);

      console.log(`\nTotal Statistics Categories: ${teamPlayers.statistics.length}`);

      // Check ALL statistics categories
      teamPlayers.statistics.forEach((statCategory, idx) => {
        console.log(`\n--- Category ${idx + 1}: ${statCategory.name || 'Unnamed'} ---`);
        console.log(`Stat Labels: ${statCategory.labels.join(' | ')}`);

        if (statCategory.athletes.length > 0) {
          const firstAthlete = statCategory.athletes[0];
          console.log(`Sample Player: ${firstAthlete.athlete.displayName}`);
          console.log(`Available Fields: ${Object.keys(firstAthlete.athlete).join(', ')}`);

          // For the first category, show full object
          if (idx === 0) {
            console.log('\nFull Player Object:');
            console.log(JSON.stringify(firstAthlete.athlete, null, 2));
          }
        }
      });
    } else {
      console.log('\n❌ No player box score data available');
    }

    // Check box score team data
    if (summaryData.boxscore && summaryData.boxscore.teams) {
      console.log('\n📊 BOX SCORE - TEAM DATA');
      console.log('-'.repeat(80));

      const firstTeam = summaryData.boxscore.teams[0];
      console.log(`Team: ${firstTeam.team.displayName}`);

      console.log('\nSample Team Statistics Object:');
      console.log(JSON.stringify(firstTeam.statistics[0], null, 2));

      console.log('\nAll Team Stats Available:');
      firstTeam.statistics.forEach(stat => {
        console.log(`  - ${stat.label}: ${stat.displayValue}`);
      });
    } else {
      console.log('\n❌ No team box score data available');
    }

  } catch (error) {
    console.error(`\n❌ Error testing ${leagueInfo.name}:`, error.message);
  }
}

async function testAllLeagues() {
  console.log('🏈🏀⚾🏒⚽ TESTING ALL LEAGUES FOR PLAYER & TEAM DATA');

  // Just test NFL for now to investigate position data
  const nflOnly = LEAGUES.filter(l => l.league === 'nfl');

  for (const league of nflOnly) {
    await testLeague(league);
  }

  console.log('\n' + '='.repeat(80));
  console.log('✅ TESTING COMPLETE');
  console.log('='.repeat(80));
}

testAllLeagues();
