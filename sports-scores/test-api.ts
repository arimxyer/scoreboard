import { getScoreboard, LEAGUES } from "./src/api/espn";

async function test() {
    console.log("Testing ESPN API...");

    for (const league of LEAGUES) {
        console.log(`\nFetching scores for ${league.name}...`);
        const games = await getScoreboard(league.sport, league.league);
        console.log(`Found ${games.length} games.`);

        if (games.length > 0) {
            const game = games[0];
            console.log(`Sample Game: ${game.name}`);
            console.log(`Status: ${game.status.type.detail}`);
            console.log(`Score: ${game.competitions[0].competitors[0].team.abbreviation} ${game.competitions[0].competitors[0].score} - ${game.competitions[0].competitors[1].team.abbreviation} ${game.competitions[0].competitors[1].score}`);
        }
    }
}

test();
