# 引素 · 推开这扇门

七分钟配乐字幕版。1920 × 1080，24 帧/秒，48 kHz 双声道。影片已内嵌中文字幕。Yinsu.srt 与 Yinsu-VO.txt 供改稿、翻译或另配人声，不必在播放时再次叠加。

## 审片导航

- 00:00  从一扇门开始
- 00:57  Omega Agent 的分支重跑
- 01:51  小素 1B 对同一问题的回答
- 02:43  场景里的物件如何变成游戏线索
- 03:50  从一组坐标到一张图纸
- 04:08  孔位设计台的浏览器操作实录
- 05:00  自动化制造愿景
- 05:57  加入引素

## 证据与表现范围

三个项目由 enisisuko 公开发布。片中按开源项目、开放权重、公开原型分别介绍。未使用客户背书、公司规模、生产效率或招聘岗位数量等未经确认的数据。片中橙白环形标记为本片视觉设计。人物、工作室、闸门及工厂属于概念影像或动画，不代表公司场地及在职员工。片尾 GitHub 链接用于了解项目。

1. [Omega Agent](https://github.com/enisisuko/omega-agent) 的截图来自仓库。运行测试使用 GraphRuntime 的调度与 fork 逻辑，以内存对象替代数据库和事件服务。用本片自编的四个几何节点作为执行器，改变孔数后继承两条步骤记录，重新执行后两个步骤。trace.json 为这次测试的输出。该测试没有使用大语言模型自动设计零件。
2. [小素 1B](https://github.com/enisisuko/xiaosu-1b/releases/tag/v1.0.0) 基于 [OpenBMB MiniCPM5-1B](https://huggingface.co/openbmb/MiniCPM5-1B) 微调。使用人格版权重加载到 CPU，贪心生成，未挂载题库适配器。片中两句输出直接来自[本次运行](https://github.com/enisisuko/omega-agent/actions/runs/50562353753)，不作为通用能力评测。
3. [onewordgame](https://github.com/enisisuko/onewordgame) 在五个模拟用例上运行了项目内置测试。工作室画面按检查书桌、画作、抽屉、终端和出口的顺序另行制作，618 是演示用谜底。未调用高斯生成接口。
4. 打开 PartStudio.html 可离线操作本片新做的设计台。输入的单位为毫米。外径 120、内径 50、厚 14、孔径 8、分度圆 90、孔数 8。把分度圆改为 116 可触发越界提示。恢复 90 后可以导出 DXF 和 CSV。开箱附带的 flange.dxf 及 centers.csv 由[浏览器实录](https://github.com/enisisuko/omega-agent/actions/runs/50563084066)生成。几何检查不包含材料、强度、工艺、装配可靠性及设备安全验证，勿直接用于加工。
5. StudioPuzzle.html 是本片配套的离线密室。点击书桌、画框和抽屉寻找数字，再用门边的终端输入密码。桌面和窄屏布局均经过了收集、输入、开门与重玩测试。
6. 音乐为本片通过 Suno 创作的两段纯器乐，交叠 4.24 秒并加入程序合成的机械音效。[第一段](https://suno.com/song/2c1a7066-b2b2-4169-8dc6-00a9fdc4ca9e) · [第二段](https://suno.com/song/027823c7-420f-4cb1-a17a-24546fa3dd59)

## 重建

完整包解压后，进入 source/yinsu-film。需要 Ubuntu、Node 22、FFmpeg、g++、Noto Sans CJK 及 Playwright Chromium。运行 bash rebuild.sh。脚本从成片读取混音。如需重新设计音效，可在 mix/score.flac 放入 420 秒的音乐轨再运行，fx.mjs 将加入音效。改稿编辑 cues.json，问答大字另见 timeline.mjs 的 quote 函数。镜头分界见 edits。重新编码的输出写入 source/yinsu-film/output。


## 单独复核调度实验

检出仓库的 film/yinsu-20261220 分支，在 yinsu-film 下运行 node omega-replay.mjs（Node 22.13 或更高版本）。这段脚本从上层仓库读取 GraphRuntime.ts，直接执行其中的类，使用内存记录替代数据库。它会对比影片数据 trace.json 中的两个完成状态、步骤继承标记、六次执行结果与事件顺序。此复核只需要 Node，无需模型或服务密钥。
