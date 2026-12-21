# IntentKit iOS 原型

先在项目根目录运行 `npm run build:pages`，生成随 App 打包的网页资源。然后在 Xcode 打开 `IntentKit.xcodeproj`，选择 IntentKit scheme 和一个 iPhone 模拟器，运行即可。可用未签名的模拟器构建，无需 Apple 开发者会员。

App 从「灵感」内容流打开，底部可切换「灵感」「效果库」和「工作台」。在工作台点「编辑组合」可调参并保存到原生方案列表。App 随附「山野手记」方案。在 Device Hub 的 iPhone 画面里点方案进入预览。轻触卡片试动效，点「查看背面」翻面。顶部可切换「预览」和「前后对比」，底部可复位或导出，点「完成」或下滑回到方案列表。

- 在网页组合工作台填写方案名称，选「导出当前方案」。
- 把 `.intentkit.json` 文件放到模拟器的「文件」中。App 内选「导入方案」，再选该文件。
- 在预览底部点「导出方案」，或在列表长按方案后导出，可将原方案另存到「文件」。网页工作台也可用「导入方案」打开该文件，继续调参。
- 方案保存在当前 App 内。导入完全相同的方案会打开已有条目。同名但配置不同的方案会同时保留。

首页、效果库、灵感和编辑器使用构建好的静态网页资源，随 App 本地打包。浏览效果、试动效、编辑组合和管理本机方案无需网页服务器。灵感中的原站链接会交给系统浏览器。TokenDance 登录和在线生成仍从网页版使用。

只有一台模拟器启动时，也可以用终端直接把方案复制到模拟器。先运行一次 App，再将下面的文件路径换成你导出的文件。

```sh
sim_data="$(xcrun simctl get_app_container booted org.vibedesignlabs.intentkit data)"
mkdir -p "$sim_data/Documents"
cp "/你的路径/方案.intentkit.json" "$sim_data/Documents/"
```

回到 IntentKit 点「导入方案」，在「浏览」里选「我的 iPhone」，打开 IntentKit 文件夹。
