# Third-party notices — Motion Notes 2.0.1

## MediaPipe Tasks Vision

This HTML embeds selected files from [`@mediapipe/tasks-vision@1.5.0`](https://registry.npmjs.org/@mediapipe/tasks-vision/-/tasks-vision-1.5.0.tgz) (Apache-2.0). The upstream [LICENSE](licenses/bundled/MediaPipe-LICENSE.txt) and [NOTICE](licenses/bundled/MediaPipe-NOTICE.txt) are included in Help → App information.

- npm archive SHA-256 `a7c5ae711487d0d68b30d8d725d8fd468f89b3573a80d37d22879cab57db1350`
- SIMD WASM SHA-256 `19a52123f13011bc106556d5c40f5deda922e01220ebb9acca9b2c7292bd0122`
- JavaScript loader SHA-256 `67b4ad679449712b3711f2979a580f893980e05e6ccec74c89149094387ed8b4`

Browser Kitty modified `vision_bundle.mjs` to remove the usage logger and the source map reference. A modification notice precedes the embedded module. The original notices describe the upstream SDK. The WASM, loader and model are unmodified. Both HTML variants read local Blob URLs and prohibit external network connections through CSP.

The package NOTICE lists Eigen and its [source repository](https://eigen.googlesource.com/mirror/). The [source referenced by the MediaPipe workspace](https://eigen.googlesource.com/mirror/+/ea13a98decd497a8c5588fb5de71b57bcf10d864) is available as a [download](https://gitlab.com/libeigen/eigen/-/archive/ea13a98decd497a8c5588fb5de71b57bcf10d864/eigen-ea13a98decd497a8c5588fb5de71b57bcf10d864.tar.gz). The precise source, patches and exhaustive transitive notice mapping for the compiled npm WASM remain **UNVERIFIED**. See [the comparison, hashes and limits](docs/MEDIAPIPE_1.5.0.md).

## MediaPipe Pose Landmarker Lite model

- Artifact: `pose_landmarker_lite.task`
- Variant: float16, version 1
- License: Apache License 2.0
- Project: https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker
- Build-time source: the pinned official `storage.googleapis.com/mediapipe-models/.../pose_landmarker_lite.task` URL declared in `dependencies.json`
- Expected SHA-256: `59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a`

The model is downloaded only during the build and is then embedded into the generated HTML. Runtime model download is not used.

See [the model license basis](https://github.com/google-ai-edge/mediapipe/issues/6355#issuecomment-5997480830) and the [bundled terms](licenses/bundled/Apache-2.0.txt).

## Application code

Motion Notes application code is distributed under the [MIT License](LICENSE). Third-party components retain their own licenses and notices.
