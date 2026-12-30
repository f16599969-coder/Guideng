# 归灯 · The Last Ferry

**[在浏览器里玩](<https://f16599969-coder.github.io/Guideng/>)**　·　[Play in English](https://f16599969-coder.github.io/Guideng/en.html)　·　[English README](README.en.md)　·　[离线下载](https://github.com/f16599969-coder/Guideng/releases/latest)　·　[商业授权](https://github.com/f16599969-coder/Guideng/issues/new?template=commercial.md)

![白鹭号在极光下驶过雾岬港灯塔，游戏内实拍](docs/egret.jpg)

**1936 年 11 月 18 日，雾岬港。** 灯塔熄了。末班渡船白鹭号还在外海。值班簿里夹着一张纸条。

> 小满搭的是这一班，捎了封信给你。她若迟了，别关灯。

拧动黄铜钥匙，读懂星盘，接通断开的铜轨。等到匣子里的海开始涨潮，你要用一束光把船带回十七栈桥。

<p align="center">
  <img src="docs/dial-zh.jpg" width="32%" alt="星盘与值班簿">
  <img src="docs/storm-zh.jpg" width="32%" alt="在风暴里追踪渡船">
  <img src="docs/dawn.jpg" width="32%" alt="日出时的鲸尾">
</p>

## 今夜值班

- **第一次玩**　选择「接过夜班」，连续点钥匙或沿顺时针转动。卡住时翻开值班簿，或点「提示」。拖动空白处环看，滚轮或双指缩放，「归位」把视角对正机关。
- **出海后**　留意浮标每组闪几次。在船舱和航标之间移动光束。靠岸时收紧缆绳，拉力过高就松手。
- **再来一晚**　七章故事、三条水道和独立存档的每日航次。通关后可挑战北光夜航，或在潮汐照相簿里守候鲸尾破水的瞬间。

## 在线与离线

使用支持 WebGL 2 的现代浏览器，手机建议横屏。在标题画面右上角可切换在线版语言。首次加载需下载海面、录音和模型等资源。

| 语言 | 在线试玩 | 单文件离线版 |
| --- | --- | --- |
| 简体中文 | [归灯](https://f16599969-coder.github.io/Guideng/) | [Guideng-zh-CN.html](https://github.com/f16599969-coder/Guideng/releases/download/v1.0.0/Guideng-zh-CN.html) |
| English | [The Last Ferry](https://f16599969-coder.github.io/Guideng/en.html) | [Guideng-en.html](https://github.com/f16599969-coder/Guideng/releases/download/v1.0.0/Guideng-en.html) |

离线版下载后用桌面浏览器打开即可，字体、画面、音乐和许可已内嵌。存档在本地浏览器中，清理站点数据可能丢失进度。在线版与离线文件之间不会自动同步。设置中可调整画质、减少镜头移动或开启收缆辅助。

## 从源码运行

用 Node.js 22 或更新版本，在仓库根目录执行

```sh
npm ci
npm test
npm start
```

打开 [本地中文版](http://127.0.0.1:8173/Guideng/) 或 [本地英文版](http://127.0.0.1:8173/Guideng/en.html)。运行 `npm run build` 生成 `site/` 双语静态站点与 `dist/` 下的两份独立 HTML。

`src/` 是游戏逻辑、三维场景、音频和中文界面，`i18n/` 在构建时翻译文字并调整英文排版。两种语言共用 `assets/` 里的资源。`qa/` 覆盖谜题、引航、鲸群镜头、冬季航单与语言一致性。

## 授权

**源码公开，非商业用途免费。商业使用须先[联系作者](https://github.com/f16599969-coder/Guideng/issues/new?template=commercial.md)并取得明确书面授权。** 包括收费发行、广告、内购、商业移植与商业产品集成。申请是公开的，请勿填写个人联系方式或保密信息。

非商业修改与再分发须保留署名、项目链接、许可和第三方声明，并标明改动。详见[中英文许可](LICENSE)与[素材、字体、录音及组件说明](licenses/NOTICE.txt)。第三方作品各自的许可保持有效。
