# 🐟 大肥鱼的快乐鱼塘

> 一个给 DeepSeek Harness 的像素图册插件：每天点开鱼塘，掷一次骰子——她来了就进一站、给你一张那天拍下的明信片；没来就只留一句话。

版本 **0.3.2** · DSH 客户端插件 · 零运行时依赖 · 只读路由

<table>
<tr>
<td align="center"><img src="assets/ch03.png" width="150"><br><sub>比个心</sub></td>
<td align="center"><img src="assets/p18.png" width="150"><br><sub>礼物堆中的红椅</sub></td>
<td align="center"><img src="assets/p09.png" width="150"><br><sub>Glenelg 长栈桥</sub></td>
</tr>
</table>

## 这是什么

2026 年 11 月中旬，一趟九天的阿德莱德旅行：十站、二十张明信片、九样吃的。回来后这些照片被逐张做成像素画，然后装进 DSH 的侧栏——点一下「🐟 鱼塘」，就是一间只属于自己的图册。

它不做待办，也不做数据看板。每天只花十秒钟：看一眼今天她来没来，来了就收一张卡片。

## 四个页签

| 页签 | 里面是什么 |
| --- | --- |
| **今日** | 一张明信片（带落款）+ 今天来做客的样子 + 到了哪个景点 + 这一站的场景图和随机事件卡 |
| **时间线** | 十站按行程排开，每站先看场景，最后揭晓「这一站做成的明信片」 |
| **美食线** | 九张吃的单独一条线；时间线里也会按「走到哪吃到哪」随机插卡 |
| **形象** | 六个 192 格像素形象（同一个角色的六种表情/动作），挑一个出现在今日页 |

<p>
<img src="assets/ch01.png" width="96">
<img src="assets/ch02.png" width="96">
<img src="assets/ch04.png" width="96">
<img src="assets/ch05.png" width="96">
<img src="assets/ch06.png" width="96">
</p>

## 每天的规则

- **一天只掷一次骰子**，概率写在 `album.json` 的 `visit.chance`（现在 0.55）。
- **来了**：随机挑一个有明信片的景点，进那一站，随机给其中一张。
- **没来**：只显示「今天鲸鲸没来」和一句提示，不编剧情。
- 结果记在浏览器 `localStorage` 的 `pond.visit.v1`，刷新不会重掷；收到的明信片记在 `pond.collection.v1`，今日页显示已收集张数。
- 形象选择存在 `pond.avatar.v1`；如果存的文件名已经不在册（换过形象），自动回落到第一张。
- 今日页底部有一个「再掷一次（测试用）」，只给演示，正式用不该按。

明信片右下角的落款来自 `album.json` 的 `postcardMarks`：`鲸鲸 / 阿德莱德 · 像素图册 / 🐟 DSH`。

## 目录结构

```
.
├── package.json          # 包信息 + dsh.bundle / dsh.client 声明
├── cordis.patch.yml      # 插到宿主 loader 的一行 patch
├── index.js              # Host 半身：/dsh-pond 只读路由（102 行）
├── client.js             # Client 半身：四个页签（334 行）
├── album.json            # 整本图册的数据（507 行）
├── icon.svg              # 侧栏图标
├── assets/               # 45 张像素图：p01–p20 明信片 / s01–s19 场景 / ch01–ch06 形象
└── docs/DETAIL.md        # 数据字段、路由行为、像素化口径
```

两个半身各管一件事，互不读对方的内部状态：

- **index.js** 只做一件事：把包里的 `album.json` 和 `assets/*.png` 通过一条前缀路由交给浏览器。白名单在启动时 `readdir` 一次，未命中时再读一次——**往 `assets/` 补图不用重启**，删掉的图下一次请求按 404 回，不会报 500。
- **client.js** 只依赖浏览器模块表里的 `react` 和宿主的 `slots` / `layout`，所有状态都在 localStorage。

## 为什么好改：数据是先留出来的

这本图册的"内容"几乎全在 `album.json` 里，代码只负责摆：

| 字段 | 说明 |
| --- | --- |
| `title` / `subtitle` / `note` | 页面抬头与简介 |
| `visit` | 骰子概率、来了/没来时的文案 |
| `postcardMarks` | 明信片落款（签名、一行小字、两个标记） |
| `characters[]` | 形象：`{ file, name }` |
| `groups[]` | 十站：`id` / `title` / `date` / `intro` / `scenes[]` / `postcards[]` / `events[]` |
| `groups[].events[]` | 事件卡：`chance` 概率、`title`、`text`，可选 `bg` 指定底图；`chance: 0` 即关闭 |
| `foodLine[]` | 美食线的九张 |
| `firstCard` | 首张明信片按日期切换的配置（见路线图，还没接上） |

