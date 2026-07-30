# SpeedTest 插件调试经验记录

## 背景

原插件（v1.0.0）存在以下问题：
1. 从 GitHub 下载 speedtest-go 二进制文件（外部依赖）
2. 使用了不存在的自定义组件（plugin-card、plugin-status、plugin-btn）
3. 使用了文档不支持的 computed 属性

用户要求：
- 不要外部依赖
- 修复测速功能
- 客户端是浏览器

## 调试过程中的关键发现

### 1. 设备环境限制

**设备信息**：
- IP: 192.168.66.1
- 系统: Linux 4.14.98 (ARM64)
- Shell: busybox ash
- Web服务: 端口6677（插件系统）

**可用工具**：
- ✓ sh, cat, ls, echo, head, tail, wc
- ✓ od (十六进制编码)
- ✓ curl, wget
- ✗ python/python3 (未安装)
- ✗ socat (未安装)
- ✗ nc 不支持 -l (busybox版本)
- ✗ dd 在 $api.shell() 中失败
- ✗ base64 在 $api.shell() 中失败

### 2. $api.shell() 的限制

**输出大小限制**：
- 约几十KB的输出可以正常返回
- 超过限制返回"命令执行失败"（6个字符）
- 测试：`cat /tmp/313600字节文件` → 失败
- 测试：`cat /tmp/100字节文件` → 成功

**不支持的命令**：
- `dd`：总是返回"命令执行失败"
- `base64`：总是返回"命令执行失败"
- 管道命令 `dd | base64`：失败

**延迟特性**：
- 每次调用有30-50ms的固定延迟开销
- 这个延迟远大于数据传输时间
- 导致速度测试结果偏低

**并行请求**：
- 多个 $api.shell() 并行请求可能导致部分失败
- 建议使用串行方式

### 3. 插件系统限制

**方法调用**：
- ❌ 方法之间不能相互调用（会报错 "xxx is not a function"）
- ✅ 所有逻辑必须内联在一个方法中
- ✅ 使用 Promise 链式调用

**模板语法**：
- ❌ 不支持三元表达式 `{{ a ? b : c }}`
- ❌ 不支持 computed 属性
- ❌ Tailwind 颜色类可能不生效
- ✅ 使用内联样式
- ✅ 使用 innerHTML 降级方案

**事件绑定**：
- ❌ `self.startTest()` 在事件处理器中可能报错
- ✅ 使用模板语法 `@click="doTest"`
- ✅ 使用 `addEventListener`

**window.location**：
- ❌ `window.location.origin` 不可用
- ❌ `window.location.hostname` 可能不可用
- ✅ 使用 $api.shell() 测速，不需要知道服务器地址

### 4. 调试技巧

**查看 console 日志**：
```javascript
console.log('[SpeedTest] Ping #' + i + ': ' + elapsed + 'ms')
```

**测试命令是否可用**：
```javascript
self.$api.shell('echo test').then(function(r) {
  console.log('result:', r)
}).catch(function(e) {
  console.error('error:', e)
})
```

**检查返回值**：
```javascript
if (result && result.indexOf('命令执行失败') >= 0) {
  // 命令执行失败
}
```

## 尝试过的方案

### 方案1: Python HTTP服务器 (v2.0.0)
- 在设备上用Python启动HTTP服务器
- 结果：设备没有Python

### 方案2: Shell HTTP服务器 (v3.0.0)
- 用 busybox nc -l 监听端口
- 结果：busybox nc 不支持 -l

### 方案3: 利用现有Web服务 (v4.0.0)
- 直接向6677端口发XHR请求
- 结果：认证问题（401 Unauthorized）

### 方案4: 管道命令 (v5.0.0)
- `dd if=/dev/urandom | base64`
- 结果：$api.shell() 不支持管道

### 方案5: 分步执行 (v5.5.0)
- 先 dd 写文件，再 base64 读文件
- 结果：dd 和 base64 命令都不支持

### 方案6: od + cat (v5.8.0)
- 用 od 生成十六进制文件，用 cat 读取
- 结果：cat 大文件返回"命令执行失败"

### 方案7: 分块读取 (v6.0.0)
- 用 tail + head 分块读取文件
- 结果：成功！但速度偏低

### 方案8: 并行请求 (v6.3.0)
- 多个请求并行执行
- 结果：部分请求失败

### 方案9: 直接XHR (v7.0.0)
- 绕过 $api.shell()，直接请求API
- 结果：下载速度为0（可能认证或解析问题）

## 当前方案 (v6.4.0)

**Ping**：
- 10次 $api.shell('echo 1')，测量平均延迟
- 结果：准确

**下载**：
1. 生成测试文件：`head -c 1048576 /dev/urandom | od -An -tx1 > /tmp/speedtest_dl.txt`
2. 串行读取20次，每次16KB
3. 计算：总数据量 / 总时间
- 结果：速度偏低（延迟开销大）

**上传**：
- 20次 $api.shell('echo AAAA... > /dev/null')
- 每次发送256KB命令字符串
- 结果：相对准确

## 后续优化方向

1. **减少请求次数**：增大chunk大小，在$api.shell()限制内尽量大
2. **并行请求**：找到稳定的并行方案
3. **直接XHR**：解决认证问题，绕过$api.shell()
4. **预热请求**：先发几个请求预热，再开始计时
5. **长时间测试**：增加测试时间，减少延迟开销的影响

## 参考文档

- 插件开发文档: `PLUGIN_GUIDE.md`
- 设备IP: 192.168.66.1
- Web端口: 6677
