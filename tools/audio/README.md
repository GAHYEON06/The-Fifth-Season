# Rebuild the story soundtrack

Run from the repository root with Node, FFmpeg, ffprobe, Python, NumPy and SciPy installed. Use a separate scratch directory. The first synthesis downloads public Kokoro weights. Only the two mixed films are runtime assets.

    npm install --prefix tools/audio --no-save --package-lock=false kokoro-js@1.2.1
    python tools/audio/compose_music.py --section opening --duration 60 --output ../mix/opening_music.wav
    python tools/audio/compose_music.py --section ending --duration 48 --output ../mix/ending_music.wav
    node tools/audio/voice.mjs ../mix
    python tools/audio/render_narration.py ../mix

The mixer copies only the picture streams from dist/assets, ducks the score under each line, checks shot boundaries and decoded peaks, and replaces the two films after verification. See verification.json in the scratch directory. The model and preset are documented in CREDITS.md.
