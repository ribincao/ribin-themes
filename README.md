# ribin-themes

Animated backdrops for the Claude desktop app (Code tab): the 38 scenes of Anthropic's `theme-examples` plugin, plus 21 of my own and a `/my-themes` picker for them.

[![Ribin Themes: live backdrops for the Claude desktop app](docs/live/card.jpg)](https://themes.caolibin.com)

### [▶ Try my 21 themes in your browser: themes.caolibin.com](https://themes.caolibin.com)

Nothing to install: move the pointer, press, and give the mock Claude some work.

## My themes

Each one is a program for the GPU. It answers the pointer, and it follows what Claude is doing. Click a name to play it.

| Scene | Your pointer | Claude works | A turn finishes | Claude waits on you |
|---|---|---|---|---|
| **[Event Horizon](https://themes.caolibin.com/#event-horizon)**: a black hole, its light bent along real Schwarzschild paths | Looks around the hole; a press drops hot gas in | Gas feeds the disk | The jets fire | The bright rim breathes |
| **[Rain on Glass](https://themes.caolibin.com/#rain-on-glass)**: Taipei through a wet window | Wipes the mist; a press splashes a drop | It rains harder | Taipei 101 takes its next color | The tower's lights breathe |
| **[Ink Mountains](https://themes.caolibin.com/#ink-mountains)**: a scroll painted in a real fluid, for light windows | The wet ink runs, then settles; a press lets ink fall | Wind goes through the mist | A plum blossom opens, up to fifteen | The seal glows |
| **[Sky Lanterns](https://themes.caolibin.com/#sky-lanterns)**: festival night on the river at Pingxi | A press lets a lantern go | More lanterns rise | Three go up together | The flames breathe |
| **[Zen Garden](https://themes.caolibin.com/#zen-garden)**: a dry garden in low sun, for light windows | Rakes the sand; a press sets rings in it | A rake smooths the garden again | A maple leaf falls | The candle breathes |
| **[Soap Bubble](https://themes.caolibin.com/#soap-bubble)**: thin film, with real interference colors | Stirs the film; a press blows a bubble | The film runs faster | Three bubbles go up in a string | Its light breathes |
| **[Station 07](https://themes.caolibin.com/#station-07)**: a wet oil painting of a courtyard under a spaceport, for light windows | A lamp across the thick paint; drag for a palette knife that scrapes it to the drawing | Evening falls, the station lights up, more ships fly | A ship docks | The mast lamps breathe |
| **[Liquid Chrome](https://themes.caolibin.com/#liquid-chrome)**: ferrofluid off a 2000 album cover, for light windows | A magnet: the metal leans to it and grows spikes; a press bursts it | A swell of spikes, and the drops circle | A drop falls in and rings the body | It breathes, pink at the rim |
| **[Stained Glass](https://themes.caolibin.com/#stained-glass)**: leaded windows in a stone wall, for light windows | The sun behind the glass: its colors cross the floor the other way; a press lights the panes outward | The clouds part and beams fill the air | One more petal of the rose lights, up to fifteen | The heart of the rose breathes |
| **[Brass Orrery](https://themes.caolibin.com/#brass-orrery)**: a planetary machine on midnight velvet, for dark windows | A candle that runs along the turned brass; a press winds the train, every pair of gears in mesh | The planets speed up | The moon on the dial comes a day nearer full, up to fifteen | The balance slows and the sun breathes |
| **[Paper Lantern](https://themes.caolibin.com/#paper-lantern)**: a shadow box of cut paper, for dark windows | The lamp behind it: the shadows of each sheet slide over the next; a press sends up petals | The lamp turns up, and the wind brings clouds and petals | One more window lights, up to fifteen | The moon breathes |
| **[Night Train](https://themes.caolibin.com/#night-train)**: a sleeping car on a moonlit coast, for dark windows | A hand held to the glass: the reflections go and you see out; a press blows the whistle, and steam goes by | The train puts on speed | A station passes, and the ticket gets a hole, up to fifteen | The train slows to a walk and the lamp breathes |
| **[Living Atlas](https://themes.caolibin.com/#living-atlas)**: a surveyor's map with real heights under it, for light windows | The ground rises and its contours redraw, an island if you are out at sea; a press brings rain that runs down the slopes | The red route goes on, under passing clouds | It reaches the next place and plants a flag, up to fifteen | The ring round the next place breathes |
| **[Silk Embroidery](https://themes.caolibin.com/#silk-embroidery)**: blue and green mountains in silk and gold thread, for light windows | The light: each field of stitches shines at an angle of its own; a press sends a ring through the cloth | A needle fills the next blossom, petal by petal | That blossom is done, up to fifteen | The drawing of the next one breathes |
| **[Prism](https://themes.caolibin.com/#prism)**: white light traced ray by ray through glass, for light windows | Holds the lamp, and the spectrum follows; a press spins the glass near it | Two more lamps come on and the glass turns | One more line lights on the spectrum card, up to fifteen | The beam draws in to a thread and breathes |
| **[Storm Light](https://themes.caolibin.com/#storm-light)**: a lighthouse over a sea in three dimensions, for dark windows | The beam goes where you point; a press heaps up a great sea | More wind and rain, and the sea runs higher | One more ship comes in to the roads, up to fifteen | The wind drops and the light breathes |
| **[Corkboard](https://themes.caolibin.com/#corkboard)**: paper on pins, for light windows | Fans the cards; a press knocks the board | A draft lifts the cards | One more bulb lights, up to fifteen | Today's note glows |
| **[Notebook](https://themes.caolibin.com/#notebook)**: a page by a window, for light windows | Draws in pencil; press and drag for ink | The pencil writes in the margin | A stroke joins the count (正 is five) and the paper plane flies | The pink note lifts and glows |
| **[Y2K Riverside Night](https://themes.caolibin.com/#y2k-riverside)**: a pixel city that runs, for dark windows | A sparkler above, ripples below; a press in the sky fires a rocket | Cars fill the road | Three rockets | The lamps on the bank breathe |
| **[Aurora](https://themes.caolibin.com/#aurora)**: curtains of light over a lake | Draws the curtains aside; a press sends a burst along them, or rings over the lake | The storm builds | A wave crosses, and a star falls | The light turns violet |
| **[Y2K Autumn Night](https://themes.caolibin.com/#y2k-autumn)**: a pixel terrace in the wind | A lantern and a wind; a press throws leaves up | More wind, a bigger fire indoors | A gust and a falling star | The light in the house breathes |

Each also brings its own quiet sound (off until you turn it on with the speaker in the title bar) and its own app colors. To play them offline, clone the repo and open `docs/live/index.html`: one file that loads nothing.

Where a shader does not play (reduced motion, an older app, a GPU too weak), a still picture shows instead: traced from the scene, or, for Station 07, Liquid Chrome, the corkboard, the notebook and the pixel nights, the drawing the scene is painted over.

## Install

In Claude Code:

```
/plugin marketplace add ribincao/ribin-themes
/plugin install ribin-themes@ribin-themes
```

Then restart the Claude desktop app. If Anthropic's `theme-examples` plugin is installed, turn it off first: both register `/custom-theme`.

- `/my-themes` opens a card with thumbnails of my 21 themes. Click one to apply it; Off clears the theme.
- `/custom-theme` shows every theme, Anthropic's and mine. Anthropic's own Aurora is `aurora-ridge` here, so that `aurora` is mine.
- Themes draw in the desktop and mobile apps, not in the terminal.

## Build my themes yourself

The scenes are written by hand, in `hooks/live/<id>/scene.ts`, against Claude Code's shader language. Everything beside them is built (needs Google Chrome):

```bash
npm i --prefix /tmp/rec playwright-core acorn && ln -s /tmp/rec/node_modules node_modules
node tools/live/build.mjs [id ...]     # stills, thumbnails, app colors, preview/<id>.svg
node tools/live/page.mjs               # docs/live/index.html
node tools/live/card.mjs               # docs/live/card.jpg, the picture shared links show
npx wrangler deploy                    # themes.caolibin.com (only docs/live/ is served; needs my Cloudflare login)
claude plugin validate .               # what each shader costs, and whether the app takes it
node tools/live/cover.mjs [id ...]     # whether each `shapes` draw stays within the `cover` it declares
claude plugin test .
```

- `tools/paper.mjs`, `tools/scenes3.mjs`: draw the plates for the corkboard, the notebook and the two Y2K nights. `tools/pixelize.py` turned the pixel art into the color blocks in `tools/pixel/`.
- `tools/live/plates.mjs`: the drawings five scenes are painted over. The shader reads its cards, notes and pixels from there, so where things stand in the drawing and in `scene.ts` must agree.
- `tools/live/trace.mjs`: turns a painting into flat SVG shapes within the app's character limit; Station 07's (`tools/live/art/`) was made with an image model and traced with it.
- `tools/live/stage.mjs`: each scene's palette and what is staged for its still.
- `tools/live/compile.mjs`, `tools/live/player.js`: compile a scene to WebGL2 and play it in a browser. They cover the part of the language these scenes use; `validate` is the judge of what the app accepts.
- `hooks/live/sounds.ts`: the sounds, as numbers.

What to know before changing one:

- Run `validate` after every edit: a scene can look right in a browser and still be refused for its cost. Scattered reads of a large texture cost the most, so lookups stay at 512 x 128 or smaller.
- Two things look right in a browser and pass `validate`, and still go missing in the app. A vertex's `at` must be a `vec2`: the types allow a `vec4`, but the compiler writes two lanes and a fixed depth (`compile.mjs` refuses one). And a `shapes` draw should cover no more than its `cover`, in windows of 1512 x 945 points, at the window sizes people use: `cover.mjs` measures it.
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
