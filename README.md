<p align="center">
  <img src="assets/command-icon.png" width="128" height="128" alt="ScoreBoard Logo">
</p>

# ScoreBoard

Check live sports scores and schedules directly from Raycast.


<p align="center">
  <img src="media/main-view-list.png" alt="Main View" width="600">
</p>

<p align="center">
  <img src="media/finalized-game-detail.png" alt="Game Details" width="600">
</p>

## Features

- **Multi-Sport Support**: Browse scores for NFL, NBA, MLB, NHL, NCAA Football (CFB), NCAA Basketball (CBB), and Soccer (EPL)
- **Live Updates**: View real-time scores with period/quarter information
- **Game Details**: Access comprehensive game information including team stats, box scores, and broadcast details
- **Smart Navigation**: Navigate between dates to see upcoming games, past results, and current scores
- **Quick Search**: Find teams across all leagues instantly
- **League Filtering**: Filter by specific sport or view all leagues together
- **ESPN Integration**: Direct links to detailed game information on ESPN

## Usage

Simply open Raycast and type "Scores" to get started. No configuration or API keys required!

## Supported Leagues

- 🏈 NFL (National Football League)
- 🏀 NBA (National Basketball Association)
- ⚾ MLB (Major League Baseball)
- 🏒 NHL (National Hockey League)
- 🏈 NCAA Football (College Football)
- 🏀 NCAA Basketball (Men's College Basketball)
- ⚽ Soccer (English Premier League)

## (Quick) Manual Installation

This extension can be installed directly from source:

**Step 1:** Run the following command in your terminal (in a location of your choice - be sure to remember the path):

```bash
git clone https://github.com/ari1110/scoreboard.git && cd scoreboard && npm install && npm run build
```

**Step 2:** Open Raycast and search for "Import Extensions"

**Step 3:** Find the path to the cloned `scoreboard` repo and choose it. 

**Step 4:** The extension will now be available in Raycast.

## Uninstallation

To uninstall the extension: 

**Step 1:** Open Raycast and search for "Manage Extensions". 

**Step 2:** Find "ScoreBoard", and hit "Actions" (or Ctrl(CMD)+k) 

**Step 3:** Scroll down to the "Danger Zone" section and select "Uninstall Extension".

## Data Source

All game data is provided by ESPN's public API.
