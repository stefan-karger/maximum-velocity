# How it works

[← Back to the overview](../README.md)

- [Build and run](#build-and-run)
- [Where to find what](#where-to-find-what)
- [The race](#the-race)
- [The worlds](#the-worlds)
- [The picture](#the-picture)
- [Music and sounds](#music-and-sounds)
- [Screens and menus](#screens-and-menus)
- [Add your own](#add-your-own)
- [Test and measure](#test-and-measure), [URL parameters](#url-parameters)

## Build and run

You need Node 24 or newer.

```sh
npm install
npm run dev      # http://localhost:5188
npm run build    # static files in dist/, runs on any web server
```

To test on your own phone, run `npm run dev -- --host` and open the address it prints on the same Wi-Fi. Code comments and test names are in German.

## Where to find what

| Path | Contents |
| --- | --- |
| `src/worlds/` | One folder per track: layout, road and everything around it; `index.ts` is the list the track selection shows |
| `src/vehicles/` | One folder per glider: handling values, model, textures |
| `src/track/` | What every track is built on: drawing tools, B-spline, queries such as "which surface is below this point" |
| `src/sim/` | Physics, racing line, drivers, collisions, race rules. No rendering, deterministic, 120 ticks per second |
| `src/render/` | Road, camera, effects, image pipeline, quality control |
| `src/screens/` | One file or folder per screen: start screen with the three cards, choosing a track, choosing a glider, the race, the standings, the ceremony |
| `src/app/` | The frame around the screens: start, loop, image output, quality, fades, URL options, settings, best times, what is being played and what the browser remembers |
| `src/audio/` | Music with its songs, sounds with their packs, volume switch |
| `src/texts/` | Every word on the screen, one file per language |
| `src/game/` | Keyboard, gamepad and touch input, layout and HUD, energy warning, the field of rivals, the points of the cup, everything that comes with a built track |
| `scripts/` | Telemetry, performance, scoring of glider, city and phone layout, browser tests, pictures for the README and these pages |
| `tools/blender/` | Builds Parallax, Undertow and Longshot and bakes the detail textures of all gliders, only needed if you change one |
| `tools/audio/` | Packs single sounds into the files the game loads, only needed if you change one |
| `dev/` | Viewers for the gliders and the environment |
| `docs/` | The pages you are reading, [measurable goals](GOALS.md) and [known issues](KNOWN_ISSUES.md) |

## The race

**Physics.** On the ground, a magnetic field holds the glider to the surface. Velocity and nose lie in the tangent plane and the surface normal is carried along in every tick, so wall rides and the barrel roll cost no speed. Grip turns the velocity towards the nose, with a cap on lateral acceleration: boost, and you drift wider. In the air it follows a ballistic arc with adjustable gravity, and below the road the pillars and buildings are solid. The tuning values of each glider are in its `handling.ts` under `src/vehicles/`; `src/sim/params.ts` says what they mean. `node scripts/bench-gliders.ts` lets the same driver lap every track with every glider.

**Rivals.** While loading, `src/sim/racing-line.ts` computes a racing line in about 40 ms: as little curvature as possible, a short path, across all boost pads, plus a second line over the recharge strips. `src/sim/driver.ts` follows it with the same inputs a human has: steering, strafe, throttle and boost. It fires the boost when the road is clear and the last one is used up, and picks up energy when a recharge strip is worth it. `src/sim/traffic.ts` is its pair of eyes: 20 times a second it chooses the clearest of 17 lanes beside the racing line, avoids, overtakes, or lifts off when there is no way through.

`src/game/drivers.ts` describes driving styles and classes. They only change decisions such as distance, aggression and pauses between boosts, never the physics. They also say who drives which glider. Mistakes come from `src/sim/nerves.ts`: a jerk at the wheel, braking too early, boosting right before a corner. At the start each of them draws whether to try a rocket start and whether it goes wrong.

**Collisions.** `src/sim/contact.ts` treats all gliders as capsules in track coordinates, so it works on the wall and in the half-pipe just like on a straight. Impacts, energy loss, slipstream and the shockwave of a wreck are the same for everyone; the player is simply one of 30.

**Cup.** `src/game/cup.ts` holds the points, the four tracks and the rule for a tie; `src/app/session.ts` knows what is being played and saves the cup after every race as the plain order of arrival. Pause, results, standings and ceremony are HTML in one element, `src/game/panel.ts`, with one row of choices that works with keys, gamepad, mouse and thumbs. The race stands still behind it. The ceremony is not a video either: it is Nightpour Foundry with the light arch over its start straight, and the three gliders roll in on the real road.

**Best times.** `src/app/records.ts` keeps one list per track in the browser. If its storage is full or blocked, the list lives until you close the page.

## The worlds

**One world at a time.** `src/game/venue.ts` bundles everything that belongs to one track: world, road, rivals, race. `src/app/venues.ts` swaps the whole bundle while the picture is faded out. While you choose, a desktop keeps every world you have looked at ready; a phone and every race hold just one.

**Light.** At startup `glow.ts` in `src/worlds/saltglass/city/` collects the light of all signs, masts and arches along the track in a small table. The wet asphalt reflects what is really there, and `light.ts` next to it derives how brightly and in which colour the glider is lit at every point.

**Desert.** `src/worlds/mirage/desert/` computes the dunes from a few wave trains and cuts them back wherever the track needs room. The sun never moves, so the shadows of the dunes are calculated once and those of all buildings are rendered once into a depth map. During the race every pixel only looks them up.

**Polar night.** `src/worlds/moondog/polar/` stretches the glacier below the road like a cloth, farther out it turns into jagged ridges and a frozen sea. The moon stands still, so its shadows are calculated once, like those in the desert. The northern lights are a few long curtains that the graphics chip waves in a single draw call, and the ice on the road mirrors the same curtains in a simpler form. The race tells the world when the last lap begins, and that makes them grow.

**Steelworks.** `src/worlds/nightpour/works/` builds the plant from a few merged meshes. The steam is a texture on a handful of large sheets, and everything that heats up during the race reads the same small set of numbers from `heat.ts`: how far the fire has climbed, how far the light has travelled, how much of the road is hot. That keeps furnace, pipe, steam, sign and road in step, and the rules use the same hot lane you see.

**Weather.** `src/render/weather.ts` moves up to 2400 points through a box around the camera. The graphics chip works out every position from the time alone, so nothing is uploaded, and all of it is one draw call. Every world describes its own weather in a single line of `air.ts`. What drifts through a clear sky fades out as you speed up, only rain stays.

## The picture

**Image.** The scene is rendered into an HDR target, the glow is built from it in four steps, and one final pass does anti-aliasing, speed blur and colour conversion together. Materials output linear HDR: anything above a brightness of 1 glows. Haze is computed per vertex, and the city is merged into a few large meshes.

**Cel shading.** `src/render/cel.ts` draws an outline around every glider: the same mesh once more, slightly inflated and seen only from the inside. The line has a fixed width in metres, so it gets thinner with distance; depending on how wide the camera looks, it is gone after 50 to 80 metres. The hull material in `src/vehicles/shared/hull.ts` has a variant (`CEL`) with three light tones instead of a gradient. New hulls take the variant that is switched on, so nothing is compiled during a race. Only gliders are drawn this way, and the rear-view mirror shows them without the outline.

**Shadows.** `src/render/shadows.ts` lays a soft shadow below every glider. Its outline is drawn once from the real mesh and blurred, then a small patch bends along the road with it, in pipes and loops too. Where a sun or a moon stands in the sky, a second one falls to the side. All rivals together are one draw call.

**Light ribbons.** `src/render/ribbons.ts` gives each of the eight nearest rivals a ribbon. Its shape is a short list of points per glider that the graphics chip reads, so no geometry is uploaded during the race and all ribbons are one draw call.

**Rear-view mirror.** A second camera renders a small image 30 times a second, never in two frames in a row.

## Music and sounds

**Music.** `src/audio/music.ts` loads the songs in the background, the first one after your first key press or tap; the game never waits for them. If a download fails or gets stuck, `src/audio/fetch.ts` tries again on its own after 1, 3, 8 and then every 20 seconds, for songs and sounds alike. “Holding Pattern” plays from the start screen to the hangar, then the music fades over to the song of the track: “Neon Velocity” for Saltglass Barrage, “Polar Voltage” for Moondog Ridge, “Glass Dunes” for Mirage Meridian and “Molten Line” for Nightpour Foundry. It keeps playing in the standings and at the ceremony. While you are in the hangar or look at the standings, the next song is already loading. All files are equally loud. After its intro, a song loops over 50 to 81 bars; the seam is baked into the MP3 file. Every track lists its own songs in its `index.ts`, and each visit plays the next one. Phones never hold two songs in memory, so there one ends before the other begins.

**Sounds.** Impacts, engines, the announcer and the ambience of each track are recordings, packed into a few MP3 files under `src/audio/packs/`. `src/audio/stock.ts` loads them one after another in the background, 2 to 3 MB for a race, and the game never waits for them. For all signals such as the lights and the energy warning, and as a stand-in for engine, boost and impacts until the recordings are there, `src/audio/sounds.ts` holds small recipes of tones and noise that the browser renders right after loading. Engine, wind, scraping, recharging and ambience in `src/audio/soundscape.ts` run all the time and only change pitch and volume. `src/screens/race/ears.ts` decides what you hear on the track: the nearest rival with the engine of its own glider, who shoots past, arches, spectators. The driving sounds get quieter while the announcer speaks and after you finish. All signals use the notes E, B and F sharp, which fit the music anywhere.

## Screens and menus

**Screens.** `src/main.ts` only puts the parts together. `src/app/game.ts` holds everything that outlives a screen, runs the loop and shows exactly one screen at a time. A screen (`src/app/screen.ts`) can enter, leave, calculate and draw. A new one is a file in `src/screens/` plus one field in `Game`; `game.show(...)` switches to it, `game.curtain.close(() => ...)` does so behind a fade. The screen that leaves keeps its state, so a race can go on later. `Game.start()` says which one comes first: the start screen in `src/screens/title/`. It is not a video but the real gate of the track you drove last, with the name of the game hanging on it, and the glider flies off with the same physics as in a race.

**Any display.** `src/game/stage.ts` measures the stage and picks one of three layouts: desktop, landscape, portrait. All displays sit on a curved visor and have a fixed place in each layout (`data-at-tall`, `data-at-flat` in `index.html`). On narrow screens the camera widens its view so you can still read the track. `src/game/touch.ts` turns fingers into the same inputs as keyboard and gamepad.

**Languages.** `src/texts/en.ts` defines which texts there are; `de.ts` has to offer the same ones or the build fails. Words that stand in the page itself carry `data-text` or `data-label` and are swapped with the rest.

## Add your own

### A track

A new track is a folder in `src/worlds/` with the same four files as the others, `layout.ts`, `road.ts`, `environment.ts` and `index.ts`, plus one entry in `src/worlds/index.ts`. The selection, the maps, the rivals, the best time and the general track tests pick it up from that list. `gate` in `index.ts` says where the sign of the start screen hangs. `tests/worlds.test.ts` also needs one line in `SOLID` that says what counts as a building there.

Each track draws its control points in `layout.ts` in its own folder under `src/worlds/`, with position, roll, width and curvature. There are two tools for that in `src/track/pen.ts`: one puts points on a map, the other drives and steers like a pen and can close the lap by itself. Zones (recharge strips, boost pads, gaps, open edges, clear ice, hot steel) refer to the index of a control point. `node scripts/plot-track.ts mirage` draws plan, elevation and curvature to `.shots/track.svg`, `node scripts/plot-map.ts mirage` the map in [TRACKS.md](TRACKS.md). What is special about each map is in `scripts/maps/`.

### A glider

A glider is a folder in `src/vehicles/` with `handling.ts`, `paint.ts` and `index.ts`, plus one entry in `src/vehicles/index.ts`. The selection, its bars, the rivals and the general tests pick it up from that list. The three newer ones are drawn as code in `tools/blender/gliders/forms.py` and painted in `liveries.ts` next to it. `node tools/blender/gliders/build.mjs undertow --bake` turns that into four levels of detail and their textures; it needs [Blender](https://www.blender.org), its path goes into `BLENDER`. All four share the same style: broad flat surfaces, crisp edges, about 6000 to 8500 triangles for the player.

### A song

Put the MP3 file into `src/audio/songs/` and describe it in `index.ts` there: title, the loop in seconds and the volume. Then add it to the `songs` of a track. The end of the loop has to sound like its beginning, there has to be some intro before the loop, and the file has to go on for at least 0.3 seconds after it; `node scripts/e2e-sound.mjs seam` checks that. Every minute takes 23 MB of memory while it plays, 15 on a phone. Because the signals of the game use E, B and F sharp, songs in E minor or a related key fit best.

### A sound

`tools/audio/recipe.json` lists every sound of every pack: which sources it is made of, how loud it ends up, where it is cut and faded. Several sources for one name take turns in the game, so repeated bumps do not all sound the same. `blender -b --python tools/audio/pack.py -- <folder with WAV files> impacts` writes the pack and its table of contents; the single sources are not part of this repository. Then play it with `audio.play('name')`. `node scripts/e2e-sound.mjs packs` checks that nothing is missing, clips or clicks. A new glider needs `engine-<id>` and `roll-<id>`, a new track `air-<id>`, `stray-<id>` and `crowd-<id>`, one with ice or heat on the road also `hazard-<id>`, and one that announces `news` between laps `wake-<id>`.

## Test and measure

`npm test` runs the unit tests: physics, tracks and worlds, drivers, race rules, ghost, cup, best times, settings, input, music and sounds, and that both languages are complete. `npm run build` checks the types and builds the game.

Everything that uses a browser needs `npm run dev` to be running and Chrome to be installed.

### Browser tests

| Command | What it does |
| --- | --- |
| `node scripts/e2e.mjs` | Driving, energy and crashes with real key presses in Chrome |
| `node scripts/e2e-race.mjs` | A race from the lights to the finish |
| `node scripts/e2e-cup.mjs` | A whole cup: cards, four races, standings, stopping and continuing, the ceremony |
| `node scripts/e2e-ghost.mjs` | Time trial: lap after lap without a stop, chasing the ghost, beating it, falling, running dry |
| `node scripts/e2e-times.mjs` | Best times: the list on the screen and at the finish, for keys and four phone sizes |
| `node scripts/e2e-settings.mjs` | Settings from the menus and the pause, with keys, mouse and fingers |
| `node scripts/e2e-language.mjs` | Every screen in German: nothing left in English, nothing cut off |
| `node scripts/e2e-sound.mjs` | Music and sounds: loading, muting, the seam of the loop, every sound at the right moment |
| `node scripts/e2e-touch.mjs portrait` | A lap with fingers only, then every control. Use `portrait` or `landscape` |
| `node scripts/e2e-title.mjs` | Start screen: loading, any key, gamepad button or tap, and back |
| `node scripts/e2e-choose.mjs` | Track selection with keys, mouse and fingers, memory and picture after switching |
| `node scripts/e2e-glider.mjs` | The same for the glider selection |

### Measurements and pictures

| Command | What it does |
| --- | --- |
| `node scripts/telemetry.ts` | Driving data without a browser |
| `node scripts/bench-gliders.ts` | The same driver laps every track with every glider |
| `node scripts/bench-classes.ts saltglass easy 8` | Whole races without a browser: four drivers from beginner to expert start last against the full field. Prints their places and the lap times of the rivals |
| `node scripts/perf.mjs --rivals 29 --level 2` | Performance over a lap, --vsync counts missed frames, --boost uses the boost |
| `node scripts/perf.mjs --rivals 29 --seconds 64 --query class=hard` | A whole lap with the field around you. On the slower classes the autopilot pulls away; with nobody near, Chrome queues up frames without display sync and reports hitches that no player ever sees |
| `node scripts/perf.mjs --rivals 29 --phone 390x750 --cpu 4 --vsync` | The same on an emulated phone |
| `node scripts/perf.mjs --trial 4 --vsync` | Time trial with four best laps in a row, each a little faster than the last. Counts missed frames over a whole flying lap and around every line; also takes `--phone` and `--cpu` |
| `node scripts/score-phone.mjs` | HUD on eleven phone and tablet sizes, checked against GOALS.md |
| `node scripts/score-ship.mjs` | Shape and paint of the glider |
| `node scripts/score-world.mjs` | City and track |
| `node scripts/pictures.mjs` | All pictures of the README and these pages, also needs ImageMagick |

### URL parameters

They help with development. You need none of them to play. The browser tests take a track as `TRACK=mirage`.

| Parameter | What it does |
| --- | --- |
| `?track=mirage` | Skips the start screen and the menus |
| `?glider=undertow` | Sets the glider |
| `?class=hard` | Sets the class: `easy`, `medium`, `hard`, or `solo` for the time trial |
| `?rivals=7` | Changes the number of rivals, none by default with `?auto` |
| `?auto` | Drives the racing line for you |
| `?auto=calm` | Just follows the centre, meant for measuring |
| `?auto&skip=20&freeze` | Skips 20 seconds ahead and freezes the picture |
| `?mirror=0` | Turns the rear-view mirror off |
| `?cel=0` | Shows the gliders without the cel-shaded look |
| `?info` | Shows screen, resolution, frame rate and graphics chip |
