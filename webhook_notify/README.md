# Webhook通知插件

## 功能简介
设备启动时自动收集系统信息（主机名、IP地址、内存使用等）并通过Webhook发送通知。

## 文件说明
- `webhook_notify.js` - 插件主文件，提供UI界面
- `webhook_notify.sh` - 开机自动发送脚本
- `webhook_config.json` - 配置文件（自动生成）

## 快速开始

### 1. 上传插件
- 将 `webhook_notify.js` 上传到插件商城
- 将 `webhook_notify.sh` 上传到 `/home/root/6677/Plugins/plugins/`
- 设置执行权限：`chmod +x /home/root/6677/Plugins/plugins/webhook_notify.sh`

### 2. 配置Webhook
- 在插件商城运行"Webhook通知"插件
- 填写Webhook URL（如 `https://gotify.fledding.com/message`）
- 设置请求头（如 `X-Gotify-Key: your-key`）
- 编辑请求体模板
- 点击"保存配置"

### 3. 测试发送
- 点击"立即发送"测试功能
- 查看发送结果

### 4. 开机自动发送
- 确保 `/home/root/loader.sh` 包含：`/home/root/6677/Plugins/plugins/webhook_notify.sh &`
- 设备重启后会自动发送通知

## 界面说明

### 自动发送开关
- "插件打开时自动发送"按钮控制是否在每次打开插件时自动发送通知
- 点击按钮可切换"已开启"和"已关闭"状态
- 状态会保存到配置文件，下次打开时自动加载

### 可用变量
变量列表显示在界面底部，可长按复制使用：

| 变量 | 说明 |
|------|------|
| `#{hostname}` | 主机名 |
| `#{ipv4}` | IPv4地址 |
| `#{ipv6}` | IPv6地址 |
| `#{mac}` | MAC地址 |
| `#{memory_total}` | 总内存 |
| `#{memory_used}` | 已用内存 |
| `#{memory_percent}` | 内存使用百分比 |
| `#{uptime}` | 系统运行时间 |
| `#{kernel}` | 内核版本 |
| `#{device}` | 设备型号 |
| `#{time}` | 当前时间 |
| `#{link}` | 设备链接 |

## 配置示例

### Gotify
```
URL: https://gotify.fledding.com/message
请求头: X-Gotify-Key: your-api-key
请求体:
{
  "title": "设备启动通知",
  "message": "设备 #{hostname} 已启动\nIPv4: #{ipv4}\nIPv6: #{ipv6}\n内存: #{memory_used}/#{memory_total} (#{memory_percent})\n时间: #{time}",
  "priority": 5
}
```

### 企业微信机器人
```
URL: https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=your-key
请求头: (留空)
请求体:
{
  "msgtype": "text",
  "text": {
    "content": "设备 #{hostname} 已启动\nIPv4: #{ipv4}\n内存: #{memory_percent}"
  }
}
```

### 钉钉机器人
```
URL: https://oapi.dingtalk.com/robot/send?access_token=your-token
请求头: (留空)
请求体:
{
  "msgtype": "text",
  "text": {
    "content": "设备 #{hostname} 已启动\nIP: #{ipv4}\n内存: #{memory_percent}"
  }
}
```

## 故障排除
1. **发送失败** - 检查网络连接和Webhook URL
2. **开机未发送** - 确认脚本有执行权限且loader.sh已修改
3. **变量未替换** - 检查变量格式是否为 `#{变量名}`
4. **内存显示异常** - 插件使用 `/proc/meminfo` 获取内存信息，确保系统支持

## 日志查看
```bash
cat /tmp/webhook_notify.log
```

## 技术说明
- 内存信息通过 `/proc/meminfo` 获取，正确计算已用内存（排除缓存和缓冲区）
- 配置文件使用 JSON 格式存储，支持保存所有设置
- 开机自动发送脚本会等待30秒确保网络就绪