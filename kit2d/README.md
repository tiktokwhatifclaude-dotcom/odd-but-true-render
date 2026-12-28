# Odd But True kit v3: complete true-story videos, painted 2D, 1080x1920, 60 fps

Instructions for Claude in a new chat. This kit makes the WHOLE video: story, voice, sets, acting, subtitles, sound, music, render.
`story/` is a complete finished film (Fu the orangutan, 51.3 s) that Samir accepted. **It is the model: same process, same level.**
Before anything: read this file, look at `story/storyboard.jpg`, `norton/stills/*.jpg` and `reference/*.jpg`, watch frames of `story/fu-preview.mp4`, then read `story/film.js`.
`reference/` shows target quality only. Never redraw its characters, costumes or castle. Always make original ones.

## Start
```
npm install          # only @napi-rs/canvas. ffmpeg and python3 + numpy must be there
npm run fu           # nine moments of the finished film
npm run norton       # restaurant and street stills (the newest, most detailed sets)
npm run cast         # the characters side by side
```

## The process, in order
**1. Story.** Check the facts on the web first, and correct Samir's brief if a number is a legend. Fact-check what the script claims, not only the idea.

**2. Script,** 50 to 60 seconds, about 150 to 170 words. First sentence = the whole absurd idea in one breath ("This orangutan picked the lock on his own cage, and let his keepers take the blame."). Short spoken sentences, one turn every 5 to 8 seconds, a warm or funny last line. Show the script and the list of places. **Wait for his OK.**

**3. Voice.** ElevenLabs connector, model `eleven_v4`, voice "Mike" `cBTYF7NiJbR8Bvmdeuse`, one take. Emotion tags in the text: `[excited, fast]` for the hook, `[storytelling]`, `[deadpan]`, `[amused]`, `[serious]`, `[mischievous]`, `[laughs]`, `[soft]`.
Estimate first (`estimate_only: true`), **say the credit cost, wait for his yes**, then generate once (a 55 to 60 s script costs about 550). Claude cannot download the file: Samir downloads the MP3 and uploads it in the chat.

**4. Word timings.** Convert to 16 kHz mono wav, put it in `align/` on a branch of his GitHub repo that contains `github/workflows/align.yml` as `.github/workflows/align.yml`. The JSON arrives on branch `align-out`. Then:
```
python3 tools/captions.py words.json caps.json script.txt     # prints words it heard differently
python3 tools/envelope.py voice.mp3 env.json                  # loudness, for the mouths
```
Do not use his `main` branch: another chat works there. Make a branch for each film.

**5. Sets.** One file per place, painted with `layer(...)`, larger than the screen. Models: `norton/street.js` (houses, shops, cobbles, lamp, cable car), `norton/sets.js` (restaurant: wallpaper, bar, mirror, tables, chairs, palm), `story/sets.js`, `story/house.js`, `story/decor.js`.
Reach that density before showing anything. Then show stills. **Wait for his OK.**

**6. Scenes.** Copy the pattern in `story/film.js`: a function per scene `X_(g)` where g = seconds in the narration, a `cam` with `hk` keyframes, `M.act(...)` for the poses, `who(...)` to draw a lit character, `finish(...)` for the light. The `SC` list holds start times and transitions (`melt` through light, `whip` fast pan). About 10 or 11 scenes for a minute, each with at least one camera move.
Every visual change lands on the word that says it (read the times in `words.json`).

**7. Subtitles.** `subtitle(caps,g,W,1354,{font:'Cap',size:76,color:'#ffffff'})`: one word at a time, white, black edge, Inter ExtraBold in `story/fonts`.

**8. Sound.** Copy `story/audio.py`: every effect is made in code and placed at a time. Effects stay well under the voice.

**9. Music.** ElevenLabs `eleven_music_v2_5`, quirky and comedic, generic, instrumental, the mood changing with the story; give it the timing of the sections. Say the cost first (Fu: quoted 715, charged 390). He uploads the MP3. Then:
```
python3 tools/mix.py voice.mp3 mix.wav music.mp3 final.wav 51.3
```

**10. Render on GitHub,** so it does not use his limit. On your branch: this kit in `kit2d/` (leave out `reference/`, `examples/`, `story/fu-preview.mp4`: the repo is public), `github/workflows/render2d.yml` in `.github/workflows/`, and push `kit2d/render.txt` with one line: `story/film.js FuShort 20 story/mix.mp3` (scene file, name, machines, audio). The film arrives on branch `render-<name>`. Files over 95 MB are split: `cat name.mp4.part* > name.mp4`. 51 s took under 4 minutes with 20 machines. Do not poll in a loop.
Local render: `node tools/render.js story/film.js out.mp4 story/mix.mp3` (3 to 4 s per frame on 2 cores: hours for a whole film).

**11. Check and deliver.** `node tools/check.js film.mp4` (60 fps, no repeated frames, jumps only at transitions and subtitle pops), look at a frame of every scene, then **send the original-quality file**, not a compressed copy. Changing only the music: `-c:v copy`, no new render.

