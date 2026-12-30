# The Last Ferry · 归灯

**[Play in English](https://f16599969-coder.github.io/Guideng/en.html)**　·　[中文版](https://f16599969-coder.github.io/Guideng/)　·　[中文说明](README.md)　·　[Downloads](https://github.com/f16599969-coder/Guideng/releases/latest)　·　[Commercial licensing](https://github.com/f16599969-coder/Guideng/issues/new?template=commercial.md)

![Egret sailing past the lighthouse under the northern lights, captured in game](docs/egret.jpg)

**Mistcape Harbor, 18 November 1936.** The lighthouse has gone dark. The last ferry is still out at sea. Someone has slipped a note inside the Logbook.

> Xiaoman’s aboard with a letter for you. Keep the light on, even if she’s late.

Wind the brass key, read the star dial and mend the copper tracks. When the tide starts to rise inside the little box, take the searchlight and guide *Egret* home to Pier 17.

<p align="center">
  <img src="docs/dial-en.jpg" width="32%" alt="The star dial and Logbook">
  <img src="docs/storm-en.jpg" width="32%" alt="Tracking the ferry through the storm">
  <img src="docs/dawn.jpg" width="32%" alt="A whale lifting its flukes at sunrise">
</p>

## Your first watch

- **At the desk** choose *Take the watch*. Tap the key repeatedly or wind it clockwise. The Logbook holds clues. Drag the background to look around, pinch or scroll to zoom, and use *Center* to face the mechanism again.
- **At sea** count the flashes on each buoy. Move the beam between the ferry cabin and the channel markers. Ease off the windlass when the lines pull too tight.
- **After landfall** try a different channel, sail the Northern Watch or catch a whale surfacing for the Tidal Album. The seven-chapter story and daily crossing have separate saves.

## Play online or offline

Use a modern browser with WebGL 2. Landscape works best on phones. The online title screen has a language switch in the upper right.

| Language | Browser | Standalone download |
| --- | --- | --- |
| English | [The Last Ferry](https://f16599969-coder.github.io/Guideng/en.html) | [Guideng-en.html](https://github.com/f16599969-coder/Guideng/releases/download/v1.0.0/Guideng-en.html) |
| 简体中文 | [归灯](https://f16599969-coder.github.io/Guideng/) | [Guideng-zh-CN.html](https://github.com/f16599969-coder/Guideng/releases/download/v1.0.0/Guideng-zh-CN.html) |

Open the downloaded HTML in a desktop browser. It includes the fonts, graphics, audio and licenses. Saves stay in your browser. Clearing site data can erase progress, and offline files do not sync with the website. Settings include graphics quality, reduced camera motion and assisted winching.

## Run from source

With Node.js 22 or newer, run these commands from the project root.

```sh
npm ci
npm test
npm start
```

Open the local [English](http://127.0.0.1:8173/Guideng/en.html) or [Chinese](http://127.0.0.1:8173/Guideng/) page. Run `npm run build` to create the static site in `site/` and both self-contained HTML files in `dist/`.

`src/` contains the simulation, 3D scenes, sound and Chinese UI. The build applies English strings and layout adjustments from `i18n/`. Both languages share `assets/`. Tests in `qa/` cover puzzles, navigation, whale framing, winter voyages and language parity.

## License

**Source available for free noncommercial use. [Contact the author](https://github.com/f16599969-coder/Guideng/issues/new?template=commercial.md) and obtain express written permission before commercial use.** This includes paid distribution, ads, in-app purchases, commercial ports and use in commercial products. Inquiries are public. Keep private and confidential details out of the issue.

For noncommercial redistribution, retain the author credit, project link, license and third-party notices. Identify your changes. See the [bilingual license](LICENSE) and [asset and software credits](licenses/NOTICE.en.txt). Third-party works retain their own licenses.
