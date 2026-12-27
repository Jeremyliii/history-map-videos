# 历史地图系列：音频素材库（2026-12-12）

## 总结
- **音效**：`sfx/` 里有 110 个，分 16 类，每类 5–8 个。基本都来自 Sonniss GDC 免费包，可商用、不用署名；只有 3 个心跳是自己合成的（CC0）。
- **配乐**：`music/` 里 12 首主力曲加 14 首备选，全部 CC BY 4.0，**视频简介里必须写署名**（现成文字在 `music/CREDITS.md`）。
- **配音**：`voice_compare/compare.mp3` 有 11 段编号对比，说明见 `key.txt`。都是低沉的纪录片男声候选，每个候选有原声和“纪录片后期”两个版本。
- **待定**：选哪个声音编号；要不要开通火山引擎（付费，约 0.45 元/期）。
- 以上全部**没人试听过**。选曲、选音效都是看描述加响度分析，用之前要听一遍。

## 1. 音效 `sfx/`
| 文件夹 | 内容 | 数量 |
|---|---|---|
| whoosh | 预告片式呼啸/转场 | 8 |
| impact | 重击、轰隆、braam | 8 |
| riser | 渐强、紧张铺垫 | 7 |
| paper_quill | 翻纸、卷轴、羽毛笔书写、古书 | 8 |
| fire | 燃烧、城市大火 | 6 |
| sword_battle | 刀剑交击、中世纪战斗 | 8 |
| crowd_army | 军队、战场人群 | 7 |
| horses_chariot | 马、木车 | 6 |
| sea_ships | 海浪、风暴、舰炮齐射 | 7 |
| wind_desert | 风、沙漠风 | 6 |
| earthquake | 地震隆隆声 | 6 |
| map_ui | 地图弹出、叮、UI 嘀嗒 | 8 |
| clock_tick | 古董钟嘀嗒 | 6 |
| stamp_thud | 闷响/重落地（**没有真的盖章声**，用闷击代替） | 7 |
| heartbeat | 心跳（3 个自制：慢速、加速、单下重击） | 5 |
| drone | 低沉持续音（含中东风格） | 7 |

- 格式：48 kHz / 24-bit WAV，去掉了首尾静音，峰值统一到 -1 dBTP。长的环境声截成不超过 30 秒、带淡入淡出。
- `index.json` 记了每个文件的类别、时长、描述、来源链接和许可证；`LICENSES.md` 是逐个文件的许可说明，`SONNISS_LICENSE.txt` 是许可证原文。
- **Sonniss 许可**：可以商用、可以改，放进视频不用署名。禁止三件事：把音效原样打包转发或转卖（这个文件夹本身别公开）；说自己是原始录音作者；拿去训练 AI。
- 有几个长文件是多段录音连在一起，用的时候只截需要的部分：`stamp_thud/04_PineBlock…`（56 秒）、`heartbeat/01_…`（57 秒）、`whoosh/04_WHSH_Whoosh_Low_07…`（24 秒）。
- 加新音效：在 `tools/sfx/picks.txt` 里加一行，再跑 `fetch.sh` 和 `finish.py`。`tools/sfx/sonniss_archive_index.tsv` 是 archive.org 上 Sonniss 各年份包的完整文件清单，可以从里面挑。
- 没用上的来源：Kenney（脚本下载被拒，403）；Freesound（下载要 API Key）；BBC RemArc（只许非商用，主动避开）；Pixabay（没试）。

## 2. 配乐 `music/`
| # | 情绪 | 曲名 | 作者 |
|---|---|---|---|
| 01 | 神秘开场 | Passage of Time | Scott Buckley |
| 02 | 神秘开场 | Chronicle（杜杜克笛、近东味道；前约 60 秒很轻） | Scott Buckley |
| 03 | 神秘开场 | Echoes of Time v2 | Kevin MacLeod |
| 04 | 紧张铺垫 | Juggernaut | Scott Buckley |
| 05 | 紧张铺垫 | Monomyth – The Encounter | Scott Buckley |
| 06 | 紧张铺垫 | Interloper | Kevin MacLeod |
| 07 | 史诗/崩塌 | Uprising（2:07 起进高潮） | Scott Buckley |
| 08 | 史诗/崩塌 | Five Armies（母带很响，人声下要压低） | Kevin MacLeod |
| 09 | 史诗/崩塌 | Legionnaire 2022 | Scott Buckley |
| 10 | 余韵/悲伤 | Memories Of Stone | Scott Buckley |
| 11 | 余韵/悲伤 | Monomyth – The Fall | Scott Buckley |
| 12 | 希望收尾 | Age of Wonder | Scott Buckley |

- 备选 14 首在 `extras/`，包括 Shadows and Dust、Katabasis、Ossuary、Long Note Four（10 分钟铺底长音）、Ancient Rite、Unseen Horrors 等。
- 许可证都是 **CC BY 4.0**：可以商用，但每期**简介里**要贴对应曲目的署名，只放片尾字幕不够。Scott Buckley 说过，YouTube 版权声明几乎都是因为漏了署名。不能把单曲原样上传到流媒体或 Content ID。不想署名的话，他的曲子单买授权是 40 澳元/首。
- `index.json` 记了每首的情绪、时长、整体响度、每 15 秒的响度曲线和来源。
- 之前 journal 用的 12 首 Kevin MacLeod 偏轻快诙谐，不适合这个系列，没有复用。

