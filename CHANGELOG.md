# Changelog

Format based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.28.5] - 2026-12-28

### Changed

- **The jump in the trailer is now seen from the player’s view, too.** You take the ramp at full boost with a rival flying right beside you. Everything else in the trailer stays the same.

## [0.28.4] - 2026-12-28

A trailer that shows what playing feels like.

### Changed

- **The trailer is rebuilt from the player’s view.** It opens with the name, the grid of 29 rivals and your own ghost. Then it is racing only: you fight your way from the back of the grid to the win, across the strongest spots of all four tracks. No more names of tracks and gliders, no list of modes. It still lasts 29 seconds and plays “Neon Velocity” from start to finish.

## [0.28.3] - 2026-12-28

### Changed

- **The trailer plays one song from start to finish.** “Neon Velocity” runs through without a cut, and its strongest moment falls on the green light. The sound effects for the lettering are gone, you only hear what happens on the track.

## [0.28.2] - 2026-12-28

A new song for the menus, and music that finds its own way back.

### Changed

- **New music in the menus.** “Holding Pattern” is a new recording that sounds like the songs on the tracks.
- **“Molten Line” keeps driving.** The song on Nightpour Foundry now jumps back in time with the beat, it used to stop after two and a half minutes.
- **The trailer is reworked.** “Neon Velocity” runs from the logo through the first track. The names of the tracks fly out and leave the view to the northern lights, the looping and the glowing steel. You see every start lamp light up, and at the end the glider races off under the logo. It lasts 29 seconds.

### Fixed

- **Music and sounds come back on their own.** After a failed or stuck download they used to wait for the next key press, and with a gamepad they stayed silent.

## [0.28.1] - 2026-12-28

One trailer instead of two.

### Changed

