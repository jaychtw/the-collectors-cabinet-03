# The Collector’s Cabinet III · Finder study

Download [finder.html](finder.html), then open the saved file in a recent desktop browser. The study runs offline. It covers the viewfinder and photographs only. The physical camera models remain in the separate Blender project.

下載 finder.html，儲存後以新版瀏覽器開啟即可離線操作。此版本專供測試觀景窗與拍攝效果，機身及底片艙另由 Blender 專案製作。

## Try two photographs

1. Select the FM2. Leave the 50 mm lens at ƒ/4 and set the focus to 0.8 m. Drag to compose. Press W to advance the film, then Space to release the shutter.
2. Focus at 1.5 m and take a second frame. In Review, switch between the clock and poppies. Save any JPEGs you want to keep before closing the tab.

試著以 0.8 公尺對焦時鐘，再改用 1.5 公尺拍花。每張都要先過片（W），再按快門（空白鍵）。在相簿中比較兩張照片，關閉分頁前記得下載。

## Interpretation

- Optical mode uses a split image for the two SLRs, a double-image patch for the Leica and a horizontally reversed waist-level view for the two square formats. Frame lines are approximate. The saved image is upright and excludes the finder overlays.
- Live preview models focus, relative brightness and aperture with a single generated Dadaocheng still life and manually drawn depth layers. Shutter speed and ISO adjust exposure. There is no moving subject, physical ray tracing or calibrated light meter.
- Lens choices change framing. They are illustrative and do not model individual lens aberrations or exact maximum apertures. Sound is synthesized.

## Build and check

Run `python3 studio/pack-study.py` from the repository root to regenerate finder.html. With Playwright and Chromium installed, run `node studio/check-study.cjs`. For a packaged Chromium executable, install @sparticuz/chromium and set USE_SPARTICUZ=1.

The integration point is `createOptics(source)` in studio/optics.js. The returned function draws the optical view by default and returns a JPEG data URL when called with true. Keep the study and the full viewer as separate entry points.
