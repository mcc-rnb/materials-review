# 工程材料基础 · 期末复习站

西安交通大学机械类课程《工程材料基础》2026 秋期末复习用的静态站点，纯前端、无后端、进度只存本机浏览器。

## 本次修复（v3）

- 修掉两张 SVG 里的文字压字与压线：
  - `assets/img/fe-c.svg`：左侧 6 个温度标注（1538 / 1495 / 1394 / 1148 / 912 / 727 ℃）与坐标轴刻度彻底分开；补上 **1495 ℃ 包晶线温度标注**（原来图注写了三条水平线但图上没标）；E、B、Q、L+γ、α+γ、Acm（ES）各标注移出线条与相邻文字；0.0218 加引线指向坐标轴。
  - `assets/img/ttt.svg`：A₁ 727 ℃、Ms ≈230 ℃、Mf < 室温 三个标注移出坐标轴刻度区；「马氏体 M + 残余奥氏体 A残」居中，不再压住刻度。
- `tools/` 补齐：第 2、3 章的图片现在写在 `content_chapters.py` 里、由 `build_guide.py` 输出（此前 `data/guide.js` 里的 `figures` 是手工加的，重跑脚本会把两张图弄丢）。
- Service Worker 缓存升到 `materials-review-v3`，安装时用 `cache: 'reload'` 绕过浏览器 HTTP 缓存，三个页面的资源版本号同步到 `?v=3`。

## 本次升级（v2）

- 讲义第 2 章补入 **Fe–Fe₃C 相图**，第 3 章补入 **共析钢 TTT 图**；两张图都可点击放大。
- 首页和讲义页加入完整 **PDF 下载**入口。
- Service Worker 缓存升级到 `materials-review-v2`，避免旧缓存继续生效。

## 三个页面

| 页面 | 用途 |
| --- | --- |
| `index.html` | 首页：快捷入口（随机 20 题 / 主观专项 / 闭卷模拟卷 / 章节讲义）、总进度、11 章 + 模拟卷 + 附录入口、错题本入口 |
| `quiz.html` | 刷题：客观题自动判分、主观题对照参考答案自评、章节剔除与恢复、错题重做、结果页 |
| `guide.html` | 讲义：考试地图、复习计划、全书主线、11 章表格、必背清单、高频陷阱、易混对照、公式与数据速查、B站补课清单，支持关键词搜索；含 Fe–Fe₃C 相图、TTT 图和 CCT 图，可点击放大 |

## 题库构成

222 题，按章分布：

| 章节 | 题数 | 章节 | 题数 |
| --- | --- | --- | --- |
| 第 1 章 机械零件的失效分析 | 15 | 第 7 章 高分子材料 | 8 |
| 第 2 章 碳钢 | 22 | 第 8 章 陶瓷材料 | 13 |
| 第 3 章 钢的热处理 | 26 | 第 9 章 复合材料 | 12 |
| 第 4 章 合金钢 | 15 | 第 10 章 功能材料 | 13 |
| 第 5 章 铸铁 | 16 | 第 11 章 选材方法及工程应用 | 14 |
| 第 6 章 有色金属及其合金 | 17 | 闭卷模拟卷（100 分） | 21 |
|  |  | 附录 A 考前 30 问 | 30 |

题型：单项选择 98、多项选择 26、简答 84、计算 10、画图/默写 4。

## 内容来源与边界

题目与讲义全部取自《工程材料基础 期末复习手册》（西安交通大学机械类课程，2026 秋）。该手册以 2026 秋 10 份课程 PPT 为主干整理，**不是学校官方考纲**；最终考试范围、题型和分值以任课老师最后一次通知为准。客观题答案按手册核对，主观题参考答案仅用于自评。

站内图片：

- `assets/img/fe-c.svg`：Fe–Fe₃C 相图（讲义第 2 章）。
- `assets/img/ttt.svg`：共析钢 TTT 图（讲义第 3 章）。
- `assets/img/cct.png`：手册第 17 页的课件原图（共析钢 CCT 实线与 TTT 虚线对比），挂在讲义第 3 章。

`assets/materials-review.pdf` 是完整 PDF 版，首页和讲义页均提供下载入口。

## 本地运行

直接双击 `app/index.html` 即可；或起一个静态服务（离线缓存需要 http/https）：

```bash
python3 -m http.server 8099
# 浏览器打开 http://127.0.0.1:8099/
```

## 更新线上站

把本目录内容（包括 `.nojekyll`、`assets/`、`data/` 和三个 HTML）覆盖上传到 `mcc-rnb/materials-review` 仓库根目录，等待 GitHub Pages 构建即可。若浏览器仍显示旧版本，强制刷新一次；新的 Service Worker 会自动清理 v1 缓存。

## 目录结构

本仓库（= 线上站点根目录）：

```
index.html  quiz.html  guide.html  sw.js  .nojekyll
assets/  styles.css  common.js  home.js  quiz.js  guide.js
          img/fe-c.svg  img/ttt.svg  img/cct.png  materials-review.pdf
data/    questions.js  questions.json  guide.js
```

本地项目目录里另有 `tools/`（内容源数据与生成脚本）和 `source-text.txt`（手册 43 页全文抽取），它们只用于重新生成数据，不随站点发布。

修改题库或讲义后重新生成数据：

```bash
cd tools && python3 build_data.py && python3 build_guide.py
```

改完记得同步 bump `sw.js` 里的 `CACHE` 名和三个页面里的 `?v=` 版本号，否则旧缓存会继续生效。当前版本为 `CACHE = 'materials-review-v3'`。

`build_guide.py` 重跑出的 `data/guide.js` 与线上内容一致，只有换行是 LF（线上那份是 CRLF），所以重跑后 git 会显示整个文件变更，属正常现象。

## 说明

- 默认夜间模式，右上角按钮切换日间/夜间，选择记在本机。
- 做题进度、错题本、剔除记录存在 `localStorage`（键 `materialsReview.v1`），不上传任何服务器。
- 首页与讲义页可直接下载完整 PDF；PDF 不进入 Service Worker 缓存，避免离线包过大。
- 首页底部「清空全部记录与剔除」可一键重置。
