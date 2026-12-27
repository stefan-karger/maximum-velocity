<h1><img src="docs/banner.jpg" alt="Maximum Velocity" /></h1>

**Anti-grav racing at 1000 km/h, right in your browser.** Four gliders, four tracks, 29 computer rivals. Your boost burns the same energy that keeps you alive: run dry and your race ends with a bang.

### ▶ [Play now](https://stefan-karger.github.io/maximum-velocity/)

On desktop or phone, with keyboard, gamepad or touch, in English or German. Nothing to install, no account.

[![Limelight number 25 banks through a bend in the neon city, wing to wing with a violet rival](docs/title.jpg)](https://stefan-karger.github.io/maximum-velocity/)

## Three ways to race

![Left: the winners of the cup under a golden arch of light. Middle: the grid at the start gate. Right: chasing a violet, see-through ghost](docs/tiles/modes.jpg)

- **Cup:** four races in one glider, points for every place.
- **Race:** three laps from the back of the grid, in three difficulty classes.
- **Time Trial:** lap after lap without a break, against the ghost of your best one.

## Four tracks

<table>
  <tr>
    <td width="50%" valign="top"><img src="docs/tiles/saltglass.jpg" alt="Boosting through the half-pipe under pink and cyan arches" /><br /><b>Saltglass Barrage</b><br />A rainy neon megacity with a barrel roll, a half-pipe and a long jump.</td>
    <td width="50%" valign="top"><img src="docs/tiles/moondog.jpg" alt="Climbing the ridge under green northern lights" /><br /><b>Moondog Ridge</b><br />Three hairpins and clear ice under the northern lights.</td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="docs/tiles/mirage.jpg" alt="Spiralling around the outside of a pipe above the dunes" /><br /><b>Mirage Meridian</b><br />Desert, a loop, and a pipe you circle on the outside.</td>
    <td width="50%" valign="top"><img src="docs/tiles/nightpour.jpg" alt="The bend around the furnace, its inner half glowing red" /><br /><b>Nightpour Foundry</b><br />A steelworks that heats up while you race.</td>
  </tr>
</table>

[Maps and details for every track](docs/TRACKS.md)

## Four gliders

![Four gliders side by side: white, blue and red; two red hulls under a white arch; a violet flying wing; a yellow needle](docs/tiles/gliders.jpg)

From left to right: **Limelight** has no weak spot, **Parallax** is the toughest, **Undertow** turns best, and **Longshot** is the fastest but the most fragile.

## Controls

| | Keys | Gamepad | Phone |
| --- | --- | --- | --- |
| Throttle | W | A or RT | always on |
| Steer | A / D | left stick | drag on the left side |
| Boost | Space | X | big button |
| Brake | S | B or LT | small button |
| Drift | Shift | Y | small button in a turn |
| Strafe | Q / E | LB / RB | drag further |

![The same race on a phone, held upright and sideways](docs/phone.jpg)

On a phone, play upright or sideways and rotate whenever you like, even mid-race.

[Read the player's guide](docs/GUIDE.md) for rocket starts, slipstream, wrecks, settings and tips. Gamepad buttons follow the Xbox layout.

## Under the hood

Built with [Three.js](https://threejs.org) and TypeScript. Tracks and worlds are generated in code, and the game runs at more than 100 frames per second even on integrated Intel graphics (UHD 630). To run it yourself, you need Node 24 or newer:

```sh
npm install
npm run dev
```

[How it works](docs/DEVELOPMENT.md) · [Changelog](CHANGELOG.md) · [Goals](docs/GOALS.md) · [Known issues](docs/KNOWN_ISSUES.md)

## License

Maximum Velocity is an independent game and not affiliated with any other game or manufacturer. Name, gliders, tracks, worlds and graphics are original work. The song "Neon Velocity" was made with Suno Pro, the recorded sounds and the announcer were made for this game.

Code, models and graphics are free to use under the [MIT License](LICENSE). The only exception is the audio: music and recordings [stay with the game](src/audio/LICENSE.md). Three.js is under the MIT License too, see [licenses.txt](public/licenses.txt).
