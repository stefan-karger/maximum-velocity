# Logo

An M with a V inside it, for Maximum Velocity: white like the lettering, cyan like the lights along the track. Thin strips have slipped sideways, as if the picture could not keep up. Behind it is the first track, Saltglass Barrage.

| File | Use |
| --- | --- |
| `icon.png` | larger than 48 px, on the track |
| `icon-small.svg` | up to 48 px: the sign alone, without the glitch |
| `wordmark.svg` | on dark or busy backgrounds |
| `wordmark-plain.svg` | the same letters without the glitch |
| `wordmark-dark.svg` | on light backgrounds |

`scenes/` holds the pictures behind the logo. They are frames from the game itself, taken with a camera next to glider number 25.

`node scripts/logo.mjs` draws all of these, the app icons and preview image in `public/`, the lettering on the start gate and the banner in `docs/`. Change shapes and colours there, not in the files.
