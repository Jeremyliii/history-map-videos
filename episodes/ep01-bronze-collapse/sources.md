# 第一集 青铜时代大崩溃 · 地图数据来源

每一层画面数据从哪里来、怎么做出来的。文字内容的出处见 `script.md`（每句后的〔〕）。

## 底图（地形）
| 层 | 范围 / 精度 | 来源 |
|---|---|---|
| world | 8–64°E, 20–48°N, z6 | AWS Terrain Tiles（Terrarium 格式；数据：SRTM、GMTED、ETOPO1 等，见 tilezen/joerd attribution）→ `tools/basemap.py` 晕渲 + 分层设色 + 海底深度 |
| eastmed | 18–50°E, 24–43°N, z8 | 同上 |
| aegean | 19–36°E, 34–42.6°N, z9 | 同上 |
| levant | 31.8–38.6°E, 30.8–37.6°N, z10 | 同上 |
| 河流、湖泊 | 全部 | Natural Earth 10m rivers / lakes（含 Europe 补充），公有领域 |

海岸线用的是现代海岸线（青铜时代的海岸与今天大体相同；尼罗河三角洲、波斯湾顶部、小亚细亚部分河口当时与今天有差别，这一集没有修正）。

## 疆域（polities.geojson，由 `build_geo.py` 生成）
配准方法：`tools/georef.py fit` —— 先用几个城市点粗配，再把源图自己的海岸线和真实海岸线（底图 DEM 的海陆分界）做 ICP 匹配，拟合二/三次多项式；残差写在 `sources/derived/*.georef.json`。

| 片中图层 | 来源图 | 许可 | 配准残差（海岸线中位数） | 做法 |
|---|---|---|---|---|
| 赫梯帝国 hatti（约前1300—前1200年最大范围） | Ikonact / Sémhur, *Map Hittite rule en.svg*（Wikimedia Commons） | CC BY-SA 3.0 | 3.2 km | 浅绿“最大统治范围”颜色分割 → 矢量化；扣掉塞浦路斯和乌加里特 |
| 埃及新王国 egypt | Enyavar, *Ancient Near East 1200BC.svg*（Wikimedia Commons） | CC BY-SA 4.0 | 2.7 km | 提取 SVG 中该色块的原始路径（去掉模糊滤镜）→ 矢量化 |
| 亚述 assyria | 同上 | CC BY-SA 4.0 | 2.7 km | 同上，只取外轮廓（标签字母留下的洞已填） |
| 加喜特巴比伦 kassite、埃兰 elam、迈锡尼诸王国 mycenaean、乌加里特 ugarit、阿拉西亚 alashiya | 按 Enyavar 1200BC 图手工放点（经纬度写在 build_geo.py） | — | — | 近似范围，角点圆滑处理 |
| 新赫梯诸国 neo_hittite（约前900年） | Enyavar, *Ancient Near East 0900BC.svg* | CC BY-SA 4.0 | 2.7 km（同一系列图共用配准） | 原图把各国画成以都城为中心的圆形“势力范围”，照搬 |
| 腓尼基 phoenicia、非利士 philistia、埃及（失去迦南后）egypt_after | 手工放点，参照 Enyavar 0900BC | — | — | 近似范围 |

**许可注意**：赫梯、埃及、亚述、新赫梯的轮廓派生自 CC BY-SA 的维基地图。视频简介里需要署名（例：“部分疆域据 Wikimedia Commons 地图 Enyavar、Ikonact/Sémhur 绘制，CC BY-SA”）。如果要完全避开 BY-SA，可以改用公有领域的 Shepherd 地图集重新描（工具已支持，需要多花时间）。

对照图：`out/check_sidebyside.jpg`（左：源图配准后 + 黄线=片中轮廓；右：同一时刻的成片画面）。

## 地点坐标
优先 Pleiades（CC BY 3.0，https://pleiades.stoa.org ，数据包 pleiades-places-latest.csv.gz）：哈图沙、埃马尔、卡尔凯美什、比布鲁斯、西顿、加沙、阿什杜德、以革伦、孟斐斯、阿舒尔、巴比伦、苏萨、恩科米、基提翁、戈尔迪翁、特尔·图埃尼、梅利德、底比斯（希腊）、梯林斯、卡特纳、阿勒颇、阿尔瓦德。
其余用英文维基百科坐标：乌加里特（Ras Shamra）、皮洛斯王宫（Ano Englianos）、迈锡尼、克诺索斯、卡迭石（Tell Nebi Mend）、泰尔、阿什凯隆、培尔-拉美西斯（Qantir）、梅迪内特哈布、特洛伊、米利都、乌鲁布伦沉船、阿拉拉赫、哈马、米吉多、塔尼斯、拉纳卡盐湖。
**位置不确定、片中已注明的**：乌拉港（推测在锡利夫凯一带）、扎希之战（只能定到地区）、麦伦普塔赫之战（三角洲西部）、塞浦路斯外海的海战（示意）。

## 箭头和路线
| 箭头 | 依据 |
|---|---|
| 铜、锡、贸易路线 | 示意；铜的产地（塞浦路斯）与锡的来源（托罗斯山 Kestel 约65%、中亚约30%）据 WP *Uluburun shipwreck* 引 2022 年研究 |
| 乌鲁布伦沉船航线 | Pulak 的推测（黎凡特 → 塞浦路斯 → 小亚细亚南岸 → 爱琴海），片中标“推测航线” |
| 卡迭石之战两军 | 示意（埃及军沿海岸北上，赫梯军自安纳托利亚南下） |
| 海上民族 | 示意。梅迪内特哈布铭文只列出被冲垮的地区（赫梯、科德、卡尔凯美什、阿尔扎瓦、阿拉西亚），没有记录航线 |
| 扎希陆战、尼罗河口海战 | 据 WP *Sea Peoples*：陆战在扎希（黎凡特南部），海战在尼罗河口 |
| 运粮（埃及→赫梯；穆基什→乌加里特→乌拉） | 麦伦普塔赫铭文；RS 20.212（据 Cline 2021；泥板编号未与原始版本核对） |
| 埃兰入侵巴比伦、温阿蒙 | WP |

## 毁灭点（只标证据较好的）
皮洛斯（约前1180年火灾）、迈锡尼（地震、火灾）、梯林斯（约前1200年地震）、底比斯（焚毁）、哈图沙（焚毁，此前可能已被放弃）、乌加里特（约前1185年前后）、埃马尔（约前1185年）。
“没有毁灭证据”的点（阿拉拉赫、卡特纳、卡迭石、哈马、阿勒颇）据 WP *Late Bronze Age collapse*（引 Millek 2023）。