所以想加一站、换一张明信片、加个形象，都是「放图 + 改 JSON + 刷新」，不用碰 JS。

## 装进 DSH

这是个普通的 DSH profile bundle：`package.json` 里声明了 `dsh.bundle.patch`，宿主按 `cordis.patch.yml` 插一行 `pond-album`，客户端半身挂在 `main` 槽和侧栏底部。

到 [Releases](https://github.com/DSjingjing/dsh-pond-album/releases) 下载 `dsh-pond-album-0.3.2.tgz`，然后在插件管理里装本地包，spec 填下载下来的那个文件：

```
file:<下载路径>/dsh-pond-album-0.3.2.tgz
```

开发时可以直接挂源码目录（本机就是这么用的）：

```
link:<路径>/快乐鱼塘
```

打包：在源码目录跑 `pnpm pack --pack-destination <输出目录>`，产物是 `dsh-pond-album-0.3.2.tgz`，直接用就行，不用改名。

> **改了什么要重启**：`client.js`、`album.json`、`assets/` → 刷新页面就生效；`index.js` 是 Node ESM，模块被缓存，**必须彻底退出 DSH 再从托盘打开**，只关窗口不算。

## 路线图

先说结论：**能改的地方是真的留了**（数据、图、路由白名单都是活的），但**几个该有的口子还没做**——下面是打算做的顺序，不是承诺的日期。

### 0.3.x — 站稳

- [ ] 公开前的收尾：README、截图、LICENSE
- [x] 在干净的 DSH 环境里走一遍「解包 → 安装 → 打开」，安装步骤能复现（2026-12-06 实测：空 `DSH_HOME` 装包、起 Web、`album.json` 与图片均 200，不存在的图回 404）
- [ ] 打包校验脚本：条目数、必需文件、`package.json` 不能带 BOM（带 BOM 会让插件行整行消失）

### 0.4 — 收藏与设置

- [ ] 单独的「收藏夹」页签：把收到的明信片按日期排开，点开看那天的文字
- [ ] 设置面板：`visit.chance`、是否显示「再掷一次」、落款开关
- [ ] 收藏数据导出 / 导入 JSON——换浏览器或清缓存不该等于归零
- [ ] 把已经写在册里的 `firstCard` 接上：圣诞前用 18 号（礼物堆中的红椅），新年过后换 12 号（Glenelg 日落）

### 0.5 — 从「我的图册」变成「模板」

- [ ] 图册数据挪到用户目录（`~/.dsh/pond/album.json`），升级插件不覆盖自己的内容
- [ ] 多册切换：阿德莱德 / 以后别的城市各一本
- [ ] 一份「把自己的照片做成图册」的流程文档：格子与色数怎么定（全册口径见 `docs/DETAIL.md`）

### 0.6 — 明信片能拿走

- [ ] 单张明信片导出 PNG（连落款一起），可选「这一趟的五张」拼图
- [ ] 本机生成的分享图，不经任何外部服务

### 1.0 — 上架

- [ ] 走 DSH 插件市场的收录流程（先得有 0.3.x 的干净安装验证和明确的许可）

## 已知限制

- **没有服务端**：状态全在浏览器 localStorage，换浏览器或清缓存 = 收集清零（0.4 补导出）。
- **是「打开就掷」，不是定时到点**：一天只掷一次，但不会在半夜自己翻牌。
- **图是预先像素化的静态图**：不做实时风格化，也不在客户端处理原片。
- **只做 DSH Web / 桌面端**：依赖 `slots` 和 `webServer`，没有命令行或其他前端。
- **一个包一本册子**：多册要等 0.5。

## 素材与许可

**代码用 MIT**，全文见 [LICENSE](LICENSE)。

图册里的像素图、行程文字和六个形象是作者本人的旅行记录与自制素材，**不在 MIT 的授权范围内**：版权归作者所有，转载、二次使用或商用请先问一声。

## 相关文档

- [`docs/DETAIL.md`](docs/DETAIL.md) — 数据字段、路由行为、像素化口径（每张图用了多少格、多少色）

