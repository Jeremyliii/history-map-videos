# history-map-videos · 地图推演历史视频工具链

Toolchain for Chinese/English "map + film" European-history explainer videos (Remotion renderer, traced historical maps, TTS, film-clip matching, audio mix and checks). Code only — no media.

这是一个“地图推演”历史科普视频系列（欧洲古代史，第一期讲青铜时代大崩溃）的全部代码。中文版发抖音 / 视频号，英文版发 YouTube / TikTok。一集大约 3 分钟：开头是影视片段，中间是带地形的历史地图动画（疆域、箭头、战役标记、地名），每句台词配一段对得上的画面，每节之间一张黑底章节卡。

姊妹项目（论文解读视频）：https://github.com/Jeremyliii/journal-video-maker

## 流水线

1. **稿子（LLM 写）**：`episodes/<id>/script.md`，每行 `- **Lxx** 台词〔出处〕`，`## 小节` 之间停顿更长；`【引】` 开头的是古人原话，换一个声线。稿子、每句画面描述和 timeline 由 LLM（Gemini）起草，再让第二个模型（GPT）查剧情连贯和画面。`names.txt` 放专有名词（字幕断行不切开），`pronounce.json` 放 `{"写法": "读法"}`（只改配音不改字幕）。
2. **配音**：`tools/tts.py episodes/<id>`，按 `voice.json` 选引擎：`edge`（edge-tts），或 `command` 接任意 TTS 命令（例子里是豆包语音“擎苍”，语速 1.20，句内停顿 0.22 s、句间 0.385 s、小节间 2.3 s）。逐句缓存，改哪句只重配哪句；输出 `audio/voice.wav` 和 `timings.json`（字幕分段和时间）。
3. **配音检查**（闸门，不过不渲染）：
   - `tools/check_breaks.py`：找词中间的停顿（比如“卡|死”），`tools/fix_breaks.py` / `fix_breaks_regen.sh` 自动重配。
   - `tools/asr_lines.py`、`tools/check_voice.py`：whisper 转写后按拼音对比，标出读错的句子。
   - `tools/gemini_listen.sh`：再让一个独立的模型听一遍整段配音。
4. **底图**：`tools/basemap.py --name X --bbox W S E N --zoom Z --out episodes/<id>/basemap`（AWS Terrain Tiles 晕渲 + Natural Earth 河湖），`tools/web_layers.py` 生成渲染用的分层图和陆地遮罩。
5. **描图（把历史地图数字化）**：
   - `tools/georef.py fit`：用几个城市点粗配，再用海岸线自动对齐（ICP），给出残差（km）。
   - `tools/svg_layer.py`（维基 SVG 取色块）、`tools/color_mask.py`（扫描图取色）→ `tools/georef.py vectorize` → 经纬度多边形 GeoJSON。
   - `tools/gridcrop.py`、`tools/preview_geo.py`、`tools/sidebyside.py`：放大读点、叠到底图上检查、源图和成片对照。
   - 每集的 `build_geo.py` 合成 `public/geo/polities.geojson`，出处写进 `sources.md`。配准参数在 `sources/gcps`、`sources/derived`。
6. **影视片段（每句一段）**：`clips/`
   - `fetch_film.py` / `fetch_lines.py`：按 LLM 给的每句“电影场景 + 搜索词”用 yt-dlp 下载候选。
   - `embed.py`：CLIP（ViT-B/16）每 2 秒取一帧算向量；`match.py`：按英文画面描述在全池里挑最匹配的窗口，同一段不用两次。
   - `cands_film.py` / `cands_lines.py`：每句出前三候选的对照图，`finalize_*.py` 定稿成 `picks.json`。
   - `cut_film.py`：去黑边、裁掉或模糊台标水印、24/25 fps 补帧到 30 fps、1080p 无声片段；`apply.py` 把片段写进 timeline。
7. **时间线**：`episodes/<id>/timeline.ts`。镜头、疆域显隐/揭开/变灰、地名、箭头、事件标记、文字卡、年份、章节卡、配乐分幕，全部用 `S('L12', 0.5)`（某句开始后 0.5 秒）这样的写法对齐配音。公共镜头库和画法在 `episodes/ep01-versions/common.ts`；在 `render/src/episodes.ts` 登记。
8. **渲染**：`tools/render_cinema.sh <id>`：重新配音 → 配音闸门 → 导出音频计划 → `tools/check_shots.js`（一张画面只出现一次、停留 3.5 秒以上）→ Remotion 渲染 720p → `tools/mix_cinema.py` 混音（音乐在人声下方，停顿处抬起，整体 -14 LUFS）→ 出成片和小文件。`tools/render_1080.sh <id>` 出 1080p。
9. **抽帧检查和封面**：`cd render && node stills.mjs <id> 输出目录 every:10 0.5`，`tools/sheet.py` 拼联系表；`tools/make_cover.py`（中文竖/横封面）、`tools/make_cover_en.py`（英文缩略图）。

