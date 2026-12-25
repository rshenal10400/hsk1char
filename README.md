# HSK 1 Characters

An Android app for memorising every HSK 3.0 Level 1 character, 10 a day. It works offline and has no ads or accounts.

**[Download the latest APK](https://github.com/rshenal10400/hsk1char/releases/latest/download/hsk1char.apk)**, open it on your phone, and allow installs from that source when Android asks. Needs Android 7 or newer.

## What a day looks like

1. **Review** the characters that are due. Say what you remember, reveal the answer, and choose *Forgot*, *Hard* or *Knew it*. Characters you know come back after 2, 4, 8, 16, 35 and 70 days.
2. **Learn 10 new characters** on one theme, in two groups of five. Each card has:
   - pinyin, tone and meaning
   - audio for the character, its words and its sentences
   - a stroke-order animation, and tracing practice
   - a short picture to remember it by
   - one or two words and two example sentences, with pinyin and English
3. **Quick quiz** after each group: meaning, listening and fill the gap. A character counts as learned once you get it right.

You can also browse and search all characters, change the daily number, slow the audio down, hide sentence pinyin, set a daily reminder, and move your progress to another phone.

## Which characters

Two official lists are called HSK 3.0 Level 1. The app has both, 325 characters in total, which takes 33 days at 10 a day.

| List | Characters | Days in the app |
| --- | --- | --- |
| HSK exam syllabus (November 2025), recognition list | 246 | 1–25 |
| Only in the 2021 standard (GF 0025-2021), Level 1 | 79 | 25–33 |

Settings can limit the app to either list.

## Code

| Folder | What it is |
| --- | --- |
| `app/` | The app itself: plain HTML, CSS and JavaScript, with data and audio |
| `android/` | The Android shell: offline pages, audio playback, reminders |
| `tools/` | Content and the scripts that build `app/data.js` and `app/audio/` |

Every push to `main` that changes `app/` or `android/` builds the APK, tries it on an emulator and publishes a release. To run the app in a browser: `cd app && python3 -m http.server`.

To change a word or sentence, edit `tools/content_1.txt` or `content_2.txt` (`character|pinyin|meaning|words|sentence|sentence|picture`), then:

```
pip install pypinyin sherpa-onnx soundfile
python3 tools/build_data.py            # writes app/data.js and tools/clips.json
python3 tools/make_lexicon.py REF      # exact pronunciations for the voice
python3 tools/make_audio.py REF        # records missing clips
```

`REF` is a folder with [kokoro-multi-lang-v1_1](https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models) as `kok/`, [audio-cmn](https://github.com/hugolpz/audio-cmn) as `audio-cmn/`, and [SenseVoice](https://github.com/k2-fsa/sherpa-onnx/releases/tag/asr-models) as `sv/`. In `kok/`, rename `lexicon-zh.txt` to `lexicon-zh.orig.txt`. SenseVoice listens to each computer-voice clip and re-records it until the pinyin matches. Clips are numbered in content order, so delete `app/audio/` first if you add or remove a word.

`android/sideload.keystore` is public on purpose. It only lets a new APK install over an older one. Use a private key if you ever publish to a store.

## Credits

- Character lists: [hsk30](https://github.com/harukicoder/hsk30) (2025 syllabus extraction) and [ivankra/hsk30](https://github.com/ivankra/hsk30) (MIT, 2021 standard)
- Recorded characters and words: [Audio-CMN](https://github.com/hugolpz/audio-cmn/) (CC BY-SA 4.0, 2015), Chen Wang, Yue Tan, Nicolas Vion, Hugo Pierre Lopez. Trimmed, level-adjusted and re-encoded here; those clips stay under CC BY-SA 4.0. `tools/src.json` lists them.
- Computer voice for the other words and all sentences: [Kokoro v1.1-zh](https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh) (Apache 2.0), run with [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx)
- Strokes: [Hanzi Writer](https://hanziwriter.org) (MIT) with [Make Me a Hanzi](https://github.com/skishore/makemeahanzi) data, from Arphic Technology fonts (Arphic Public License)

Meanings, sentences and memory pictures were written for this app with Claude. Licence texts are in `licenses/`.
