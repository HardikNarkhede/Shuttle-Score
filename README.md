# Shuttle Score

When I play one-on-one badminton, there's usually nobody around to keep score.
So I made a scorer for my Galaxy Watch 46mm (SM-R800).
Between rallies I swipe or turn the bezel, and the watch keeps the score and tracks who serves.
It runs on the watch by itself as a Tizen web app, so I don't need my phone on court.

<p align="center"><img src="docs/shuttle-score-demo.gif" width="360" alt="Shuttle Score demo on a Galaxy Watch: setup, swipe scoring, undo, the end screen and light mode"></p>

<p align="center"><a href="docs/shuttle-score-demo.mp4">Full demo video (MP4, 34 s)</a></p>

The demo covers setup, swipe and tap scoring, undo and redo, the end screen, inverted swipes and light mode.
It is an animation drawn from the app's layout on an illustrated watch, not a screen recording.

## What it does

- Score by swiping, tapping a half of the screen, or turning the rotating bezel.
- Hold the centre button to undo. Undo goes all the way back to 0-0, and a tap brings a point back.
- Badminton rules are built in: rally scoring, win by 2, a point cap, serve side and a "Change ends" buzz.
- The layout is made for the 360 x 360 round screen, with light and dark themes.
- Plain ES5 with no dependencies. The scoring and gesture logic are pure functions with Node tests.

## Controls

The screen is split diagonally. Blue (you) is the bottom half, nearest you. Orange (them) is the top half.

| Action | Result |
| --- | --- |
| Swipe **down** (toward blue) | Point to you |
| Swipe **up** (toward orange) | Point to them |
| Tap the blue or orange half | Point to that side |
| Turn the bezel clockwise | Point to you |
| Turn the bezel counter-clockwise | Point to them |
| Hold the centre button for 0.6 s | Undo the last point |
| Tap the centre button within 4 s of an undo | Redo |
| Back button | Open setup (the match is kept) |

- The setup screen can invert the swipe direction (`SWIPE ↓ = ME` or `SWIPE ↑ = ME`).
- Swipes that start within about 32 px of the rim are ignored. This avoids clashing with the watch's own edge gestures.
- Diagonal drags and very short swipes do nothing, so a sweaty brush won't score.
- Bezel clicks within 150 ms of each other count once, so a fast flick can't score twice.

**Setup screen:** set points per game with the `-` and `+` buttons, the bezel, or the 11, 15 and 21 presets.
It also holds the swipe direction and the theme.
`Start match` begins a new game, and `Resume` returns to a match in progress.

**End screen:** shows the winner and final score.
`Start over` keeps the same point limit, `New match` goes back to setup, and `Undo last point` reopens the game.

## Rules

- Rally scoring with one game per match. `GAMES_TO_WIN` in `js/engine.js` switches it to best of 3.
- First to the point limit wins, by 2 points, with a cap at the limit plus 9. So 21 caps at 30, 15 at 24 and 11 at 20.
- The rally winner serves. The serve court shows as RIGHT on an even score and LEFT on an odd score.
- The watch vibrates on every point. It buzzes "Change ends" when the leader first reaches the midpoint, such as 11 in a game to 21.
- The match is saved on the watch, so leaving the app loses nothing. The screen stays on while the app is open.

## Project layout

```
config.xml        Tizen app manifest (package ShtlScor01, app id ShtlScor01.ShuttleScore)
index.html        Score, setup and end screens
css/style.css     Layout for the 360 x 360 round screen, dark and light themes
js/engine.js      Scoring rules and undo/redo (pure logic, no DOM)
js/gesture.js     Tap, swipe and rim swipe classification (pure logic, no DOM)
js/app.js         Connects touch, bezel, back key and storage to the engine
fonts/            Chakra Petch (500, 600, 700), bundled so it works offline
icon.png          App icon
docs/             Demo GIF and video (not packaged for the watch)
tests/            Node tests for the engine and gestures
```

