# The Fifth Season

An independent game by **kelly** for OpenGame Game Jam #1.

## Art and sound

- Forest, stone, ground and lantern sources adapted from [Poly Haven](https://polyhaven.com/license) (CC0), including [Lantern 01 by Rajil Jose Macatangay](https://polyhaven.com/a/Lantern_01), tree_small_02, pine_sapling_small, fir_sapling, rock_moss_set_01, forest_floor and forest_ground_04. See the asset manifests for conversion records.
- Snow surfaces adapted from [ambientCG Snow 001](https://ambientcg.com/view?id=Snow001) ([CC0](https://ambientcg.com/license)).
- Original procedural ruins, foliage, seasonal transitions, puzzles and lantern effects built for this game.
- Original score including A Light Kept Warm, composed and synthesized with Python, NumPy and SciPy. Interactive sounds use Web Audio.

## AI assistance

- OpenAI Codex / GPT helped with design, text, implementation, procedural graphics, composition code, testing and optimization.
- OpenAI image generation was used for the title, illustrated story frames, masonry and leaf textures.
- English narration is synthetic. Both films use the British male preset bm_george from [hexgrad Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M), via [the v1.0 ONNX conversion](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) on Hugging Face, model license Apache-2.0. Narration was rendered locally using kokoro-js 1.2.1. No speech model or external speech service is needed to play.

## Technology

[Three.js](https://threejs.org/) (MIT, see three-LICENSE.txt in the game build), esbuild (MIT), Playwright Core (Apache-2.0) for development checks. Film assembly uses FFmpeg. Individual asset and tool licenses apply to their respective components.
