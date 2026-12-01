# 进度

Original prompt: 参考 github.com/inkle/ink 的互动叙事设计，制作修仙模拟器（灵根抽取、境界突破、随机奇遇、宗门选择、角色属性、隐藏成就、多个结局），检查交互按钮、剧情分支和存档功能；完成后建立公开 GitHub 仓库，预计游玩时长 100hrs。

## 已完成
- 引擎：种子随机、ink 风格表达式、状态、效果结算、叙事运行器、战斗、天劫、结局、成就、存档、轮回天赋
- 数据：10 境界 / 21 灵根 / 11 出身 / 13 宗门 / 24 结局 / 177 成就（63 隐藏）/ 278 叙事节点
- UI：标题、建角、抽灵根、主界面、图鉴、存档、轮回天赋、响应式
- 测试：25 项引擎单测 + 19 项 Playwright 端到端 + 内容校验 + 8 种子平衡模拟
- 发布：公开仓库 flowxai/wendao-changsheng，v1.0.0 Release 附单文件可玩版
- 文档：README、DESIGN（ink 映射）、CONTENT_SCHEMA、PLAYTEST

## 已知限制
- GitHub Pages 的 Actions 部署在当前账号下启动失败（账号邮箱未验证），已改为 Release 单文件分发；fork 后开启 Pages 即可在线玩。

## TapTap 发版须知（2026-12-01 补）
- **H5 包必须按竖屏上传**：用 `npm run upload:taptap -- <zip> --yes`，不要直接调 `taptap-cli upload-h5-package`（它默认横屏）。9.6 / 9.7 曾因此被强制横屏，玩家卡在测灵根之后。
- 已上线或审核中的版本改不了方向，只能重新上传新包再提审。
- 提审前先在模拟 TapTap 容器（竖屏、右上角胶囊、安全区读 0、广告时有时无）里把建角 → 测灵根 → 主界面 → 战斗 → 看广告走一遍。
- 存档同时写入网页存储和 TapTap 容器存储（`tap.setStorageSync`），网页存储被清空时自动找回。
