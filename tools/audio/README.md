# Story narration source

Current voice: Microsoft Edge standard en-GB-RyanNeural, rate -15%, pitch -3Hz, rendered through free edge-tts 7.4.2. No paid audio tools or voice cloning. Previous mix: -38%, -8Hz.

Opening:60s,24fps; aligned spoken duration 31.48004s (previous 42.58356s). Ending:48s,24fps; speech 22.69608s (previous 30.47176s). Existing H264 bitstreams are exactly unchanged. Original deterministic music score/tempo is preserved and re-ducked under the new voice.20 cached speech MP3s matched text/voice/rate/pitch before this render; no new online generation was needed during the final mix.

Install edge-tts==7.4.2 numpy scipy in an isolated Python environment. FFmpeg/ffprobe paths are set in render_narration.py. Put original H264 source movies at opening_old.mp4/ending_old.mp4. Recreate original music with compose_music.py --duration 60 (or --duration 48) and --section opening/ending (see script help). Run python tools/audio/render_narration.py from repo root. It uses valid cached clips without asyncio/network; missing or changed clips invoke online TTS. Runtime media playback never calls online TTS.

Full decode, exact duration/frame count, words fitting each shot, zero clipped samples and4x true-peak headroom passed. Decoded true peaks:-1.796dBFS/-1.481dBFS. Human listening and in-game audio quality have not been independently verified.

Generated outputs/ are copied to dist/assets/opening.mp4 and ending.mp4. Verification/Narration_Speed_Verification.json includes hashes/segments. Do not commit temporary MP3/WAV/deps.
