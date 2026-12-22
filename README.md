# 留灯 · Leave a Light On

为 Mili《world.execute(me);》而作的**非官方**影像：一盏灯爱上了一个影子。

全部画面由 TypeScript、Three.js 和 GLSL 在你的设备上实时绘制，没有预渲染视频、图片或外部动画素材。歌曲前有 16 秒片头，歌曲后有 22 秒片尾，全长 4 分 10 秒。

*An unofficial film for Mili's "world.execute(me);", drawn entirely by code in your browser. A lamp falls in love with a shadow. English interface included.*

> 片中有强烈的坠落和旋转。容易头晕的话，请打开“减弱动态”。

## 观看

1. 打开网页，选择你自己的歌曲文件（MP3、M4A、FLAC、WAV 等）。网页会自动找到歌曲的起点。
2. 需要的话再选歌词文件（LRC、SRT、VTT 或 JSON，可以是中英双语）。它会出现在字幕和画面左下角的小命令行里。
3. 按下墙上的开关。

文件只在你的浏览器里读取，不会上传。没有歌曲也能播放，只是没有声音。

| 按键 | 作用 |
|---|---|
| 空格 | 播放、暂停 |
| ← → | 后退、前进 5 秒 |
| F | 全屏 |
| C | 字幕开关 |
| M | 静音 |

设置里可以切换画质（自动、720P、1080P、2K、4K）、字幕语言、角落命令行、减弱动态、音画微调，也可以在自己的电脑上把整部影片导出成 MP4。

## 在本地运行

```bash
npm ci
npm run dev      # 开发
npm test         # 时间轴、对齐、歌词读取的测试
npm run build    # 生成 dist/，任何静态服务器都能放
```

需要支持 WebGL2 的浏览器。

## 放到 GitHub Pages

仓库设置里把 Pages 的来源选成 “GitHub Actions”。之后每次推送到默认分支，`.github/workflows/pages.yml` 会自动测试、构建并发布。不需要后端。

## 用命令行渲染成片

没有显卡也可以，只是慢。把自己的歌曲放在 `media/music.mp3`，歌词放在 `media/lyrics.json`（这个目录不会进入 git），然后：

```bash
npm run build:offline
npm run sound                                   # 片头和片尾的环境声，加上歌曲，得到 out/film.wav
node tools/render.mjs --from -16 --to 233.915 --w 1920 --h 1080 --fps 60 --audio out/film.wav --out out/film.mp4
```

渲染按 120 帧一段保存，中断后再运行同一条命令会接着做。

## 文档

- [分镜](docs/STORYBOARD.md)：每一句对应的地方和事件
- [技术架构](docs/ARCHITECTURE.md)
- [时间轴](docs/TIMING.md)：节拍和逐句时间怎么来的
- [参考项目研究](docs/REFERENCE.md)

## 权利说明

- 歌曲、歌词的权利属于 Mili 及其权利人。本仓库**不包含**歌曲音频和歌词文本，请使用你合法拥有的文件。
- 本作品与 Mili 没有关联，也没有得到其认可。公开发布含有歌曲的成片之前，请自行确认已获得许可。
- 代码以 [AGPL-3.0-or-later](LICENSE) 发布，第三方组件见 [NOTICE.md](NOTICE.md)。
