# Xiaomi MiMo 交互效果去重收录

状态：本地实现，待维护者审核；未推送、未发布。参考观察日期：2026-12-14。

## 收录范围与去重

参考 https://mimo.xiaomi.com/ 首页及其公开 CSS。按触发、视觉机制和退出行为去重；中英文、相同组件的多处使用、不同文案与颜色不单独计数。本次不代表遍历小米全部网站或 MiMo 全部子页。

| 参考效果 | 处理 | 稳定 ID / 理由 |
| --- | --- | --- |
| 首屏预倾斜 + X 轴翻面 | 新增专属预览 | `perspective-panel-flip`；与仅平移的 hover-lift 不同 |
| 交错文字底纹逐块变深及阴影 | 新增专属预览 | `tiled-text-hover`；是 tile 的 hover，不能称为光标距离场或指针聚光 |
| 低饱和图片显色、浅色遮罩退去 | 新增专属预览 | `image-color-reveal`；不与卡片位移混为一类 |
| 列表整行反色 + 箭头右移 | 新增专属预览 | `inverting-arrow-row`；体验、论文、博客和职位列表共用一种机制 |
| 更多博客展开/收起 | 补充既有词条来源与检索别名 | `progressive-disclosure`；原站 CSS grid 0fr→1fr 属于具体实现变体；已有预览仍是通用 disclosure |
| 导航下拉菜单 | 归入渐进披露，本次不新增菜单渲染器 | `progressive-disclosure`；浏览器实际观察到产品按钮展开菜单 |
| 卡片轻微上移 | 补充既有词条来源与检索别名 | `hover-lift`；原站样式 translateY(-4px)，不复制一个近义词条 |
| 返回顶部、按钮/链接颜色反馈 | 保留为常规交互，不新建概念 | 与微交互及导航机制重叠 |
| 首屏另一标题层的 clip-path 遮罩 | 保留为待核实候选 | CSS 存在 altTitleLayer，但本次未观察其触发与完整运动，不凭样式名称宣称已复刻 |

## 行为与参数

四个新预览采用独立原创示例，不使用 Xiaomi 标志、原站正文或图片。图像使用本地原创 SVG 山景，无网络素材依赖。预览参数和描述取同一份注册表数据。新增词条中英内容均为 draft；其他语言明确回退英文。界面复用已有五语文案，饱和度新增五语标签。

| ID | 参数默认值 | 范围 | 依据 |
| --- | --- | --- | --- |
| perspective-panel-flip | duration_ms=800, tilt_deg=2.5 | 0–1600ms, 0–8°（步进 .5） | 原站公开 CSS 的 .8s 与 2.5deg；预览尺度、独立按钮和范围为设计选择 |
| tiled-text-hover | duration_ms=300, shadow_px=20 | 0–1200ms, 0–40px | 原站公开 CSS 的 .3s 与 20px；IDEA 文字为原创替代 |
| image-color-reveal | duration_ms=450, saturation=.5 | 0–1400ms, 0–1（步进 .01） | 原站公开 CSS 的 .45s 与 saturate(.5) |
| inverting-arrow-row | duration_ms=200, distance_px=8 | 0–1200ms, 0–24px | 原站公开 CSS 的 .2s 与 translate(8px) |

翻面以独立按钮支持键盘激活，再次激活返回，使用 aria-expanded 与正反面 aria-hidden。其他三类使用原生按钮，可 hover、键盘聚焦或点按切换；离开复原，失焦清除锁定。减少动态效果及站内暂停模式取消过渡，翻面立即切换可见面，箭头保留颜色反馈并停止位移。卸载使用场景 AbortController 清除全部事件，不注册全局循环或定时器。

## 文件与复现

- 内容：`content/items/{perspective-panel-flip,tiled-text-hover,image-color-reveal,inverting-arrow-row}.json`
- 既有词条补充：`content/items/{progressive-disclosure,hover-lift}.json`
- 注册及实现：`previews/registry.json`、`public/mimo-scenes.js`、`public/preview-capabilities.js`、`public/preview-scenes.js`、`public/preview-scenes.css`
- 控件及语言：`public/studio.js`、`public/i18n.js`
- 此文档：`docs/contributions/xiaomi-mimo.md`

在 Node 20+ 环境运行：

```sh
npm run check:content
npm test
npm run check:docs
npm run build:pages
npm run preview:pages
```

访问 `http://localhost:4174/Vibe-UI-UX/studio.html?item=perspective-panel-flip`，其他三个词条替换 item 参数。搜索 MiMo 可找到本次新增和已有补充词条。新预览接入本地词库和参数描述，不增加 Compiler 配方或宣称支持组件代码导出。

## 验证与证据

- observed：浏览器查看首页截图、产品下拉打开状态；读取公开 CSS 的 transform、hover、filter 和 transition 声明。CSS 声明值不是录像测量结果，也不证明所有设备上实际耗时。
- inferred：未验证的标题遮罩、全部子页和设备行为不作实现声明。
- implemented：四个新预览、注册表、检索词、来源、五语饱和度标签；已有展开/上浮复用原预览。
- tested：内容检查 79 条通过；构建通过；已有 99 项测试通过；五语 README 链接检查通过；GitHub Pages 子路径构建通过。
- 浏览器：本地工作台载入 79 条，翻面预览画面已查看；图片参数与描述一致。四场景分别在 280px 容器内挂载、聚焦、激活、暂停与卸载，均能激活，无横向溢出，卸载后容器为空。
- 未验证：真实手机、Safari、系统级 reduced-motion 设置切换、完整五语视觉巡检、所有参数极值、实体键盘逐步操作。站内暂停模式已检查；浏览器合成 click/焦点检查不等同完整键盘验收。
- 已修正：暂停模式下已翻面的 transform 选择器优先级；补充静态翻面规则。最终规则已在浏览器复核：transform=none，正面 hidden、背面 visible。
- 全库既有译文审校警告保留；没有将 draft 批量改为 reviewed/published。

## 来源、署名与许可

| 来源 | 使用方式 | 许可 |
| --- | --- | --- |
| https://mimo.xiaomi.com/ | 公开页面交互与 CSS 机制参考；不复制品牌素材、正文或组件源码 | 未核实，标为 unknown |
| 本次新增解释、代码和几何图形 | 原创实现 | 代码按项目 MIT 方式准备；贡献者公开与收录同意待确认 |

Case ID：xiaomi-mimo。作者显示名、角色、公开署名与材料同意：待确认，不从本机用户名推断身份。原创贡献按项目 MIT 正式收录的同意：待确认。最终审核、PR、commit 与上线版本由维护者填写。
