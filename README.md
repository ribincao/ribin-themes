# ribin-themes

Animated backdrops for the Claude desktop app (Code tab): the 38 scenes of Anthropic's `theme-examples` plugin, plus 20 of my own and a `/my-themes` picker for them.

**[Play the live ones in your browser: themes.caolibin.com](https://themes.caolibin.com)**

## Live scenes

Thirteen of mine are programs for the GPU. They answer the pointer, and they follow what Claude is doing. Click one to play it.

| | |
|---|---|
| **Event Horizon**<br>[![Event Horizon](docs/gifs/event-horizon.gif)](https://themes.caolibin.com/#event-horizon) | **Rain on Glass**<br>[![Rain on Glass](docs/gifs/rain-on-glass.gif)](https://themes.caolibin.com/#rain-on-glass) |
| **Ink Mountains**<br>[![Ink Mountains](docs/gifs/ink-mountains.gif)](https://themes.caolibin.com/#ink-mountains) | **Sky Lanterns**<br>[![Sky Lanterns](docs/gifs/sky-lanterns.gif)](https://themes.caolibin.com/#sky-lanterns) |
| **Zen Garden**<br>[![Zen Garden](docs/gifs/zen-garden.gif)](https://themes.caolibin.com/#zen-garden) | **Soap Bubble**<br>[![Soap Bubble](docs/gifs/soap-bubble.gif)](https://themes.caolibin.com/#soap-bubble) |
| **Corkboard**<br>[![Corkboard](docs/gifs/corkboard.gif)](https://themes.caolibin.com/#corkboard) | **Notebook**<br>[![Notebook](docs/gifs/notebook.gif)](https://themes.caolibin.com/#notebook) |
| **Y2K Riverside Night**<br>[![Y2K Riverside Night](docs/gifs/y2k-riverside.gif)](https://themes.caolibin.com/#y2k-riverside) | **Aurora**<br>[![Aurora](docs/gifs/aurora.gif)](https://themes.caolibin.com/#aurora) |
| **Y2K Autumn Night**<br>[![Y2K Autumn Night](docs/gifs/y2k-autumn.gif)](https://themes.caolibin.com/#y2k-autumn) | **Station 07**<br>[![Station 07](docs/gifs/station-07.gif)](https://themes.caolibin.com/#station-07) |
| **Liquid Chrome**<br>[![Liquid Chrome](docs/gifs/liquid-chrome.gif)](https://themes.caolibin.com/#liquid-chrome) | |

| Scene | Your pointer | Claude works | A turn finishes | Claude waits on you |
|---|---|---|---|---|
| **Event Horizon**: a black hole, its light bent along real Schwarzschild paths | Looks around the hole; a press drops hot gas in | Gas feeds the disk | The jets fire | The bright rim breathes |
| **Rain on Glass**: Taipei through a wet window | Wipes the mist; a press splashes a drop | It rains harder | Taipei 101 takes its next color | The tower's lights breathe |
| **Ink Mountains**: a scroll painted in a real fluid, for light windows | The wet ink runs, then settles; a press lets ink fall | Wind goes through the mist | A plum blossom opens, up to fifteen | The seal glows |
| **Sky Lanterns**: festival night on the river at Pingxi | A press lets a lantern go | More lanterns rise | Three go up together | The flames breathe |
| **Zen Garden**: a dry garden in low sun, for light windows | Rakes the sand; a press sets rings in it | A rake smooths the garden again | A maple leaf falls | The candle breathes |
| **Soap Bubble**: thin film, with real interference colors | Stirs the film; a press blows a bubble | The film runs faster | Three bubbles go up in a string | Its light breathes |
| **Station 07**: a wet oil painting of a courtyard under a spaceport, for light windows | A lamp across the thick paint; drag for a palette knife that scrapes it to the drawing | Evening falls, the station lights up, more ships fly | A ship docks | The mast lamps breathe |
| **Liquid Chrome**: ferrofluid off a 2000 album cover, for light windows | A magnet: the metal leans to it and grows spikes; a press bursts it | A swell of spikes, and the drops circle | A drop falls in and rings the body | It breathes, pink at the rim |
| **Corkboard**: paper on pins, for light windows | Fans the cards; a press knocks the board | A draft lifts the cards | One more bulb lights, up to fifteen | Today's note glows |
| **Notebook**: a page by a window, for light windows | Draws in pencil; press and drag for ink | The pencil writes in the margin | A stroke joins the count (正 is five) and the paper plane flies | The pink note lifts and glows |
| **Y2K Riverside Night**: a pixel city that runs, for dark windows | A sparkler above, ripples below; a press in the sky fires a rocket | Cars fill the road | Three rockets | The lamps on the bank breathe |
| **Aurora**: curtains of light over a lake | Draws the curtains aside; a press sends a burst along them, or rings over the lake | The storm builds | A wave crosses, and a star falls | The light turns violet |
| **Y2K Autumn Night**: a pixel terrace in the wind | A lantern and a wind; a press throws leaves up | More wind, a bigger fire indoors | A gust and a falling star | The light in the house breathes |

Each also brings its own quiet sound (off until you turn it on with the speaker in the title bar) and its own app colors. Play them at [themes.caolibin.com](https://themes.caolibin.com), or clone the repo and open `docs/live/index.html`: one file that loads nothing and works offline.

Where a shader does not play (reduced motion, an older app, a GPU too weak), a still picture shows instead: traced from the scene, or, for Station 07, the corkboard, the notebook and the pixel nights, the drawing the scene is painted over.

## The other seven

| | |
|---|---|
| **Retro Desktop, Rain**<br>![Retro Desktop, Rain](docs/gifs/retro-desktop.gif) | **Retro Desktop, Snow Night**<br>![Retro Desktop, Snow Night](docs/gifs/retro-desktop-night.gif) |
| **Digital Rain**<br>![Digital Rain](docs/gifs/digital-rain.gif) | **Rainy Window (ASCII)**<br>![Rainy Window (ASCII)](docs/gifs/ascii-rain-window.gif) |
| **Lighthouse (ASCII)**<br>![Lighthouse (ASCII)](docs/gifs/ascii-lighthouse.gif) | **Black Hole**<br>![Black Hole](docs/gifs/black-hole.gif) |
| **Taipei 101 Fireworks**<br>![Taipei 101 Fireworks](docs/gifs/taipei-101.gif) | |

The cat in some of them is my cat, C++.

## Install

In Claude Code:

```
/plugin marketplace add ribincao/ribin-themes
/plugin install ribin-themes@ribin-themes
```

Then restart the Claude desktop app. If Anthropic's `theme-examples` plugin is installed, turn it off first: both register `/custom-theme`.

- `/my-themes` opens a card with thumbnails of my 20 themes. Click one, or press its key (`a`, `s`, `d`, `f`, `g`, `h`, `j`, `k` for the first eight; `1`–`9`, `q`, `w`, `e` for the rest); `0` turns the theme off.
- `/custom-theme` shows every theme, Anthropic's and mine. Anthropic's own Aurora is `aurora-ridge` here, so that `aurora` is mine.
- Themes draw in the desktop and mobile apps, not in the terminal.

## Build my themes yourself

My scenes are generated, not hand-written. From this folder:

```bash
node tools/build-mine.mjs        # writes hooks/mine/ and preview/
python3 tools/build-thumbs.py    # writes hooks/mine/thumbs.ts (needs Google Chrome and Pillow)
claude plugin validate .
```

- `tools/build-mine.mjs`: the list of my themes (titles, glass, colours), plus the digital rain and black hole scenes.
- `tools/ascii.mjs`, `tools/scenes2.mjs`: the other scenes. `tools/paper.mjs` and `tools/scenes3.mjs` draw the plates for four live scenes.
- `tools/pixelize.py`: turns a pixel-art PNG into SVG colour blocks (`tools/pixel/`); the Y2K plates are built from those.
- `preview/<id>.svg`: each scene on its own; open one in a browser to see it move.
- `tools/record-gifs.mjs`: records `docs/gifs/<id>.gif` for these seven, each scene behind a mock chat window (needs Chrome, ffmpeg and `playwright-core`; see the top of the file).

The live scenes are written by hand, in `hooks/live/<id>/scene.ts`, against Claude Code's shader language. Everything beside them is built (needs Google Chrome; the GIFs need ffmpeg):

```bash
npm i --prefix /tmp/rec playwright-core acorn && ln -s /tmp/rec/node_modules node_modules
node tools/live/build.mjs [id ...]     # stills, thumbnails, app colors, preview/<id>.svg
node tools/live/record.mjs [id ...]    # docs/gifs/<id>.gif (a few minutes)
node tools/live/page.mjs               # docs/live/index.html
node tools/live/card.mjs               # docs/live/card.jpg, the picture shared links show
npx wrangler deploy                    # themes.caolibin.com (only docs/live/ is served; needs my Cloudflare login)
claude plugin validate .               # what each shader costs, and whether the app takes it
claude plugin test .
```

- `tools/live/plates.mjs`: the drawings five scenes are painted over. The shader reads its cards, notes and pixels from there, so where things stand in the drawing and in `scene.ts` must agree.
- `tools/live/trace.mjs`: turns a painting into flat SVG shapes within the app's character limit; Station 07's (`tools/live/art/`) was made with an image model and traced with it.
- `tools/live/stage.mjs`: each scene's palette and what is staged for its still and its GIF.
- `tools/live/compile.mjs`, `tools/live/player.js`: compile a scene to WebGL2 and play it in a browser. They cover the part of the language these scenes use; `validate` is the judge of what the app accepts.
- `hooks/live/sounds.ts`: the sounds, as numbers.

What to know before changing one:

- Run `validate` after every edit: a scene can look right in a browser and still be refused for its cost. Scattered reads of a large texture cost the most, so lookups stay at 512 x 128 or smaller.
- Work done once at the start counts too: Aurora's mountains took a second to walk on a weak GPU until their heights went into a 512 x 128 texture first.
- The app freezes a scene that flashes a spot more than three times a second. Large dark shapes swept to and fro under the pointer are the usual cause; Ink Mountains thins its ink where it moves for this reason.
- A Claude Code that does not know an event refuses the whole module, so the scenes follow the session through long-standing events (`turn.start`, `turn.complete`, `classic.PermissionRequest`, `classic.PostToolUse`), not the newer `session.state`.
- No animals or people drawn in shader code: they look bad.

Every scene must stay under 131,072 characters (the app's limit for one SVG), and every SVG `id` needs a hyphen.

## Who pays

Hobby: no buyer.

## License

Apache-2.0, like the original. See `LICENSE` and `NOTICE` for what changed.

---

The rest of this file is the original `theme-examples` README.

## Theme examples

Thirty-eight scenes to paint behind your Claude Code desktop window, light and dark.

Pick a scene for a project or for one session: a lagoon seen from above, a night reef, a koi pond, halftone sunrises, pen-plotter tides, paper gardens, a departure board, a starfield in braille dots and more. Each scene is drawn for a dark or for a light window and is animated. Its motion stops when your system asks for reduced motion; see Motion and comfort below.

This plugin is an example of what a plugin can do with the backdrop of the desktop window: read it, copy it, change it. If you have an earlier copy installed under the name `desktop-themes`, turn that one off first: both ask for the same two command names, and the themes you chose there do not carry over.

## Use

- `/custom-theme` shows a card with every theme, under the kind of window each is made for, with a preview button.
- `/custom-theme list` names all thirty-eight, under the kind of window each is made for.
- `/custom-theme <name>` applies one to this project. Other open sessions of the project that have no choice of their own take it at their next turn. The name can be typed as the list prints it or as its title, in any case.
- `/custom-theme <name> session` applies it to this session only.
- `/custom-theme off` clears the project's theme. Other open sessions of the project that have no choice of their own clear at their next turn.
- `/custom-theme off session` clears this session alone. The project keeps its theme.
- `/fireworks` sets off a short show over the theme. One also goes off when Claude says "merged". One show runs at a time.
- `/fireworks auto off` turns off the show that goes off on "merged", and `/fireworks auto on` turns it on again. `/fireworks` itself still sets off a show.

## Light and dark windows

Each theme is made for a light or for a dark window; the card, the list and the answer to applying one say which. Twenty-six of the thirty-eight come in both kinds, and each of those names its twin. Whether the window follows a theme's kind is up to the app and depends on its version. Where the window keeps your own setting, pick a theme made for it, or change the setting under Settings, General, Appearance.

## Scenes that answer the pointer

Eighteen of the thirty-eight answer the pointer. They are nine pictures, each listed once for light windows and once, with ", Night" after its title, for dark ones: Duck Pond, Falling Sand, Field Lines, Garden Beetles, Koi Pond, Ripple Tank, Sea Sparkle, Semicolony, Star Chart. Each is a shader, a small program for the GPU, drawn over a still picture. Move the pointer over the margins beside the text, press, and drag.

Each draws itself light or dark to match the window, whichever entry you picked (Koi Pond's water is deep green in a light window and darker in a dark one): where the window keeps your own setting, its two entries draw the same picture and differ only in the tint of the glass panels. These scenes also need a Claude Code and a desktop app that play shaders. Where a shader does not play (an older Claude Code or desktop app, reduced motion, a GPU too weak for the scene), the still picture shows alone; it is a finished picture by itself. `claude plugin validate` prints what each shader costs. The app itself gives these scenes the pointer's position; the mod never receives it.

If you copy from this mod: a theme's row in `hooks/themes.ts` names its shader. Claude Code finds shader files by reading the source, so `hooks/interactive.tsx` writes each path out as a string. In a scene's SVG, give every `id` a hyphen, as in `k-deep`. The desktop app removes an id that is also the name of something built into a web page, such as `open` or `clear`, and says nothing, so a gradient, a mask or a clip that the picture refers to by that id goes missing. No such built-in name has a hyphen.

## Scenes with sound

Two of those nine pictures also have sound, in both of their entries: Koi Pond and Falling Sand. Sound is off until you turn it on with the speaker in the session's title bar, and the app keeps that choice. The menu beside the speaker sets the volume. It can also turn off the ambience (the steady sound in the background) and keep the short cues. The ambience plays while the session's window is in front and in use, and pauses while a permission request or a question waits. If one of these themes is applied and the title bar shows no speaker, your Claude Code or desktop app does not play theme sound yet.

- Koi Pond: still water, with a drip now and then. A press on the backdrop drops food with a plop, lower at the left of the window and higher at the right. Short cues mark a message sent, a finished turn, Claude waiting on you and a turn that ends in an error.
- Falling Sand: a steady pour, with a slide of sand now and then. A press pours with a short hiss. The same moments have cues, and each tool call is a single grain.

A press plays its sound when it is short, as you let go. A long press or a drag plays none.

Both are meant to be quiet and sparse, to sit under hours of work. The sound is numbers in `hooks/sounds.ts`, not a recording: layers of tones and noise that the app makes itself.

Sound needs a Claude Code and a desktop app that play it. On older ones these scenes look and behave the same, in silence. The mod is never told whether a sound played.

If you copy from this mod: an older Claude Code refuses a whole theme that names a sound, so `setBackdrop` in `hooks/register.tsx` asks for the theme with its sound first and, when that is refused, asks again without it. Keep that first ask apart from any other fallback; the comment there says why.

## What it needs

A version of Claude Desktop that draws a mod's backdrop behind the chat. Where no window has said that it draws one, every command still answers, and applying or previewing a theme, or typing `/fireworks`, adds that this window may not draw themes yet. A theme applied to the project is saved all the same.

## What it does not do

(In this fork: to move the live scenes, the mod also notes when a turn starts and ends, when Claude asks permission and when a tool has run. It keeps three facts in the session's state: whether Claude works, whether it waits on you, and a count of finished turns. It keeps no text.)

It looks at what Claude says for one word, "merged", and keeps none of it. At the start of each turn it checks the chosen theme and reads no text of your prompt. To tell which project a session in a git worktree belongs to, it asks Claude Code for the session's folder and repository, and looks from the project folder upward for an entry named `.git`; it opens no file. It writes a line to Claude Code's debug log saying how it found the project, and another whenever that changes, with no path in them; that log is kept when Claude Code runs with debugging on. If setting a theme with its sound fails, the theme is set without it. Unless the failure is an older Claude Code that does not know sound, the theme's name and the error's own words go to that log too. If a background step fails, it adds a dim line with the error's own words to the transcript; that line is not sent to Claude. It sends nothing anywhere.

It stores the name of the theme you chose, per project, under the project folder's path. For a session in a linked git worktree that is the path of the matching folder in the repository's main working tree. For a session with a choice of its own it stores that name under the session's id, and keeps it for the 200 sessions that chose last. If you turn off the show that goes off on "merged", it stores that too. A session's own state also has its choice, the theme being previewed and two flags for the card; that state lives in memory and ends with the session. To tell sessions apart it reads one environment variable, the desktop app's id for the session, and nothing else from your environment.

## Motion and comfort

If your system asks for reduced motion, every scene rests in a composed picture and the bursts of a fireworks show stay hidden, on purpose; with no theme set, a show lays its own night sky over the window for its few seconds under that setting too. Where the app draws without GPU acceleration, it stops a scene's motion. Whether the app's own Motion setting stops it too depends on the version of the app; the mod reads no setting of the app.

Sound does not follow these settings. Where you have turned it on, a theme's ambience and cues play while its picture rests, and a short press still makes its sound.

## Known limits

Parts of a scene's artwork lie under the chat text, the sidebar and the session rail. How each scene looks beside them has not been measured.

In a new session and after /clear, no theme shows until you send a message. In a reopened archived session, none shows at first.

Whether a theme shows is asked of the session, not of each window on it, and at the moment the theme is set. A window that connects afterwards can draw the theme all the same, and so can a window that has not told Claude Code that it draws themes.

A fireworks show over one of the scenes that answer the pointer lasts nine and a half seconds, two and a half more than over the other scenes. The scene does not move or answer the pointer during the show and for two or three seconds after it. Where the app holds scenes still, a show over one of them has no bursts.

With another backdrop mod installed, a fireworks show or a preview ends on a bare window until that mod sets its backdrop again. A session has one theme at a time, so on newer versions of Claude Code clearing a theme clears whichever one stands, another plugin's too.

A session that runs elsewhere, such as over SSH or in WSL, shares no saved theme with the sessions on this machine.

A session in a linked git worktree takes the theme of its project, and a theme applied or cleared there is the project's. Where the project is a folder below the top of its repository and the session starts at the top of the worktree, the session takes the theme of the repository's top folder, and a theme applied there is saved for that top folder.

A session started inside a submodule keeps a theme of its own folder. A theme that an earlier version saved under a worktree's own path is not read.

A session works out which project it belongs to when it first needs to, and in most cases keeps the answer until the plugin reloads. If a file system error interrupts that, the session can keep to its own folder's theme until then. In a worktree session whose working folder has moved away from the project folder, a theme applied to the project can be saved under the worktree's own path, where it is not found once the two folders are the same again.

On a disk that ignores upper and lower case, a project opened under another capitalisation of its path may not show its theme.

Where the app stops a scene's motion for a cause other than your system's setting, three scenes, `koi-mosaic`, `dither-dunes` and `dither-dunes-night`, keep some details in view that their resting picture hides.

With the keyboard alone, Escape does not put the `/custom-theme` card away. Its close button does, and so does choosing a theme on it; closing it does not return focus to the prompt field.

## License

Apache License 2.0. The full text is in the LICENSE file beside this one.
