# HSK 1 Characters

**My Tuk-Tuk Took a Wrong Turn Into a World Where Nothing Exists Until I Learn Its Character**

An Android app for learning every HSK 3.0 Level 1 character, 10 a day, by reading a novel that is written in the characters you already know. It works offline and has no ads or accounts.

**[Download the latest APK](https://github.com/rshenal10400/hsk1char/releases/latest/download/hsk1char.apk)**, open it on your phone, and allow installs from that source when Android asks. Needs Android 7 or newer. Installing over an older version keeps your progress.

![Four screens: the first line you can't understand, chapter 6, the home screen on day 10, and a character card](docs/screens.jpg)

## The story

You fall asleep in a tuk-tuk in Colombo and wake up in 汉字国, Hanzi Country, where a thing only exists if you know the character for it. You don't know any. On the first night an old woman tells you something important, and you can't understand a word.

- **One chapter a day.** Learning the day's ten characters opens the next chapter. There is a prologue and 33 chapters, in two parts.
- **What you don't know is mist.** Characters you haven't learned are blurred on the page, and muffled in the recording, so a sentence sounds the way a half-understood sentence sounds.
- **Writing is the magic.** At turning points you write a character by hand, and the thing appears in the picture.
- **Her message clears as you learn.** It has 72 characters, and it sits on the home screen. The last two clear on day 25.
- **Old chapters change.** Lines that were mist the first time can be read later. Somebody has been talking since chapter 2.

## What a day looks like

1. **Review** the characters that are due. Characters you know come back after 2, 4, 8, 16, 35 and 70 days.
2. **Learn 10 new characters** on one theme, in two groups of five with a short quiz after each. Each card has pinyin, tone, meaning, audio, stroke order, tracing practice, a picture to remember it by, example words and two example sentences.
3. **Read the chapter** those ten characters open.

You can also browse and search all characters, change the daily number, slow the audio down, hide the pinyin, show the English under the story, set a daily reminder, and move your progress to another phone.

## Which characters

Two official lists are called HSK 3.0 Level 1. The app has both, 325 characters in total, which takes 33 days at 10 a day.

| List | Characters | Days in the app | Story |
| --- | --- | --- | --- |
| HSK exam syllabus (November 2025), recognition list | 246 | 1–25 | Part one, chapters 1–25 |
| Only in the 2021 standard (GF 0025-2021), Level 1 | 79 | 25–33 | Part two, chapters 26–33 |

Settings can limit the app to either list. Part one uses only the exam list, except for one word that stays in the mist until the last day.

## Code

| Folder | What it is |
| --- | --- |
| `app/` | The app itself: plain HTML, CSS and JavaScript, with data and audio. `novel.js` is the reader, `scene.js` draws the pictures |
| `android/` | The Android shell: offline pages, audio playback, reminders |
| `tools/` | The content, and the scripts that build the data and audio |

Every push to `main` that changes `app/` or `android/` builds the APK, tries it on an emulator and publishes a release. To run the app in a browser: `cd app && python3 -m http.server`.

### Changing the story

`tools/story.txt` is the whole novel in plain text, and its first lines explain the format. `build_story.py` refuses any line that uses a character before its day.

```
pip install pypinyin sherpa-onnx soundfile   # also needs ffmpeg with rubberband
python3 tools/build_story.py             # checks story.txt, writes app/story.js
python3 tools/make_lexicon.py REF        # exact pronunciations for the voices
python3 tools/make_story_audio.py REF    # records new or changed lines
python3 tools/build_story.py             # puts the new timings into app/story.js
```

`story_cast.json` and `story_voices.json` say who speaks with which voice.

### Changing a card

Edit `tools/content_1.txt` or `content_2.txt` (`character|pinyin|meaning|words|sentence|sentence|picture`), then run `build_data.py`, `make_lexicon.py REF` and `make_audio.py REF`. Clips are numbered in content order, so delete `app/audio/[cws]*.mp3` first if you add or remove a word.

`REF` is a folder with [kokoro-multi-lang-v1_1](https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models) as `kok/`, [audio-cmn](https://github.com/hugolpz/audio-cmn) as `audio-cmn/`, and [SenseVoice](https://github.com/k2-fsa/sherpa-onnx/releases/tag/asr-models) as `sv/`. In `kok/`, rename `lexicon-zh.txt` to `lexicon-zh.orig.txt`. SenseVoice listens to each computer-voice clip, and a clip that doesn't match its pinyin is recorded again. In the story, 5 of the 475 clips never matched. They are close calls, such as 真大 heard as 真的.

`android/sideload.keystore` is public on purpose. It only lets a new APK install over an older one. Use a private key if you ever publish to a store.

## Credits

- Character lists: [hsk30](https://github.com/harukicoder/hsk30) (2025 syllabus extraction) and [ivankra/hsk30](https://github.com/ivankra/hsk30) (MIT, 2021 standard)
- Recorded characters and words: [Audio-CMN](https://github.com/hugolpz/audio-cmn/) (CC BY-SA 4.0, 2015), Chen Wang, Yue Tan, Nicolas Vion, Hugo Pierre Lopez. Trimmed, level-adjusted and re-encoded here; those clips stay under CC BY-SA 4.0. `tools/src.json` lists them.
- Computer voices for the other words, all sentences and the story: [Kokoro v1.1-zh](https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh) (Apache 2.0), run with [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx)
- Strokes: [Hanzi Writer](https://hanziwriter.org) (MIT) with [Make Me a Hanzi](https://github.com/skishore/makemeahanzi) data, from Arphic Technology fonts (Arphic Public License)

The story, pictures, meanings, sentences and memory pictures were made for this app with Claude. No native speaker has checked the Chinese yet. Licence texts are in `licenses/`.