## What is in it
| Path | Use |
|---|---|
| `core/light.js` | the most important file: `MOOD`, `gradientSky`, `cirrus`, `cumulus`, `haze`, `birds`, `lit()`, `bokeh`, `sparks`, `pollen` |
| `core/nature.js` | landscape, bark, foliage, bush, grass, meadow, flowers, palettes |
| `core/materials.js` | metal, gold trim, engraving, gems, wood |
| `core/motion.js` | `act`, `alive`, `walk`, `follow`, `settle`, `talk`, `blink` |
| `core/stage.js` | `layer`, `Stage` (camera with depth, final light), `falling`, `subtitle` |
| `characters/human.js` | the full human from one pose object. Hats: ranger, cap, bowler, bonnet, plume. Outfits: coat, shirt, dress, uniform with epaulettes. `legs:false` for someone seated behind a table, `only:'armR'` to redraw one arm in front of a table |
| `characters/cast.js` | the people. Copy one and change everything |
| `characters/closehand.js`, `props.js` | open palm; padlock, key, lantern, wire |
| `story/` | the finished orangutan film, with voice, timings, effects, music |
| `story/apes.js` | orangutans: fur, faces, hands |
| `norton/` | sets of the next film: restaurant and San Francisco street |
| `tools/` | still, render, check, cast sheet, captions, envelope, mix |

## Look: rules measured on the reference
1. **One sun.** Choose its side once. Clouds, trees, grass and people are all lit from there. Every character and prop goes through `G.lit(...)`.
2. **Proportions.** About 4.5 heads tall. Round face, short chin, nose and mouth small and close together, big calm eyes halfway down the head. Long thin neck, narrow sloping shoulders, slim arms, small hands and shoes.
   Eyes: both irises look the same way, the upper lid covers the top of the iris, the lower lid touches it. White all around the iris is only for a shock.
3. **Thin dark-brown outlines (about 2 px).** Never thick black. No outline on distant scenery.
4. **Detail everywhere it is sharp:** seams, stitches, creases at elbows, buttons, hair lock by lock, bark ridge by ridge, thousands of grass blades.
5. **Depth:** sky, clouds, hazy hills, middle trees, ground, characters, then blurred flowers or leaves close to the lens. Haze between the layers.
6. **Close-ups:** the subject is razor sharp and the background is the same place strongly blurred (`layer(..., {blur:24})`) with `bokeh` and `sparks`.
7. **Always something floating:** dust, petals, leaves, light specks.
8. Feet sink into the grass (`tufts` in front). Nothing floats, nothing passes through anything.

## Movement: rules
- Real 60 fps: every frame is drawn, never duplicated. The reference is true 60 fps with 37 cuts in 59.8 s.
- Eyes move first, then the head, then the body, then the hands. `act()` does it. Hands travel on arcs and settle softly.
- Nothing is ever frozen: wrap every pose in `alive()`. Movements stay small and calm.
- Everything is a function of `t` with seeded randomness, so nothing flickers. Never use `Math.random()`.
- Hair, coat and keys trail behind: `follow` and `vel`.
- Elbows place themselves. Give only the wrist: `armL:{to:[x,y],pose:'open',front:1}`. Rest is about `[-116,-446]`, chest `[-30,-620]`, hip `[-88,-505]`, hat brim `[152,-984]`. Keep `front:1` constant during a shot.
- Hands: `relax open flat point grip pinch`. Check that the hand direction makes sense in the still.
- Camera: `hk` keyframes (never stops dead). Move between moments with the camera or melt through light, avoid hard cuts.

## Rules set by Samir
- Decor and objects make the strength of these videos: always as detailed as the characters. Bare walls and simple houses are refused. Quality must not drop after the first scene.
- Scale and perspective must make sense. Complete bodies. **People at a table are really seated:** lower them so the table edge crosses the chest, show the chair back behind the shoulders, clip what would show under the cloth.
- Hands must point where a real hand would, and touch what they hold.
- The hook grabs and moves from the first frame. Smooth transitions, no dead cuts.
- Characters look very different from each other. Expressions fit the moment. Not everyone faces the camera. The mouth moves only when they speak.
- Eyes: both look the same way, the lid covers the top of the iris.
- No stickers with text, no words on signs (use a picture), no question marks. No hands above the head without a reason.
- Light work matters: warm rim on the sun side, glow, floating pollen, falling leaves, sparks.
- Before showing stills, check that nothing floats and nobody passes through furniture.
- Say the credit cost before every ElevenLabs generation. If something fails, stop and tell him with a solution. Do not retry in a loop.
- Older notes (no noses, real 3D objects, thick black outlines) belong to his stickman style. This painted style replaced them.

## Bugs already paid for
- Blob colours need `rgba(...)`, not hex. Never use `Math.random()`.
- Pass every character and prop through `G.lit`, or it looks pasted on.
- Draw street lamps and posts before anything that drives in front of them.
- Soften long shadows with a blur filter, or their start shows as a straight edge.
- A big blurred layer is painted once, never in each frame.

## Known limits, to improve
- People turn up to three-quarters: no true profile or back view yet.
- Walking is good for short entrances, not for a long side-on walk.
- Talking scenes need livelier staging than in the Fu film.
- Claude cannot listen to the audio: ask Samir to check the sound.
