// Everything the page says, in two languages.
export type Lang = 'zh' | 'en';
const T = {
  title: ['留灯', 'LEAVE A LIGHT ON'],
  what: ['为 Mili《world.execute(me);》而作的非官方影像。一盏灯爱上了一个影子。全部画面由代码在你的设备上实时绘制。', 'An unofficial film for “world.execute(me);” by Mili. A lamp falls in love with a shadow. Every picture is drawn live by code, on your device.'],
  song: ['选择歌曲文件', 'Choose the song'], words: ['选择歌词文件（可选）', 'Choose lyrics (optional)'],
  songHint: ['MP3、M4A、FLAC、WAV 都可以，起点会自动对齐', 'MP3, M4A, FLAC or WAV; its start is found by itself'], wordsHint: ['LRC、SRT、VTT 或 JSON，可以是中英双语', 'LRC, SRT, VTT or JSON, in one or two languages'],
  local: ['文件只在这台设备上读取，不会上传。也可以把文件一起拖进来。', 'Your files are read on this device and never uploaded. You can also drop them here.'],
  dizzy: ['片中有强烈的坠落和旋转。容易头晕的话，请打开“减弱动态”。', 'There is a lot of falling and turning. If that makes you dizzy, switch on “Calmer motion”.'],
  getting: ['正在准备画面', 'Preparing the pictures'], play: ['开灯', 'Switch on'], silent: ['先看无声版', 'Watch without the song'],
  reading: ['正在读取', 'Reading'], aligned: ['已对齐', 'aligned'], other: ['和影片计时所用的录音不太一样，可能对不上。可以在设置里手动微调。', 'This does not sound like the recording the film was timed on. You can shift it by hand in the settings.'],
  badSong: ['这个文件无法解码，请换一种格式。', 'This file cannot be decoded. Please try another format.'], badWords: ['这个文件里没有带时间的歌词。', 'There are no timed lines in this file.'], lines: ['行', 'lines'],
  pause: ['暂停', 'Pause'], resume: ['播放', 'Play'], full: ['全屏', 'Full screen'], settings: ['设置', 'Settings'], close: ['关闭', 'Close'], volume: ['音量', 'Volume'], seek: ['进度', 'Position'], again: ['再看一遍', 'Watch again'],
  subs: ['字幕', 'Subtitles'], off: ['关', 'Off'], zh: ['中文', 'Chinese'], en: ['英文', 'English'], both: ['双语', 'Both'], corner: ['角落命令行', 'Corner terminal'],
  quality: ['画质', 'Quality'], auto: ['自动', 'Auto'], drawn: ['实际绘制', 'drawn at'], calm: ['减弱动态', 'Calmer motion'], shift: ['歌曲偏移', 'Song offset'], shiftHint: ['画面比声音早就加，晚就减', 'Add if the picture is early, subtract if it is late'],
  onlyEnglish: ['你的歌词文件里只有英文。想看中文字幕，请换一份中英双语的 LRC 或 SRT。', 'Your lyric file has English only. For Chinese subtitles, choose a bilingual LRC or SRT.'],
  keep: ['保存 MP4', 'Save the MP4'], kept: ['已交给浏览器保存', 'Handed to the browser to save'], doneKeep: ['导出完成，点“保存 MP4”存到设备。', 'Export finished. Choose “Save the MP4” to keep it.'], declined: ['没有保存。文件还在，可以再点一次。', 'Not saved. The file is still here, so you can try again.'], tooLarge: ['这个应用一次最多保存 200 MB。请改选 720P、30 fps，或在电脑浏览器里打开本页再导出。', 'This app saves up to 200 MB at a time. Choose 720P at 30 fps, or open this page in a browser on a computer.'], wait: ['请等几秒再点。', 'Please wait a few seconds and try again.'], noSave: ['这里不能保存文件，请在电脑浏览器里打开本页再导出。', 'Files cannot be saved here. Please open this page in a browser on a computer.'],
  framed: ['这个页面嵌在别的网页里，浏览器不允许从这里保存文件。要导出 MP4，请在单独打开的网页里操作。', 'This page sits inside another one, where the browser does not allow saving files. To export an MP4, open the film on a page of its own.'],
  export: ['导出 MP4', 'Export MP4'], exportHint: ['逐帧完整渲染，画质不打折。显卡越好越快，中途请不要关闭页面。', 'Every frame is drawn in full. The better the graphics card, the faster it goes. Keep this page open.'], start: ['开始导出', 'Start'], stop: ['取消', 'Cancel'], left: ['剩余约', 'about'], minutes: ['分钟', 'min left'], done: ['导出完成', 'Export finished'], failed: ['导出失败', 'Export failed'], noEncoder: ['这个浏览器不能编码视频，请换新版 Chrome 或 Edge。', 'This browser cannot encode video. Please use a recent Chrome or Edge.'], noSong: ['还没有选择歌曲，导出的视频将没有音乐。', 'No song chosen yet: the video will have no music.'],
  forget: ['清除已保存的文件', 'Forget my files'], forgotten: ['已清除', 'Forgotten'], source: ['源代码与许可', 'Source and licences'], keys: ['空格 播放/暂停　← → 5 秒　F 全屏　C 字幕', 'Space play/pause   ← → 5 s   F full screen   C subtitles'],
  noGl: ['这台设备的浏览器不支持 WebGL2，无法播放。请换新版 Chrome、Edge、Firefox 或 Safari。', 'This browser has no WebGL2, so the film cannot be shown. Please use a recent Chrome, Edge, Firefox or Safari.'], lost: ['显卡中断了绘制，请刷新页面。', 'The graphics card stopped. Please reload the page.'],
} as const;
export type Key = keyof typeof T;
export const say = (l: Lang, k: Key): string => T[k][l === 'zh' ? 0 : 1];

/** The film in chapters: second, Chinese, English. */
export const CHAPTERS: readonly (readonly [number, string, string])[] = [
  [-16, '片头 · 门外', 'Opening: outside the door'], [0, '开灯', 'Switched on'], [14.95, '有一个影子没有主人', 'One shadow has no owner'], [29.71, '一张纸，一条走廊', 'A sheet, a corridor'], [44.47, '回到第一堆火', 'Back to the first fire'], [59.27, '两把椅子的世界', 'Worlds for two chairs'], [74.04, '水果、猫、一天', 'Fruit, a cat, a day'], [103.58, '日全食', 'Totality'], [118.38, '往下找', 'Looking further down'], [147.34, '一次一盏', 'One lamp at a time'], [162.66, '地球上最后一盏', 'The last light on Earth'], [177.56, '灯罩', 'A shade'], [193.31, '一年', 'A year'], [206.09, '片尾 · 天亮', 'Ending: morning'],
];
