# Making an animated short

Start with [The Last Two](exports/The_Last_Two.mp4) or scan its [20 shots](exports/The_Last_Two_Shots.jpg). The story opens on a bell, cuts to the person who understands it, then returns to the bell to reveal the cost of her decision.

## In the Director

1. Create a story and review the suggested cast. Give each new character a distinct name, silhouette, clothing color and recognizable feature. The studio builds actors from a library of drawn parts and varies the design for each newly generated character.
2. Select **New animated look** to try another design. This changes the animated actor locally without requesting a portrait. Use **Approve** to keep a recurring character consistent across episodes. Use **Unlock** to change that character again.
3. For animated scenes, leave **Optional: Generate AI Plates** off. Generated scene images replace the animated staging on those shots. **AI portrait** creates a separate reference image for the plate workflow.
4. Check the first few seconds on a phone-sized preview with sound off. Show the unusual object, the immediate danger and the lead's reaction. Reserve close-ups for moments when a decision changes the story.
5. Save the storyboard and use **Sync Audio Mix** after narration changes. Check captions, the final line and the tail of the music. Use **Download Video** or **Render Latest & Download**. For browser encoding, use a current desktop Chrome with WebCodecs. The browser uses WebM if H.264 or AAC encoding is unavailable.

## Directing a shot in the story data

Set `visualMode` to `ai_scene` and leave `sceneAssetUrl` empty for live story animation. Put only the people visible on camera in `presentCastIds`, lead first. Set `speakerCastId` to `narrator` for off-camera narration. Give each new camera setup a distinct `shotGroupId`.

| Story moment | Shot scale | Direction |
| --- | --- | --- |
| Establish the danger | `wide_establishing` | Show the setting before cutting to the lead. |
| Show the choice | `closeup_emotion` | Keep one actor in frame and change the expression. |
| Show an exchange | `two_shot` | Put the two people in the order they should appear. |
| Reveal the consequence | `object_macro` | Name a supported prop in the scene direction. |

The current animated inserts recognize bell, key, canal, gate, ring and phone. New types of props need their own illustration and movement. The sample uses two custom palace and flood backgrounds, a manually directed shot plan, and a separately produced voice and score. Other settings use the existing scene library unless additional artwork is supplied.

The local sample's [timed shot plan](studio/out/bell/episode.json), [soundtrack](studio/out/bell/mix.wav) and [QA report](studio/out/bell/qa.json) are working files under the ignored `studio/out` directory. Keep a copy of that folder if moving the sample between machines.