渲染器（`render/`，Remotion）能做：多层地形底图按缩放无缝切换；疆域填色按陆地遮罩裁切；平移/缩放（van Wijk 平滑缩放）/倾斜镜头；疆域淡入、圆形揭开、“烧成灰”；沿曲线生长的箭头和流动的货物点；火焰、地震、战斗、沉船等事件标记；带纹章的地名；文字卡、年份滚动、比例尺、章节卡、大字幕；纪录片调色、暗角、胶片颗粒；`.mp4` 片段直接当一个镜头。

## 目录

```
render/            Remotion 渲染器（src/components 画面组件，src/lib 时间线/地理/类型）
tools/             配音、检查、底图、描图、混音、封面、渲染脚本
tools/voice/       各种 TTS 引擎的小脚本（edge-tts、CosyVoice、VoxCPM、豆包）
tools/sfx/         音效库整理脚本
tools/prodanalysis/ 参考频道的节奏/音效分析脚本
clips/             影视片段下载、CLIP 匹配、剪切
episodes/ep01-bronze-collapse/  第一期的底图、疆域 GeoJSON、出处、长稿
episodes/ep01-versions/         公共镜头库 common.ts、英文替换 en.ts
episodes/ep01-p1, p2, p3        中文三期：稿子、timeline、配音参数、字幕时间
episodes/ep01-p1-en, p2-en      英文版
sources/           源图配准的控制点和参数
research/          制作方法笔记（参考频道分析、流程）
assets/            音效/配乐的许可和署名清单（不含音频本身）
```

## 怎么跑

需要：Node 20+、ffmpeg、Python 3.11+（`pip install -r requirements.txt`，按需装）、可选 GPU（whisper / CLIP）。

```bash
cd render && npm install && cd ..
python3 tools/tts.py episodes/ep01-p1            # 配音 + timings.json
bash tools/render_cinema.sh ep01-p1              # 闸门 + 渲染 + 混音
```

要自己准备 / 改的地方：
- 路径：脚本默认工程放在 `~/apps/history-maps`（`clips/` 里可用环境变量 `HISTORY_MAPS` 改），工作目录 `~/gemini-work/history/...`。whisper.cpp、VoxCPM、yt-dlp 等的位置在各脚本开头，按自己的机器改。
- 配音：`episodes/<id>/voice.json`。用 `edge` 引擎不需要账号；`command` 引擎例子 `tools/voice/doubao_say.js` 需要自己的火山引擎账号和浏览器会话（环境变量 `PLAYWRIGHT_CORE` 指向 playwright-core）。
- `edge-tts` 路径：`EDGE_TTS` 环境变量（默认用 PATH 里的）。
- 渲染脚本用 `flock ~/tools/heavy-job.lock` 排队，防止几个大任务同时吃内存；没有这个目录就建一个，或者去掉 flock。
- 仓库里没有密钥，也不需要 API key（LLM 写稿那一步是在聊天页里做的，不在代码里）。

## 没放进来的

- **所有媒体**：影视片段（有版权）、配音、配乐、音效、生成的插画、渲染好的视频、封面、胶片颗粒贴图、字体。
- **下载的资料**：地形瓦片、Natural Earth 数据、源历史地图、参考视频和字幕、论文网页。
- 模型文件、node_modules、虚拟环境、缓存、日志、备份文件、早期试验版本（v1–v6、g1–g3 等）。

所以直接 clone 下来不能出片：需要自己下载底图数据、准备片段和配乐，`episodes/*/avail.json` 里列的插画文件也不在仓库里。

## 配乐和素材署名

配乐用的是 **Scott Buckley** 和 **Kevin MacLeod** 的曲子，都是 **CC BY 4.0**，发视频时简介里要署名，例如：
"Shadows and Dust" by Scott Buckley – released under CC-BY 4.0. www.scottbuckley.com.au
完整清单和现成署名文字见 `assets/music/CREDITS.md`；音效来自 Sonniss GDC 免费包，许可见 `assets/sfx/LICENSES.md`。地图源图（维基共享资源等）的许可写在各集 `sources.md`。

## 许可

代码：MIT（见 LICENSE）。片段、配乐、地图源图等第三方素材各按原许可，不在本仓库内。
