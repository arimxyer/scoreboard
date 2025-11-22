import { getGameSummary, LEAGUES, getScoreboard } from './src/api/espn';

async function debug() {
    console.log("Fetching scoreboard...");
    const league = LEAGUES[0]; // NFL
    const games = await getScoreboard(league.sport, league.league);

    if (games.length === 0) {
        console.log("No games found.");
        return;
    }

    const gameId = games[0].id;
    console.log(`Fetching summary for game ${gameId}...`);

    const summary = await getGameSummary(league.sport, league.league, gameId);

    if (!summary) {
        console.error("Summary is null");
        return;
    }

    console.log("Summary fetched successfully.");

    // Check for properties accessed in GameDetail
    if (summary.leaders) {
        console.log("Leaders found:", summary.leaders.length);
    } else {
        console.log("No leaders found.");
    }

    if (summary.boxscore?.teams) {
        console.log("Boxscore teams found:", summary.boxscore.teams.length);
        summary.boxscore.teams.forEach((t: any, i: number) => {
            console.log(`Team ${i} stats:`, t.statistics?.length);
        });
    } else {
        console.log("No boxscore teams found.");
    }

    if (summary.boxscore?.players) {
        console.log("Boxscore players found:", summary.boxscore.players.length);
    } else {
        console.log("No boxscore players found.");
    }

    if (summary.pickcenter) {
        console.log("Pickcenter (Odds) found:", summary.pickcenter.length);
    }
}

debug().catch(console.error);