- **The new trailer is now the only one.** You find it at [trailer.mp4](https://stefan-karger.github.io/maximum-velocity/trailer.mp4).

### Removed

- The older trailer without titles. It still showed the old name and 19 rivals.

## [0.28.0] - 2026-12-27

Every track has its own song.

### Added

- **Every track has its own song.** “Polar Voltage” on Moondog Ridge, “Glass Dunes” on Mirage Meridian and “Molten Line” on Nightpour Foundry. Saltglass Barrage keeps “Neon Velocity”.
- **Music for the menus.** The calmer “Holding Pattern” plays from the start screen to the hangar and fades over into the song of the track when the race opens.
- **A new trailer with titles.** 28 seconds with the new name, the drawn gliders, the full grid of 29 rivals and the song of each track.

### Changed

- **Free to reuse.** Code, models and graphics are now under the MIT License. Music and recordings stay with the game.

### Removed

- **The descriptions of the gliders.** Guide and README now show their names and the four values, like the game does.

## [0.27.0] - 2026-12-27

The gliders look drawn now.

### Added

- **Cel-shaded gliders.** All 30 gliders now look drawn: a dark outline and three clear tones instead of soft reflections. The outline gets thinner with distance, so far rivals stay crisp. Sky, weather, city and road look exactly as before.
- **A switch for it in the settings.** Turn “Cel shading” off to get the old look back.

### Removed

- **The line under each glider's name in the selection.** The four bars already say it.

### Fixed

- Brake lights no longer glow at drivers in front of a glider, only at those behind it.

## [0.26.0] - 2026-12-27

Thirty gliders on the grid, and a time trial without a stop.

### Added

- **29 rivals instead of 19.** Ten new drivers with their own names, numbers and temper: Sorrel, Flint, Calyx, Yarrow, Garnet, Perrin, Nettle, Moth, Lumen and Hobb.
- **Arrows before two blind crests on Saltglass Barrage.** At the end of the barrel roll a board in the light ring points left, and on the descent after the arcology a gate and three boards point right.

### Changed

- **The time trial flows.** No countdown and no finish any more: hit the throttle and go, the clock starts at the line, and every lap runs straight into the next for as long as you like. Each one is timed, listed and compared with your best, and as soon as you beat your ghost the new one is with you from the line on. Your old times and ghosts still count, but from a flying start you will soon beat them.
- **A new grid.** Everyone lines up in slanted rows of three, the front one on the right and the last one on the left. The field is no longer than before, so the last place starts as close to the leader as it used to.
- **All three classes are balanced again for the full field.** You start last out of 30, so the rivals are now slower. On Easy even a beginner should make it to the podium. On Medium a clean lap with a few boosts gets you there. Hard still takes an almost perfect race: hardly any contact with the wall, every boost and every slipstream used.
- **Cup points for 30 places.** The winner now gets 40 points, the last one still gets 1. A cup you have already started goes on: the new drivers join at the back of its past races. Your best places stay, and your best points are converted to the new scale.
- **Choosing a track and a glider on a phone held upright.** The picture now fills the whole screen instead of leaving a dark area below. The name is at the top, the map or the bars are next to the big button, and every glider is in full view.
- The final standings show all 30 in three columns, two on a phone held upright.
- Every rival now speeds up before the long jump on Saltglass Barrage, whatever the class, and nobody drives faster after the finish than during the race.
- Tern now flies a Parallax, so no two rivals look the same.

### Fixed

- On short phones held upright, the standings after a cup race no longer run into the name of the next track.

## [0.25.0] - 2026-12-27

A new name: Vibe Zero is now **Maximum Velocity**.

### Changed

- **The game is called Maximum Velocity.** It has moved to [stefan-karger.github.io/maximum-velocity](https://stefan-karger.github.io/maximum-velocity/). Your best times, ghosts, cup results and settings come along, there is nothing to do.
- **New logo.** An M with a V inside it, in front of the first track. The app icon, the banner and the preview image are made from pictures of the game itself.
- **New lettering**, in two lines and with the glitch it always had. On the start gate the name now runs word by word: each word slides in, stops with a short glitch and makes room for the next. If your system asks for less motion, the words simply change.
- A sign in the city of Saltglass carries the new name.
- **A much shorter README.** It now shows what the game is at a glance. Everything else has its own page: a [player's guide](docs/GUIDE.md), [the tracks with their maps](docs/TRACKS.md) and [how it works](docs/DEVELOPMENT.md).

The two trailers were made before the change and still show the old name.

## [0.24.0] - 2026-12-27

Weather in the air, settings, German, and best times for every track.

### Added

- **Weather.** Fine rain falls over Saltglass, sand drifts across the dunes of Neo Dubai, embers rise from the steelworks and ice crystals glint in the polar night. You see it on the start screen, on the grid and at low speed. Once you race, the sky is clear again and only the rain leaves short, faint streaks. On the road, drops ring on the wet asphalt, and sand or loose snow drifts across it.
- **Settings**, with O, Y on a gamepad or the slider icon, and from the pause too:
  - **Graphics** Auto, Low, Medium or High. Auto still finds the sharpest picture your graphics chip can handle, Low keeps a laptop cool.
  - Music and sounds each have their own volume, and the announcer, the motion blur and the rear mirror can be turned off.
- **German.** The game starts in the language of your browser, and you can change it in the settings. The announcer stays English.
- **Best times**, with B, X on a gamepad or the podium icon. For each track: your five best time trials with glider and date, the best race in each class and the best lap. They stay in your browser.
- At the finish of a time trial you see where the run lands on that list. A race tells you when it was your fastest in that class.
- The cup card shows the most points you have scored in each class.

### Fixed

- Laps the autopilot flies after the finish no longer count as your best lap.
- If your last energy goes in the very moment you touch the finish line, that is a wreck and no longer a finish.

## [0.23.0] - 2026-12-26

Every glider casts a shadow on the road.

### Added

- **Shadows.** A soft shadow sits on the road below every glider, in the shape of that glider. It follows the road through pipes, loops and over crests, fades as the glider rises, and lies on boost pads and recharge strips too. On Mirage Meridian the sun adds a second one to the side, on Moondog Ridge the moon does. You see it in the race, on the grid, while choosing a glider and at the ceremony. It costs about one percent of the time for a picture.
- A second trailer, with titles: four gliders, four tracks, three modes, one cup. It is 23 seconds long and loops.

### Changed

- The road has lost its faded slanted patches. On wet asphalt they looked like shadows with nothing above them.

## [0.22.1] - 2026-12-26

A new trailer with the Arclight Cup.

### Changed

- The trailer has a new scene: the winners glide under the light arch and it fills with gold. It also shows the rocket starts, the ribbons of light and the new display. It is 17 seconds long.

### Fixed

- The shock wave of an explosion fades as it reaches the camera instead of covering the road with a hard edge.

## [0.22.0] - 2026-12-26

The first cup: four races, one glider, 19 rivals, and a ceremony under the light arch.

### Added

- **Arclight Cup.** Saltglass Barrage, Moondog Ridge, Mirage Meridian and Nightpour Foundry in one go. Every place scores from 30 points down to 1, and two second places are worth as much as a win and a third. The cup is saved after every race, and you can repeat a race as often as you like before it counts.
- **Three cards** after the start screen: time trial, cup and race. The class is chosen there too, and your best cup result in each class stays on the card.
- **Standings and a ceremony.** After each race you see the points, who moved up and how far it is to the next place. After the last one the top three roll out under the arch, which glows in gold, silver or bronze for you.
- **Rocket start.** Boost right as the lights turn green and you shoot off without spending energy. Too early and the engine floods for a moment. Your rivals try it too.
- **Pause** with Esc, the Start button or the pause icon. The race also stops when a call comes in or you switch to another window, and it counts down before it goes on.
- **A short flight over the grid** before each race. Any key skips it, the throttle goes straight to the lights.
- **Ribbons of light** behind rivals who are boosting, in the colour of their glider.

### Changed

- The display shows the rival ahead and the one behind at the same time, with the gap to each.
- The results show the gap to your neighbours and what you can do next: race again, change the glider or choose another track. In the time trial they show how far you were from your ghost.
- Start on the gamepad and the icon on the phone now pause the race. Restarting is in that menu, on the keyboard R still does it at once.
- At the finish small screens hide the map and the speed display to make room for the results.
- The three lamps and green follow one steady beat, so you can hear the start coming.

### Fixed

- The name above the start line of Nightpour Foundry was half hidden in its beam.
- After turning the phone or resizing the window, the game redraws at once even when the picture stands still.

## [0.21.1] - 2026-12-26

A new trailer with all four tracks.

### Changed

- The trailer shows the ice hairpin of Moondog Ridge under the northern lights for the first time, and Mirage Meridian and Nightpour Foundry in their new look. It is still 16 seconds long.

## [0.21.0] - 2026-12-26

Mirage Meridian joins the family. All four tracks now look like one game.

### Added

- **A mirage around the city.** On the start straight the sand beyond the towers shimmers like a lake. Come closer and it retreats.
- A magenta sign announces the pipe, the bridge and the loop. Arrow boards stand on the outside of the two tightest bends.

### Changed

- The eight towers have flat sides and hard edges like the buildings of Saltglass City. Four of them are new designs: two slabs with light in the slit between them, two blocks set across each other, a stack of twisted boxes, and wide steps with hanging gardens. Slate and dark bronze replace a third of the cream and gold.
- The road is blue-grey asphalt with dark kerbs, and the glass barriers hold their cyan in front of bright sand. The bridge without walls has a dark rim behind its warning light.
- The rings around the pipe carry the same broken light tubes as the arches of Saltglass City.
- Hidden parts of the towers are no longer shaded, which pays for the new effects: Mirage Meridian runs as fast as before.

### Fixed

- From far away the shadows of the bridge pillars no longer break up into dots on the sand.

## [0.20.0] - 2026-12-26

Nightpour Foundry looks like it belongs to the same world as Saltglass City.

### Added

- **The works cast the light arches of Saltglass City.** The first finished one stands over the start straight, the glowing ones in the cooling row now have the same shape.
- An assembly hall with lit windows at the last bend, and heaps of slag beside the start straight, the slalom and inside the last bend.
- A magenta sign announces each of the three big bends, arrow boards stand on the outside of the two cold ones.
- The road is damp from the cooling water and mirrors the barriers. It dries where the furnace heats it.

### Changed

- Barriers and lane lines glow in the same cyan as on every other track. The line that marks the edge of the heat stays white and is brighter.
- The night is a deep violet blue instead of black, the buildings are slate with belts and window bands, and the steam is layered like the clouds over the city.

## [0.19.0] - 2026-12-26

Moondog Ridge gets its station, and looks like it belongs next to Saltglass Barrage.

### Added

- **Whiteline Station** stands beside the start of Moondog Ridge, five parts on skids. The crowd watches the race from behind the glass.
- **A data archive in the ice**, straight ahead for most of the climb.
- **Signs that help you drive.** A magenta sign announces each hairpin, with one, two or three diamonds for the first, second and third. Arrow boards and poles stand on the outside of the bend, and a pair of poles with a cold light marks where each field of ice begins.
- A light arch where the ridge begins, like the ones in Saltglass City. You hear it when you fly through.
- **Light on the road.** The barriers of Moondog Ridge light up the asphalt and the snow next to them, and the lane lights glow inside the clear ice.

### Changed

- The barriers on Moondog Ridge glow in the same cyan as on the first track.
- The name above every start gate is written in the block letters of Saltglass City.
- The pillars below the road are angular on every track, with a dark cuff below the head.

### Fixed

- Pillars and some towers looked up their shadow inside the solid.
- Distant signs and lights no longer flicker.

## [0.18.0] - 2026-12-26

You can see who is about to blow up, and you had better not be next to them.

### Added

- **Rivals show their damage.** Below a tenth of their energy their lights pulse red, the engines stutter and they trail sparks and smoke, visible from far behind.
- **Shockwave.** When a glider runs out of energy, the explosion pushes everyone within 38 metres away from it and costs up to 18% energy. The same goes for your rivals. It never finishes anyone off, so there are no chain reactions.

## [0.17.0] - 2026-12-26

A fourth track: Moondog Ridge.

### Added

- **Moondog Ridge**, a 12.4 km circuit over a glacier in the polar night. It climbs 350 metres up to a ridge and comes back down through three hairpins.
- **Clear ice** from wall to wall in three places on the way down. You are a little faster there, but the glider barely holds its line. Strafing into the bend gives you grip.
- The northern lights unfold across the whole sky when the leader starts the last lap.
- Its own sounds: wind over the snow, the glacier cracking far away, ice below the glider and a horn that greets you at the finish.
- Its map in the game and a [large one](docs/polar-map.webp) on the project page.

### Known

- The surroundings are still bare. The research station that gives the place its name is not built yet.

## [0.16.0] - 2026-12-26

A third track: Nightpour Foundry.

### Added

- **Nightpour Foundry**, a 12.4 km circuit through a steelworks deep in the night. The road keeps changing its width, from a wide bend around the furnace to narrows less than half as wide, with a slalom past glowing cooling arches at the far end.
- **The works wake up while you race.** On the first lap the furnace is cold. When the leader starts the second, fire climbs up the shaft and the inside lane of the bend begins to glow. On the last lap the whole inner half does. Hot steel costs energy for as long as you are above it.
- Your rivals know the price. Some cut through the heat, others take the long way round when their energy is low or the inside is crowded.
- Its own sounds: a forging hammer far away, the furnace catching fire, steel that hisses below you and a horn that calls the shift change at the finish.
- Its map in the game and a [large one](docs/foundry-map.webp) on the project page.

### Changed

- The trailer now shows the furnace bend on the last lap.

## [0.15.0] - 2026-12-25

Race your own ghost.

### Added

- **Time trial**, in place of the free run: one lap, alone, from a standing start with lights and announcer. Your best run on each track drives along as a violet ghost, in the glider you used, until you beat it.
- The gap to the ghost at the same place on the track, green when you are ahead and amber when you are behind, and a violet dot on the map.
- A verdict at the finish: a new record or not, and by how much.

### Changed

- Falling off the track in the time trial costs you time like in a race. It used to send you back to the start.
- Races against rivals are still three laps.

### Fixed

- The large maps of both tracks on the project page were mirrored. They now match the map in the game.

## [0.14.1] - 2026-12-25

A new trailer.

### Changed

- The trailer opens with the name above the track. The camera flies through the O and lands behind the grid, then you see the whole start with all its lights.
- The explosion is easier to see, and the last shot moves in on the name at the gate.

## [0.14.0] - 2026-12-25

New sounds.

### Added

- Every glider has its own engine sound. You hear it on yours and on the rivals around you, and when it rolls in while you choose.
- An announcer counts down with the lights, calls the final lap, warns you when energy runs low and tells you your place at the finish, where the crowd cheers.
- Rivals whoosh past, on the side where they are. Arches do too.
- Each track has its own air: city hum and flying cars in Saltglass Barrage, wind and gusts in Mirage Meridian, where you also hear the spectators on their towers.
- A short sound when you gain or lose a place.
- The half-pipe sounds hollow, and slipstream has a sound of its own.

### Changed

- New recordings for explosions, bumps, walls, scraping, landings, boost, boost pads and recharging. Most of them alternate between several takes, so they do not sound the same every time.
- Engine and boost no longer drown out the music, and both step back while the announcer speaks.
- The trailer has the new sounds and the announcer.
- The recordings load in the background, 2 to 3 MB for a race. Until then the old sounds take over, and what is new stays silent. With the sound turned off nothing is loaded.

## [0.13.0] - 2026-12-24

Three new gliders.

### Added

- **Parallax**, number 11: two hulls under an arch with the cockpit between them.
- **Undertow**, number 64: a flying wing with raised tips.
- **Longshot**, number 47: a needle with one big ring turbine.
- Choose your glider after the track: it stands at the starting gate, with bars for top speed, thrust, agility and shield. Left or right and the next one rolls in. The browser remembers your choice.
- Your rivals drive all four gliders, each one what suits their style.
- A shorter trailer with all four gliders.

### Changed

- The number on your chosen glider and its colour also show in the race, on the map and in the results.
- Black paint stays black in the desert sun instead of turning brown.

## [0.12.0] - 2026-12-24

A start screen.

### Added

- Glider number 25 waits in front of the starting gate, where the name of the game glows in neon. Press any key, any gamepad button or tap: the lights turn green, the glider shoots through the gate and the track selection opens. In a hurry? Press again.
- It is the gate of the track you drove last, so the desert has its own start screen.
- While the game loads you see its name instead of an empty page.
- Esc, or B on a gamepad, leads from the track selection back to the start screen.
- The README has a map of Mirage Meridian too, with every dune, tower and shadow drawn from the game data (`node scripts/plot-map.ts mirage`).

### Changed

- The music starts with your first key press instead of with the race, and there is sound from the start.

## [0.11.1] - 2026-12-24

The game itself is unchanged.

### Added

- A 23-second trailer with music and sound, filmed in the game on both tracks.

## [0.11.0] - 2026-12-24

Rebuilt under the hood, so that more tracks, gliders, songs and screens can follow. On the track everything drives, looks and sounds as before.

### Added

- Every track can have its own songs. Change the track and the music fades over, come back and it is the turn of the next song. For now both tracks share "Neon Velocity".

### Changed

- Each track has its own folder in `src/worlds`, each screen its own in `src/screens`, gliders keep their values in `src/vehicles`, and everything you hear is in `src/audio`. The README explains how to add a track or a song.

### Fixed

- The click when choosing a track was the last sound to be ready after loading, now it is the first.

## [0.10.1] - 2026-12-24

A new logo.

### Added

- The track selection shows the new wordmark.
- Links to the game now come with a preview picture.

### Changed

- New logo: a track that loops in front of the neon city, in the colours of glider number 25. It replaces the old icon in browser tabs, on phone home screens and in the README. All ideas that were considered are in `design/logo/ideas`.

## [0.10.0] - 2026-12-24

A second track in a new world, and a screen to choose between them.

### Added

- **Mirage Meridian**, a 14.7 km circuit through the desert outside Neo Dubai: a long pipe across the dunes that you race around on the outside, a high bridge without walls and a loop between the towers of the rich.
- On the closed pipe there is no edge: hold the stick and you spiral around it, down on one side and up again on the other.
- The game opens with a view of the track you raced last. Left and right switch between the tracks, Enter or the throttle takes you to the grid. Esc, Back on a gamepad or the track icon on a phone brings you back.
- `?track=mirage` or `?track=saltglass` in the address goes straight to a track.

### Changed

- Recharge strips now lie on both sides of the road, on both tracks. That makes it easier to recharge in traffic.

## [0.9.0] - 2026-12-23

You can now hear what you are doing.

### Added

- Engine, wind, boost, boost pads, recharging, scraping along the wall, impacts, landing and explosions have sounds. So do the start lights, every lap, the finish and the low energy warning.
- You hear the closest rival on the side where it is, and its pitch drops as it passes.
- All sounds are generated in the browser. There are no recordings and nothing extra to download.

### Changed

- M and the speaker icon turn off all sound, not just the music.
- The music is slightly quieter, so there is room for the sounds.

## [0.8.0] - 2026-12-23

Falling off the track now ends with a bang.

### Added

- Gliders that miss the jump or slide over an open edge explode, yours as well as your rivals'. The camera backs away so you can see it.
- Pillars, buildings, elevated roads and the front of the landing deck are solid for falling gliders. Before, they flew straight through and then froze in mid-air.

### Changed

- From the impact it takes 1.5 s until you go on (before: 1.3 s in a race, 1.1 s in a free run).

## [0.7.1] - 2026-12-23

### Changed

- Everything you read is now in English: the game itself, README, changelog, goals and the city map.
- The URL parameters are called `?class=` and `?mirror=` (before: `?klasse=` and `?spiegel=`).

## [0.7.0] - 2026-12-23

Vibe Zero has music.

### Added

- "Neon Velocity" plays while you race and loops without an audible break. It loads in the background after the first start and begins as soon as it is there.
- M turns the music off and on; on touchscreens, the speaker icon does. The browser remembers your choice, and nothing is loaded while it is off.
- Silence while the tab is hidden; afterwards the track continues where it stopped.
- Browser test for the music (`scripts/e2e-music.mjs`).

## [0.6.1] - 2026-12-23

### Changed

- The player's glider has a straight, angular blade at the front instead of the point. The rivals keep their pointed nose.

## [0.6.0] - 2026-12-23

Vibe Zero now runs on phones and tablets too.

### Added

- Touch controls: steer and strafe on the left with a slider that appears under your thumb; boost, brake and drift on the right. After Start the glider keeps the throttle open by itself.
- The game notices what you are using. Touch the screen and the controls appear, press a key and they are gone, even mid-race.
- Separate layouts for portrait and landscape. In portrait the whole picture is on top with the controls below, and the camera sees more so the track stays readable. Rotate any time.
- Camera cut-outs and the home bar stay clear.
- Full screen at the tap of a button where the browser allows it. From the home screen the game runs without the browser bar and with its own icon.
- With a gamepad, the help on the grid shows its buttons.
- Browser test using fingers only (`scripts/e2e-touch.mjs`), HUD check on eleven screen sizes (`scripts/score-phone.mjs`), performance on an emulated phone (`perf.mjs --phone`).

### Changed

- Phones render at most two pixels per point in each direction, and every other frame at 120 Hz. That keeps them cool and the frame rate even.
- If a graphics chip does not support the compact HDR format, the game uses another one instead of staying black.
- If the system takes the graphics away from the game, it waits and then carries on.
- Without any 3D graphics you get a message instead of a black page.
- README rewritten: play first, technology second, with pictures from the race and from a phone.

### Fixed

- After a race, the position column of the results stayed on screen in free run.

## [0.5.0] - 2026-12-23

### Added

- Races against 19 rivals over three laps: starting grid, position and lap in the HUD, rivals on the map, finish times to the thousandth and a results list. The same physics and rules apply to everyone, nobody is pulled along artificially.
- Starting lights at the gate and in the HUD: three pairs of lamps light up from the outside in, and green means go.
- Left and right switch between free run, Easy, Medium and Hard on the grid and after the finish. Your choice is saved. After the finish the autopilot drives on, R restarts.
- After a fall the race continues past the jump, with less speed and energy. Without energy the race is over.
- Rivals follow a computed racing line with strafe, boost when the road is clear and recharge on the green strips. Alone they manage a flying lap of about 35 seconds without touching the wall. `?auto` shows it.
- Gliders no longer pass through each other: collisions with flash, sparks and a jolt, the same rules for everyone. Strafing into your neighbour makes the impact stronger.
- Slipstream: up to 6% more top speed right behind someone, visible in the speed display and the air streaks.
- Rivals look around, avoid, overtake and keep their distance when there is no room. If one runs out of energy, it visibly explodes.
- 19 drivers with names and five styles: clean, pushy, lurking in the slipstream, careful, and fast but error-prone. Form and grid positions differ every time.
- Below your position you see who is ahead and by how much, in the colour of their dot on the map.
- Browser test for the whole sequence (`node scripts/e2e-race.mjs`).

## [0.4.1] - 2026-12-23

### Fixed

- The picture was soft on 4K screens. The game now uses up to a true 3840 × 2160 pixels at any scaling. At 200% it used to be no more than three quarters of that in each direction.
- If the measurement during loading came out too low, the resolution stayed low for good. Now the game tries the next finer level while you are standing still.
- If there is not enough power for full resolution, the game sharpens the picture. That costs no measurable time.
- Glow, speed streaks and sparks look equally strong at any resolution.

### Added

- `?info` in the address shows screen, rendered resolution, frame rate and graphics chip.

## [0.4.0] - 2026-12-23

The game is now called **Vibe Zero** (Keelburn up to 0.3.0) and runs at https://stefan-karger.github.io/maximum-velocity/. Old best laps are kept.

### Added

- Low energy warning: below 25% the warning badge, energy bar and visor arc glow amber, below 10% red, with a soft pulse. Hover light, position lights and engine casing on the glider follow.
- Explosion when energy hits 0: flash, shock wave, fireball, debris in the colours of the paint. The camera glides to a halt, and after just under two seconds you are back at the start.
- City and track map drawn from the real game data (`node scripts/plot-city.ts`), all README pictures made by a script (`node scripts/pictures.mjs`).
- The browser test loses its last energy against the wall and checks warning, explosion and restart.

### Changed

- The glider has a single point at the front instead of the fork and wears white, black and blue with red accents and the number 25.
- VIBE ZERO is written on the start and finish gate, buildings only carry place names, the glider only its number.
- Map marker and icon in the new colours.
- The first big message in a race no longer costs a slow frame; it is prepared at startup.
- Despite the new effects, the frame rate is level with 0.3.0 (Intel UHD 630: about 117 fps alone, about 100 with 19 rivals).
- The source code is public. Every new version goes online straight from this repository through GitHub Actions.

## [0.3.0] - 2026-12-23

The criticism from the review of 0.2.0, addressed and approved item by item.

### Added

- The wet asphalt reflects the lights that really stand along the track instead of an invented pattern.
- The light on the glider adapts: darker under structures and in the half-pipe, a soft shimmer next to strong signs.
- Rear-view mirror in the HUD, and a slightly curved HUD without dark boxes. `?mirror=0` turns the mirror off.
- You can feel the boost: the glider tears away from the camera, the field of view widens, air streaks turn long and blue-white.
- Air brakes and a red brake light on the glider, upright tail fins.
- A narrow canyon of buildings where the track lies on its side.
- `node scripts/perf.mjs --boost` measures with a boosting autopilot, `node scripts/start.mjs --vsync` the start in normal use.
- `node scripts/publish.mjs --push` puts the built game online: https://stefan-karger.github.io/keelburn-play/

### Changed

- A planned city: ten building types in 21 variants, never two identical neighbours, all buildings and masts upright, nothing intersects.
- A road network that makes sense: one city ring, one motorway, two real junctions instead of many elevated roads leading nowhere.
- Signs with their own symbols and more space between them.
- Tail with two main engines and a clear trapezoid, flames with a narrow bright core.
- Clear coat, carbon and metal are easy to tell apart, the KEELBURN lettering is fully readable on both sides, stripe edges and seams are calm.
- Reflections and wet patches on the road have soft edges, sparks fade right in front of the camera.
- The game also runs when the browser blocks storage. Your best lap then only lasts until you reload.
- Richer visuals cost frame rate: on an Intel UHD 630 an average of 122 fps instead of 154, with 19 rivals 110 instead of 144. Startup takes about 0.7 s longer.

### Removed

- The restart button in the HUD. The R key stays.

## [0.2.0] - 2026-12-22

A new look and far more frames per second.

### Added

- The Limelight glider with a glass canopy, two round main engines, front fins and moving flaps. It replaces Diapason.
- The megacity of Saltglass at blue hour: elevated roads with traffic, arches of light above the track, screens, a landmark of its own for every section. It replaces the harbour town.
- Road made of wet asphalt with neon reflections, glass walls with arrows and light strips.
- HUD with energy segments, boost display and track map.
- Load test with up to 40 rivals (`?rivals=19`).
- Measurable goals in `docs/GOALS.md` and scripts that check them.

### Changed

- Custom image pipeline: one HDR target, glow in four steps, one shared final pass.
- Road with a fraction of the triangles, in sections that are hidden individually.
- All meshes and textures are on the graphics card before you set off, so even the first lap runs smoothly.
- On an Intel UHD 630 an average of 154 fps at 85% of 1080p, before that 71 fps at 55%.
- Sparks from the wall and the boost are computed by the graphics card itself. Uploading points used to stall the picture shortly after the last spark.
- The resolution level is chosen more reliably at startup and is no longer exceeded afterwards.
- `tests/city.test.ts` checks without a browser that nothing in the city floats, nothing intersects, and roads, signs and arches keep their distance.

## [0.1.0] - 2026-12-22

First playable prototype.

### Added

- Physics at a fixed rate: magnetic grip on walls and ceilings, steering, strafe, drift, boost at the cost of energy, a jump with gliding and diving, walls with bounce and damage.
- The Saltglass Barrage track, about 12 km, with recharge strips, boost pads, wall ride, barrel roll, jump and half-pipe.
- The Diapason glider with moving flaps and engines that react to throttle and boost.
- Procedural harbour town at dusk.
- Fixed restart button (R key), lap times with a saved best lap.
- Keyboard and gamepad.
- Resolution adapts to the frame rate automatically.
- Autopilot, telemetry, track plot and browser test for development.
