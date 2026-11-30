# ef73-hotpatch

73efootball 1.0.6 在线热更补丁托管。

- `manifest.json`：版本 + 各模块补丁的 sha256/size
- `patches/*.bin`：加密后的模块 blob（运行时同款 AES-GCM，仅本游戏可解密）

宿主 APK 启动时会经 jsdelivr CDN 读取 manifest，仅下载与内置版本不同的模块。
