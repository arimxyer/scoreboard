/**
 * Deep dive into NFL data to find position information
 */

const BASE_URL = 'http://site.api.espn.com/apis/site/v2/sports';

async function testNFLPosition() {
  try {
    // Get NFL scoreboard
    const scoreboardUrl = `${BASE_URL}/football/nfl/scoreboard`;
    const scoreboardResponse = await fetch(scoreboardUrl);
    const scoreboardData = await scoreboardResponse.json();

    const game = scoreboardData.events[0];
    console.log(`Game: ${game.name}`);

    // Get game summary
    const summaryUrl = `${BASE_URL}/football/nfl/summary?event=${game.id}`;
    const summaryResponse = await fetch(summaryUrl);
    const summaryData = await summaryResponse.json();

    console.log('\n=== CHECKING FOR POSITION DATA ===\n');

    // Check if there's a roster section
    if (summaryData.rosters) {
      console.log('✅ Found rosters section!');
      console.log(JSON.stringify(summaryData.rosters[0], null, 2));
    }

    // Check if there's player info at the top level
    if (summaryData.players) {
      console.log('✅ Found players section!');
      console.log(JSON.stringify(summaryData.players[0], null, 2));
    }

    // Check the boxscore passing category with full detail
    const passing = summaryData.boxscore.players[0].statistics.find(s => s.name === 'passing');
    console.log('\n=== PASSING CATEGORY - FULL FIRST ATHLETE ===');
    console.log(JSON.stringify(passing.athletes[0], null, 2));

    // Try fetching a specific player's info
    const playerId = passing.athletes[0].athlete.id;
    console.log(`\n=== FETCHING INDIVIDUAL PLAYER DATA (ID: ${playerId}) ===`);

    try {
      const playerUrl = `http://sports.core.api.espn.com/v2/sports/football/leagues/nfl/athletes/${playerId}`;
      const playerResponse = await fetch(playerUrl);
      const playerData = await playerResponse.json();

      console.log('\nPlayer Data:');
      console.log(JSON.stringify(playerData, null, 2));
    } catch (e) {
      console.log('❌ Could not fetch individual player data:', e.message);
    }

  } catch (error) {
    console.error('Error:', error);
  }
}

testNFLPosition();
