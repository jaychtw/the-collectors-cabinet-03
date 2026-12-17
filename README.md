# the-collectors-cabinet-03
You shoot with films too?

## The Collector’s Cabinet · Vol. III — Film Cameras

![Nikon FM2 rendered in Blender](studio/FM2-front.jpg)

Download [index.html](index.html) and open the saved file in a current WebGL browser with DecompressionStream support. All five models, the Dadaocheng scene and the renderer are embedded. No installation or network connection is required.

下載 [index.html](index.html) 後，以新版瀏覽器開啟，即可離線操作五台底片相機。點右上角的「繁」切換繁體中文。

### First exposure

1. Choose the Nikon FM2. Select Top and drag the advance lever. Drag the aperture and focusing rings on the lens. Click a ring or one of the four readings for precise values.
2. Select Finder or tap the eyepiece. Drag the scene to compose. Try the clock at 0.8 m, poppies at 1.5 m and the street at 12 m.
3. Choose Optical for a camera-specific focusing aid or Live preview to see the effect of aperture, ISO and shutter speed. Press Space to take the frame.
4. Advance the film before the next shot or switch Manual to Auto wind. Use Review to compare and download JPEGs. **Save your pictures before closing or reloading the tab.**
5. Choose Film to open the back. Tap the film inside to exchange it. The Leica drops its baseplate first. The Hasselblad inserts the dark slide, detaches the magazine and withdraws the slide after reassembly.

選擇頂部視角，直接拖曳過片桿、光圈環和對焦環，或點下方讀數精確設定。點觀景窗後拖曳構圖，試著對焦時鐘（0.8 公尺）、花（1.5 公尺）和街道（12 公尺）。「光學觀景」模擬各機種的對焦方式，「即時預覽」顯示景深與曝光變化。按空白鍵拍攝，每張照片都需先過片，也可改用自動過片。點「底片」開啟背蓋，再點底片換片。請在關閉或重新整理分頁前，從相簿下載要保留的照片。

### Collection

| Camera | Prime lens choices | Finder |
| --- | --- | --- |
| Nikon FM2 | 50 / 35 / 105 mm | Split image and stop-down preview |
| Canon Pellix | 50 / 35 / 100 mm | Split image and uninterrupted exposure view |
| Leica M3 | 50 / 90 / 135 mm | Coincidence patch and frame lines |
| Rolleiflex 2.8F | Fixed 80 mm | Reversed waist-level view |
| Hasselblad 500C/M | 80 / 50 / 150 mm | Reversed waist-level view with removable magazine |

Use the sliders icon for the controls list and the diamond to locate parts. Drag an empty area to orbit, pinch or scroll to zoom, or use Pan. Keyboard shortcuts include W for advance, Space for shutter, V for the finder, F for film, R to reset the view, M for sound and the arrow keys to change cameras.

These Blender studies simplify dimensions, controls and loading routines. The alternate lenses use a common barrel design with adjusted proportions and framing. Synthesized sounds, approximate exposure and manually drawn depth layers over a single generated still life recreate the experience. The results are illustrative. The optical finder and the exported photograph can differ, especially in waist-level and rangefinder modes.

### Front elevation review

![Canon Pellix QL rendered in Blender](studio/Pellix-front.jpg)

The FM2 has a hand-drawn outlined model badge on the viewer’s left, an upright Nikon prism mark and an offset lens. The Pellix QL carries the model name on the prism and the Canon mark on the shoulder. Both use continuous top covers. The M3 has a plain front with stepped windows. The two waist-level cameras have revised nameplates. Letterforms, control layouts, barrel markings and dimensions remain approximations.

[The supplied scene](studio/Cameras_fixed.blend) is preserved. To repeat the corrections from that source, run `blender -b studio/Cameras_fixed.blend --python-exit-code 1 -P studio/authenticity.py` followed by `sh rebuild.sh`. This overwrites Cameras.blend. On macOS the script uses Times New Roman Bold for the Canon inscription and converts it to mesh. Other systems fall back to Blender's built-in typeface. The saved mesh needs no external font.

### Blender and development

- [Cameras.blend](studio/Cameras.blend) contains five named collections, control parents and example animation on frames 1–50. Blender 5.3.1 was used for this build. The browser drives its own control animations.
- Run `sh rebuild.sh` to export the current Blender scene and repack index.html. Preserve the named collections, control empties and material names. Set BLENDER to the executable path if needed.
- Run `sh rebuild.sh --regenerate` only to rebuild the original scene from build.py and medium.py. **This replaces the editable scene and render.**
- The generated studio/meshes.js is embedded in index.html. After export, run `python3 studio/pack.py` to repack browser changes alone. Three.js r128 is bundled under its [MIT license](studio/LICENSE).
- Serve the repository on localhost with `python3 -m http.server 8727 --bind 127.0.0.1`. Open /studio/check.html in an English-language browser to run the interactive smoke test. The test advances and reloads each camera, verifies JPEG dimensions and checks the Traditional Chinese mobile layout.
- The approved [finder study](finder.html) is preserved as an independent entry point. See [FINDER.md](FINDER.md).

### Nikon FM2 film advance

![Installed advance lever](studio/FM2-stand-off.jpg)

Select Top and drag the curved black grip, click it, or press W. A short pull sets the lever at 30° without advancing film. A full stroke winds through another 135°. The lever springs back to the stand-off after winding. Opening the back parks it. Drag distance drives the stroke, with assisted completion after a quarter pull.

In Blender, inspect the Nikon FM2 collection under wind. Frames 1, 7, 24 and 34 show the parked, stand-off, extended and returned positions. Isolate the forged shoulder, swept thumb rest and moulded inset to inspect the recessed mounting face. The lever profile is estimated from photographs.
