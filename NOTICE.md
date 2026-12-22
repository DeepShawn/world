# 第三方声明

《留灯》的代码以 AGPL-3.0-or-later 发布，全文见 `LICENSE`。以下部分有各自的许可。

## 随网页一起发布

| 组件 | 用途 | 许可 |
|---|---|---|
| [three.js](https://threejs.org) 0.188 | 三维数学、网格、WebGL 状态 | MIT，Copyright © 2010–2026 three.js authors |
| [Mediabunny](https://mediabunny.dev) 1.66 | 在浏览器里写出 MP4 | MPL-2.0，未修改，源码见其官网 |
| [Geist](https://github.com/vercel/geist-font) | 界面和片名的拉丁字体 | SIL OFL 1.1，见 `third_party/Geist-OFL.txt` |
| [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono) | 角落命令行的字体 | SIL OFL 1.1，见 `third_party/JetBrainsMono-OFL.txt` |
| [Noto Serif SC](https://github.com/notofonts/noto-cjk) | 片名等 26 个汉字的轮廓 | SIL OFL 1.1，见 `third_party/NotoSerifSC-OFL.txt` |

`src/type/*.json` 是从这些字体里取出的字形轮廓，仍受 SIL OFL 1.1 约束。

## 数据

- `src/core/cues.ts` 里的逐词起点来自 [FrostNovaOrg/world-execute-web](https://github.com/FrostNovaOrg/world-execute-web) 的 `data/timing.json`（AGPL-3.0-or-later），经过平移、重新配对和校正，见 `docs/TIMING.md`。只有数字，没有歌词文本。本项目没有使用它的代码、画面或文案。
- `src/player/reference.json` 是录音响度起伏的测量值，每秒 100 个数，只用来对齐观众自己的文件，不能还原出声音。

## 不包含的内容

Mili《world.execute(me);》的录音、曲谱和歌词不属于本项目，也不在上述任何许可之内。

## 开发工具

TypeScript（Apache-2.0）、Vite（MIT）、Vitest（MIT）只在构建和测试时使用。
