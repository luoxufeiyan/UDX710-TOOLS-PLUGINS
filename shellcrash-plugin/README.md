# ShellCrash 插件 - 德先生

随身WiFi设备上 ShellCrash 的开机自启方案与Web管理插件。

## 文件说明

| 文件 | 说明 |
|------|------|
| `crash_plugin.js` | 6677平台插件，提供Web界面管理ShellCrash |
| `loader.sh` | 设备启动脚本，负责开机自启各项服务 |

## 功能

- 查看 ShellCrash 运行状态（运行中/未运行）
- 显示内存占用、运行时长
- 一键启动/停止服务
- 开机自启开关
- 快捷跳转管理面板

## 部署

### 1. loader.sh

放到设备 `/home/root/loader.sh`，由 `/etc/init.d/hostname.sh` 调用：

```bash
adb push loader.sh /home/root/loader.sh
adb shell "chmod +x /home/root/loader.sh"
```

### 2. crash_plugin.js

放到设备插件目录：

```bash
adb push crash_plugin.js /home/root/6677/Plugins/plugins/crash_plugin.js
```

## 开机自启原理

`loader.sh` 启动时检查 `/home/root/ShellCrash/.dis_startup` 文件：

- 文件不存在 → 启动 ShellCrash
- 文件存在 → 跳过启动

插件通过创建/删除该文件控制开机自启状态，同时管理 cron 守护任务。

## 适配说明

- 设备：随身WiFi（UDX710模块）
- ShellCrash版本：1.9.4beta3.2
- 插件平台：6677
