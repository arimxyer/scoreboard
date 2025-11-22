import fetch from "node-fetch";

async function inspectGameData() {
    // Example Game ID (we can get this from the scoreboard, but hardcoding one for inspection)
    // Using a recent NBA game ID or similar if known, otherwise fetching scoreboard first to get an ID.

    console.log("Fetching scoreboard to get a game ID...");
    const scoreboardUrl = "http://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard";
    const scoreboardRes = await fetch(scoreboardUrl);
    const scoreboardData = await scoreboardRes.json();

    // @ts-ignore
    const gameId = scoreboardData.events?.[0]?.id;

    if (!gameId) {
        console.log("No games found to inspect.");
        return;
    }

    console.log(`Inspecting Game ID: ${gameId}`);

    // Fetch Game Summary
    const summaryUrl = `http://site.api.espn.com/apis/site/v2/sports/basketball/nba/summary?event=${gameId}`;
    const summaryRes = await fetch(summaryUrl);
    const summaryData = await summaryRes.json();

    console.log("--- LEADERS ---");
    // @ts-ignore
    console.log(JSON.stringify(summaryData.leaders, null, 2));

    console.log("--- BOXSCORE ---");
    // @ts-ignore
    console.log(JSON.stringify(summaryData.boxscore, null, 2));

    console.log("--- WIN PROBABILITY ---");
    // @ts-ignore
    console.log(JSON.stringify(summaryData.winProbability, null, 2));

    console.log("--- ODDS (Pickcenter) ---");
    // @ts-ignore
    console.log(JSON.stringify(summaryData.pickcenter, null, 2));
}

inspectGameData();