### 本机 AI 作曲测试
- **ACE-Step 1.5**（MIT 许可，可商用）：用的是 C++ 版 acestep.cpp，加 Q4 量化的 turbo 模型，只用 CPU，跑 8 步，没开 LM。
  - 30 秒的曲子 27 秒算完，相当于每分钟出约 66 秒音频；峰值内存 2.8 GB。
  - 试听：`music/generated_test/acestep15_test.mp3`。提示词是“古代历史纪录片、低音弦乐、太鼓、铜管、神秘紧张”，D 小调，80 BPM。
  - 质量**还没人听**。频谱上是正常的乐音，不是噪声。量化 turbo 版通常比完整版粗糙，适合当铺底，替代不了 Scott Buckley 这类成品曲。
  - 重跑：`~/tools/ace-step/gen_test.sh`，改提示词在 `~/tools/ace-step/req/cinematic.json`。
- **Stable Audio Open Small**：Hugging Face 要登录才能下载，卡住了。
- **MusicGen**：权重是 CC-BY-NC（非商用），变现视频有风险，跳过。

## 3. 配音 `voice_compare/`
`compare.mp3`（约 5 分 40 秒）每段开头一声“滴”，再念编号，然后读同一段苏伊士运河开场白。编号对照见 `key.txt`：

1. 【对照】现在用的 edge 云扬 +17%
2. edge 云健 Yunjian，原声 · 3. 云健 + 后期
4. edge Andrew 多语种男声读中文，原声 · 5. Andrew + 后期
6. 本机 CosyVoice3 指令模式（“低沉、沉稳、富有磁性的纪录片旁白语气”），原声 · 7. 同上 + 后期
8. 本机 VoxCPM2 声音设计 A（“中年男性，低沉浑厚，纪录片旁白”），原声 · 9. 同上 + 后期
10. 本机 VoxCPM2 声音设计 B（“电影预告片解说男声，深沉有力”），原声 · 11. 同上 + 后期

- 2–11 号统一到约 4.2 字/秒，句末停 0.55 秒，音量统一到 -16 LUFS。
- 后期处理链：降 1.5 半音（保共振峰）+ 120Hz 加 4dB + 去齿音 + 压缩 + 轻房间混响，脚本在 `tools/voice/pace_post.py`。
- 全部用 whisper 回听转写过，没有漏字或读错。
- **不克隆真人**：CosyVoice 用模型内置的“中文男”，VoxCPM2 是用文字描述设计的纯合成音色。
- 本机引擎速度（每分钟算出多少秒音频，CPU，同时有渲染在跑）：
  - CosyVoice3：约 14 秒，峰值内存 8.4 GB
  - VoxCPM2：约 14–18 秒，峰值内存 11.3 GB
  - 旧的 CosyVoice-300M-SFT：约 8 秒，读错多，已淘汰
  - edge-tts：云端，几乎即时
- 发现的问题：
  - CosyVoice3 整段一次读时，偶尔会丢一句或多出杂音，**要逐句生成**（脚本已经这么做）。
  - VoxCPM2 天生语速偏快，“语速缓慢”的提示不太管用，8 号是拉慢了 20%。
- 许可：VoxCPM2 是 Apache-2.0，CosyVoice 也是 Apache-2.0，都可以商用。edge-tts 是微软的非官方免费接口，一直这么在用，但没有正式商用授权。
- **IndexTTS2 没装**：B 站许可证规定商用要书面授权。
- **付费选项（没注册）**：火山引擎豆包语音合成 2.0，“悬疑解说 2.0”和“磁性解说男声 2.0”就是剪映/抖音同款声音。
  - 后付费 3 元/万字符，送 2 万字符（半年有效）；资源包 10 万字 28 元。
  - 一期约 1500 字，约 0.45 元。
  - 要自己开通，拿到 App ID 和 Access Token。
- 生成脚本在 `~/apps/history-maps/tools/voice/`：`edge_gen.py`、`cosy_gen.py`、`voxcpm_gen.py`（声音设计）、`voxcpm_sent.py`（复用设计好的音色逐句读）、`pace_post.py`、`assemble.sh`、`asr_check.sh`。
  - VoxCPM2 环境在 `~/tools/voxcpm-venv`，模型在 `~/tools/voxcpm-models/VoxCPM2`（4.9 GB）。
  - 选定声音后，要把那个声音的参考音存好，以后每期都用它，音色才能保持一致。
- `old_v1_samples/` 是第一轮的样本，还没按纪录片要求重做，留着备查。

## 接进流水线还差的
- 选定的本机声音没有逐字时间戳，字幕要用 whisper 对齐（`~/tools/whisper.cpp`，large-v3-turbo 模型）。
- 混音建议：人声 -16 LUFS；配乐压在 -28 到 -32 LUFS，人声出来时自动压低（sidechain）；音效 -20 到 -24 LUFS。