The typeface is [Chakra Petch](https://github.com/m4rc1e/Chakra-Petch), used under the SIL Open Font License 1.1.
The license is in `fonts/OFL.txt`.

## Run the tests

You need Node.js (any recent version).

```
npm test
```

You can also open `index.html` in a desktop browser at 360 x 360 and click through it. Mouse drags act as swipes.

## Install on the watch from Windows

You need Tizen Studio on a Windows PC, the watch, and both on the same 2.4 GHz Wi-Fi network.

### 1. Prepare the watch

1. Settings > About watch > Software > tap **Software version** 5 times to turn on developer mode.
2. Settings > About watch > turn **Debugging** on.
3. Connect the watch to 2.4 GHz Wi-Fi and set Wi-Fi to **Always on**. Turn Bluetooth off for the install, then restart the watch.
4. Note the watch's IP address under Settings > Connections > Wi-Fi > your network.

### 2. Install Tizen Studio

1. Download Tizen Studio (with IDE) for Windows from the Tizen developer site. Install it, for example to `C:\tizen-studio`.
2. Open **Package Manager** and install:
   - Main SDK: **Wearable 5.5** (Tizen SDK tools and Web app development)
   - Extension SDK: **Samsung Certificate Extension**, plus **Samsung Wearable Extension** if it is listed
3. For the command line, add `C:\tizen-studio\tools` and `C:\tizen-studio\tools\ide\bin` to your `PATH`.

### 3. Connect to the watch

```
sdb connect <watch-ip>:26101
sdb devices
```

Accept the prompt on the watch quickly. `sdb devices` should list the watch, for example `192.168.1.50:26101   device   SM-R800`.
You can also connect in Tizen Studio: Tools > Device Manager > Remote Device Manager > `+`. Enter the IP and port 26101, then switch it on.

### 4. Create a Samsung certificate (one time)

1. Tizen Studio > Tools > **Certificate Manager** > `+` > **Samsung** > device type **Mobile / Wearable**.
2. Name the profile `court`.
3. Create a new **author certificate** and sign in with your Samsung account when asked.
4. Create a **distributor certificate**. With the watch connected, its DUID fills in automatically. Keep it in the list.

Samsung has retired some of its Tizen certificate pages, but certificate creation in Tizen Studio is still reported to work.
If the Samsung sign-in window is blank, forum posts say that setting the PC date back and retrying helps.

### 5. Build, sign and install

**Command line**, from the project folder:

```
tizen build-web -e "tests/*" -e "docs/*" -e "*.md" -e "package.json" -- .
tizen package -t wgt -s court -- .buildResult
tizen install -n ShuttleScore.wgt -s <watch-ip>:26101 -- .buildResult
```

If your CLI version rejects the `-e` flags, drop them. Move `docs/` out of the folder first so the demo video stays out of the watch package.
If `tizen install` fails, use `sdb install .buildResult\ShuttleScore.wgt` instead.

**Tizen Studio GUI:** File > New > Tizen Project > Template > **Wearable 5.5** > Web Application > **Basic UI**.
Name it `ShuttleScore`, delete its generated files and copy this repo's files in, including `config.xml`.
Then right-click the project > **Run As > Tizen Web Application**.

Shuttle Score then shows up in the watch's app list, and the PC is no longer needed. You can turn Debugging off afterwards.

## Troubleshooting

- **`sdb connect` times out:** check that both devices are on the same 2.4 GHz network, Debugging is on and Bluetooth is off. Then restart the watch.
- **Signature or certificate error on install:** the distributor certificate must include this watch's DUID. Recreate it with the watch connected.
- **Swipes feel too sensitive or too stiff:** tune `MIN_SWIPE`, `EDGE` and `MAX_TAP` at the top of `js/gesture.js`.

## Status

Early version. The engine and gesture tests pass, and the full app passes a scripted run in Node.
The touch, bezel and back key handling have not been tested on a real watch yet.
