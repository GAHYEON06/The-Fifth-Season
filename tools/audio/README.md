# Story narration source

The current opening/ending use the original English RyanNeural synthetic voice at rate -38% and pitch -8Hz. The previous -45% mix spoke about 10% more slowly. Video pictures and 60/48-second durations are unchanged.

Install `edge-tts==7.4.2 numpy scipy` in an isolated Python environment. FFmpeg/ffprobe must be installed; adjust the two executable paths in render_narration.py for your platform.
Download the current dist/assets/opening.mp4 and ending.mp4 as opening_old.mp4 and ending_old.mp4 in this folder. They provide the H264 picture tracks; their old sound is not reused.

From the repository root:

```sh
python tools/audio/compose_music.py --duration 60 --output tools/audio/opening_music.wav --section opening
python tools/audio/compose_music.py --duration 48 --output tools/audio/ending_music.wav --section ending
python tools/audio/render_narration.py
```

The files are written into outputs/. Verify the report, then replace dist/assets/opening.mp4 and ending.mp4. Speech uses the free online Edge TTS service; runtime playback needs no TTS API. Do not commit the temporary WAV/MP3/dependency files.
