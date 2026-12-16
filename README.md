# blog

[博客首页](https://wahhheee.github.io/blog/) · [文章归档](https://wahhheee.github.io/blog/archive/) · [留言](https://wahhheee.github.io/blog/guestbook/) · [RSS](https://wahhheee.github.io/blog/rss.xml)

用 Astro 与 Markdown 写作，GitHub Pages 托管，评论保存在 GitHub Discussions。文章、元数据、搜索索引、订阅源与站点地图由同一份内容生成。

## 许可

- **博客源码**采用 [MIT 许可](LICENSE)，包括组件、样式、脚本和构建配置。
- **已发布的原创文章**默认采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.zh-hans)，单篇另有标注的除外。分享时请署名 wahhheee，保留原文和许可链接，修改过的内容请注明。详见[文章许可](posts/LICENSE)。
- **第三方资源**遵循各自的许可，详见[随站点发布的授权说明](https://wahhheee.github.io/blog/credits.txt)。

## 写第一篇文章

开发环境建议使用 `.node-version` 中的 Node.js 和 `package.json` 指定的 pnpm 版本。

```sh
pnpm install --frozen-lockfile
pnpm new my-first-post "第一篇文章"
pnpm dev
```

打开终端显示的地址，默认是 [本地首页](http://localhost:4321/blog/)。编辑 `posts/my-first-post.md` 即可预览。文件名使用小写英文、数字和短横线，对应永久地址 `/blog/posts/my-first-post/`。

```yaml
---
title: 第一篇文章
date: '2026-12-16'
description: 一小段可选的摘要。
tags: [随笔, 开发]
draft: true
---
```

在第二条分隔线下写正文，从二级标题开始。支持代码高亮、任务清单、表格、脚注和本地图片。图片可以和文章放在同一目录，用 `![图片的文字说明](./photo.webp)` 引入。文章可以置于子目录内，全站文件名须唯一。

| 字段            | 说明                                                     |
| --------------- | -------------------------------------------------------- |
| `title`、`date` | 必填。日期写成 `YYYY-MM-DD`，按上海时间判断是否可发布    |
| `description`   | 省略时自动取正文开头                                     |
| `tags`          | 字符串列表，自动去重                                     |
| `draft`         | 新建命令默认写入 `true`。改成 `false` 或移除字段后可发布 |
| `updated`       | 最近更新日期，不能早于发布日期                           |
| `pinned`        | 设为 `true` 后在首页优先展示                             |
| `comments`      | 默认开启。设为 `false` 可关闭单篇评论                    |
| `discussion`    | 仅在需要继承旧评论时指定旧标识                           |
| `license`       | 省略时使用 `CC-BY-4.0`，可按篇指定其他许可               |

文末的“复制署名”会带上标题、作者、原文地址和许可。单篇需要不同许可时，在文件顶部写入 `license: CC-BY-NC-4.0` 等即可。支持 `CC-BY-4.0`、`CC-BY-SA-4.0`、`CC-BY-ND-4.0`、`CC-BY-NC-4.0`、`CC-BY-NC-SA-4.0`、`CC-BY-NC-ND-4.0` 和 `all-rights-reserved`（保留所有权利）。请在首次发布前选好许可，后续修改不会撤销此前已授予的 CC 许可。

**公开仓库里的草稿源文件仍然公开。** 不想公开的内容请保留在本地，不要推送。示例只在 `pnpm demo` 与测试构建中读取。正式构建不会发布草稿、未来日期或示例文章。

## 发布

1. 将文章的 `draft` 改为 `false`，检查日期、标题和链接。
2. 运行 `pnpm format` 和 `pnpm build`。如需查看发布效果，再运行 `pnpm preview`。
3. 提交并推送到 `main`。例如 `git commit -m "docs(posts): 发布第一篇文章"`。检查 [发布记录](https://github.com/wahhheee/blog/actions/workflows/pages.yml)。

只改标题或调整文章目录不会改变评论标识。未来日期文章到期后，需要再触发一次构建。完整配置与回退步骤见 [维护手册](docs/maintenance.md)。

## 本地命令

| 命令                                    | 用途                                               |
| --------------------------------------- | -------------------------------------------------- |
| `pnpm dev`                              | 正常开发，包含自己尚未发布的文章                   |
| `pnpm demo`                             | 用独立示例预览长文、标签、脚注和书架，隔离真实评论 |
| `pnpm new slug "标题"`                  | 创建草稿，不覆盖已有文件                           |
| `pnpm validate`                         | 格式、类型、ESLint、Stylelint 与单元测试           |
| `pnpm build` / `pnpm preview`           | 生成、核验和预览正式目录 `dist`                    |
| `pnpm build:demo` / `pnpm preview:demo` | 生成、核验和预览本地示例                           |
| `pnpm verify`                           | 完整执行静态检查、两套构建与浏览器回归             |

第一次运行浏览器测试前，用 `pnpm exec playwright install --only-shell chromium firefox webkit` 安装对应的浏览器。Linux 可在命令中加入 `--with-deps`。测试使用本机 4461 和 4462 端口。

## 使用

- 按 `Ctrl K`、`⌘ K` 或 `/` 搜索。支持多个关键词和 `#标签`，方向键移动，回车打开，Esc 关闭。
- 点书签收藏，顶部书架可查看收藏和最近阅读，选择带进度的记录可继续阅读。保存位置、字号和主题只留在当前浏览器。
- 点击文章目录跳到小节，标题旁可复制章节链接。代码可一键复制。手机使用底部阅读工具栏。
- 评论需要 GitHub 登录，读文章无需账户。站点不会在首页加载 giscus。

站点资料与项目列表位于 [src/site.ts](src/site.ts)。代码注释用简体中文，提交遵循 Conventional Commits，类型与范围用英文，描述与正文用简体中文。
