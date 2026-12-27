# 化工工艺学 · 期末复习站

线上地址：https://mcc-rnb.github.io/materials-review/ （GitHub Pages，main 分支根目录，纯静态、默认夜间模式）

## 当前版本（v5 · 化工工艺学替换版）

应用户要求（明确选择“替换工程材料基础站题库”），2026-12-27 将本站整体替换为 **化工工艺学** 复习内容：

- **题库**：练习题 **54 道**（50 道原题 + 4 道补充填空，单选 20 / 填空 20 / 简答 8 / 计算 6），按 7 个专题分类；其中“补充”的 4 道填空是为了满足正式卷 20 道填空要求，按知识点 K04、K03、K27、K16 编写并明确标注“补充”。
- **闭卷模拟卷**（`?ch=8` / `mode=mock`）：按正式卷分值结构组卷 43 题 100 分（单选 15×2 + 填空 20×1 + 简答 5×4 + 计算 3×10），建议用时 150 分钟。
- **判分方式**：
  - 单选、填空自动判分；填空按 `answer` + `accepted_answers` 匹配（忽略大小写、空格、破折号差异，识别化学下标 ₂ 与数字 2，支持括号内补充写法），判错时提供“判错了？算我对”改判按钮。
  - 简答按 `answer_points` 得分点列表 + `model_answer` 自评，可勾选得分点获得估分建议；计算展示 `solution_steps` 与结果，可勾选步骤估分；模拟卷模式下简答/计算支持按分数按钮给分（0–满分）计算总分。
- **讲义**（`guide.html`）：考试地图、考前冲刺计划（12/27 晚 → 12/28 下午）、7 个专题 31 条知识点（含 `**粗体**` 渲染、出处、一键“练关联题”）、公式与数字速查、易混概念对照，支持全文搜索。
- **数据出处**：`《化工工艺学_题库.json》`（课程 PPT 第一至第四章、煤化工 1–12 讲与 2026-12-22 录音整理，meta 注明不是官方考纲）。

## 工程材料基础原版（已备份，可随时恢复）

- 原 **工程材料基础** 版本（312 题含记忆清单自测 90 题、相图/TTT/CCT 图、Fe–Fe₃C 相图等）已保存在远端分支 **`materials-v4`**（提交 `4ce42b4`），未被删除。
- 本地旧工具脚本与《工程材料基础》文本仍保留在上一级目录 `../tools/`、`../source-text.txt`、`../checklist-text.txt`。
- 恢复方法（确认后执行）：
  ```bash
  cd app
  git checkout main
  git checkout materials-v4 -- .
  # 将 sw.js 的 CACHE 改为新的唯一名（如 materials-review-v6），并同步页面 ?v=，避免 Service Worker 返回旧缓存
  git add -A && git commit -m "恢复工程材料基础版本" && git push origin main
  ```
- 新站进度存储在 localStorage 键 **`chemTechReview.v1`**；原工程材料站的进度键 `materialsReview.v1` 未删除，恢复后原进度仍在。

## 修改题库/知识点后重新构建

1. 修改项目根目录下的 `化工工艺学_题库.json`（或 `tools/build_chem_data.py` 中的补充题与速查表）。
2. 运行：
   ```bash
   cd ../tools && python3 build_chem_data.py
   ```
   会生成 `app/data/questions.js`、`app/data/questions.json`、`app/data/guide.js`，并自动校验模拟卷题型题量与总分 100 分。
3. 改 `sw.js` 的 `CACHE` 名，并同步三个 HTML 与 `sw.js` 中的资源版本号 `?v=`，再 commit + push。
