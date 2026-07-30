# 插件商城完整使用指南

## 目录

1. [概述](#概述)
2. [快速开始](#快速开始)
3. [插件开发详解](#插件开发详解)
4. [模板渲染与兼容性](#模板渲染与兼容性)
5. [脚本管理](#脚本管理)
6. [API参考](#api参考)
7. [示例插件](#示例插件)
8. [常见问题](#常见问题)
9. [开发经验总结](#开发经验总结)
10. [修订记录](#修订记录)

---

## 概述

插件商城是一个强大的扩展系统，允许用户：
- 上传、管理和运行自定义JavaScript插件
- 创建和管理Shell脚本
- 通过插件执行系统命令
- 自定义UI界面与交互

### 存储路径
- 插件: `/home/root/6677/Plugins/plugins/`
- 脚本: `/home/root/6677/Plugins/scripts/`

### 技术架构
```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   Vue前端       │────▶│   C语言后端     │────▶│   Linux系统     │
│  PluginStore    │     │   handlers.c    │     │   Shell执行     │
└─────────────────┘     └─────────────────┘     └─────────────────┘
```

---

## 快速开始

### 1. 上传第一个插件

1. 点击顶部 **"插件"** 按钮打开上传弹窗
2. 拖拽 `.js` 文件或粘贴代码
3. 输入插件名称（可选）
4. 点击 **"上传"**

### 2. 运行插件

1. 在插件卡片上点击 **"运行"** 按钮
2. 插件将在弹窗中执行
3. 可以与插件UI交互

### 3. 管理脚本

1. 点击顶部 **"脚本"** 按钮
2. 新建、编辑、删除脚本
3. 支持导入/导出

---

## 插件开发详解

### 基本结构

每个插件必须定义 `window.PLUGIN` 对象：

```javascript
window.PLUGIN = {
  // ========== 元信息（必填）==========
  name: '我的插件',           // 插件名称
  version: '1.0.0',          // 版本号
  author: '作者名',          // 作者
  description: '插件描述',    // 简短描述
  
  // ========== 外观配置（可选）==========
  icon: 'fa-rocket',         // FontAwesome图标名
  color: 'from-blue-500 to-cyan-400',  // 渐变色类名
  
  // ========== HTML模板 ==========
  template: `
    <div class="p-4">
      <h2 class="text-xl font-bold mb-4">{{ title }}</h2>
      <button @click="run">执行</button>
    </div>
  `,
  
  // ========== 响应式数据 ==========
  data() {
    return {
      title: 'Hello World',
      count: 0,
      result: ''
    }
  },
  
  // ========== 方法定义 ==========
  methods: {
    async run() {
      const output = await this.$api.shell('uname -a')
      this.$data.result = output
      this.$refresh()  // 刷新UI
    }
  },
  
  // ========== 生命周期 ==========
  mounted() {
    console.log('插件已加载')
  }
}
```

### 元信息字段说明

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `name` | string | ✅ | 插件显示名称 |
| `version` | string | ✅ | 语义化版本号 |
| `author` | string | ✅ | 作者名称 |
| `description` | string | ❌ | 插件功能描述 |
| `icon` | string | ❌ | FontAwesome图标（不含fa-前缀也可） |
| `color` | string | ❌ | Tailwind渐变色类名 |

### 可用图标示例

```
rocket, terminal, cog, wifi, server, database, 
chart-line, shield-alt, sync-alt, download, upload,
file-code, folder, search, bell, user, lock
```

### 可用渐变色

```
from-blue-500 to-cyan-400      // 蓝青
from-violet-500 to-purple-500  // 紫色
from-emerald-500 to-teal-500   // 绿色
from-orange-500 to-red-500     // 橙红
from-pink-500 to-rose-500      // 粉色
from-amber-500 to-yellow-500   // 金黄
```

---

### 模板语法

#### 变量绑定
```html
<span>{{ variableName }}</span>
<p>计数: {{ count }}</p>
```

#### 点击事件
```html
<button @click="methodName">点击我</button>
<button @click="run">执行命令</button>
```

#### 双向绑定（输入框）
```html
<input v-model="inputText" type="text" />
<textarea v-model="content"></textarea>
```

#### 变更事件
```html
<select @change="onSelect">
  <option value="1">选项1</option>
</select>
```

#### 条件渲染
```html
<p v-if="isVisible">显示内容</p>
<p v-if="status === 'ok'">状态正常</p>
```

---

## 模板渲染与兼容性

> ⚠️ **重要：模板渲染存在兼容性问题，必须遵循以下规则**

### 已知问题与解决方案

#### 1. `{{ }}` 不支持三元表达式

```html
<!-- ❌ 错误：会原样输出表达式文本 -->
<button>{{ running ? '停止' : '启动' }}</button>

<!-- ✅ 正确：在 data 中预计算 -->
<button>{{ btnText }}</button>
```

```javascript
// 在 refresh() 方法中设置
if (isRunning) {
  this.$data.btnText = '停止服务'
} else {
  this.$data.btnText = '启动服务'
}
```

#### 2. `v-if` 多条件切换可能同时显示

```html
<!-- ❌ 错误：两个都可能显示 -->
<p v-if="running">运行中</p>
<p v-if="!running">未运行</p>

<!-- ✅ 正确：用单个元素 + 动态数据 -->
<p style="color:{{ statusColor }}">{{ statusText }}</p>
```

#### 3. Tailwind 颜色类可能不生效

```html
<!-- ❌ 可能不生效 -->
<p class="text-emerald-500">绿色文字</p>

<!-- ✅ 推荐：使用 inline style -->
<p style="color:#4ade80">绿色文字</p>
```

**可靠的颜色值参考：**
| 用途 | 颜色值 | 说明 |
|------|--------|------|
| 绿色（运行/成功） | `#4ade80` | emerald-400 |
| 红色（停止/错误） | `#f87171` | red-400 |
| 青色（信息） | `#22d3ee` | cyan-400 |
| 灰色（次要） | `#94a3b8` | slate-400 |
| 深色背景 | `#1e293b` | slate-800 |
| 更深背景 | `#0f172a` | slate-900 |

#### 4. 模板完全不生效时的降级方案

如果模板渲染失败（界面空白或报错），使用 `innerHTML` 降级：

```javascript
window.PLUGIN = {
  name: '我的插件',
  version: '1.0.0',
  author: '作者',
  description: '描述',
  icon: 'fa-cog',
  color: 'from-blue-500 to-cyan-400',

  template: `
    <div id="app"></div>
  `,

  data() {
    return { running: false }
  },

  methods: {
    render() {
      var html = ''
      if (this.$data.running) {
        html += '<p style="color:#4ade80">运行中</p>'
      } else {
        html += '<p style="color:#f87171">未运行</p>'
      }
      document.getElementById('app').innerHTML = html

      // 重新绑定事件
      var self = this
      var btn = document.getElementById('btn-toggle')
      if (btn) btn.onclick = function() { self.toggle() }
    },

    async toggle() {
      // 业务逻辑
      this.render()
    }
  },

  mounted() {
    this.render()
  }
}
```

> **注意：innerHTML 降级方案中，每次 render() 后需要重新绑定事件监听器**

---

### 内置API详解

#### 1. `$api.shell(command)` - 执行Shell命令

```javascript
// 基本用法
const result = await this.$api.shell('ls -la')

// 执行多条命令
const result = await this.$api.shell('cd /tmp && ls')

// 获取系统信息
const uname = await this.$api.shell('uname -a')
const uptime = await this.$api.shell('uptime')
const memory = await this.$api.shell('free -h')
```

> ⚠️ **`$api.shell()` 会等待命令执行完毕才返回。如果命令卡住，整个插件界面会无响应。**

**处理长时间命令的策略：**

```javascript
// ❌ 错误：命令可能卡住
await this.$api.shell('/home/root/ShellCrash/start.sh start')

// ✅ 正确：加 timeout + 后台执行
await this.$api.shell('timeout 30 sh /home/root/ShellCrash/start.sh start 2>&1 &')

// ✅ 正确：先超时控制，再清理
await this.$api.shell('timeout 8 sh /home/root/ShellCrash/start.sh stop 2>/dev/null; killall CrashCore 2>/dev/null')
```

**命令超时处理建议：**
| 场景 | 命令模式 |
|------|----------|
| 启动服务 | `timeout 30 sh start.sh start 2>&1 &` |
| 停止服务 | `timeout 8 sh start.sh stop 2>/dev/null; killall xxx` |
| 查询状态 | 直接执行，一般不会卡住 |
| iptables 操作 | 加 `2>/dev/null` 抑制错误输出 |

#### 2. `$api.toast(message, type)` - 显示提示

```javascript
// 成功提示（绿色）
this.$api.toast('操作成功', 'success')

// 错误提示（红色）
this.$api.toast('操作失败', 'error')

// 信息提示（蓝色）
this.$api.toast('正在处理...', 'info')
```

#### 3. `$api.alert(title, message)` - 显示弹窗

```javascript
this.$api.alert('提示', '这是一条消息')
```

#### 4. `$api.confirm(title, message)` - 确认对话框

```javascript
const confirmed = await this.$api.confirm('确认', '是否继续操作？')
if (confirmed) {
  // 用户点击了确定
  await this.$api.shell('rm -rf /tmp/cache')
}
```

#### 5. `$api.runScript(scriptName)` - 执行已上传的脚本

```javascript
// 执行脚本（脚本需先在脚本管理中上传）
const output = await this.$api.runScript('backup.sh')
const result = await this.$api.runScript('cleanup.sh')
```

#### 6. `this.$data` - 访问插件数据

```javascript
// 读取数据
const currentCount = this.$data.count

// 修改数据
this.$data.count++
this.$data.result = 'new value'
```

#### 7. `this.$refresh()` - 刷新UI

```javascript
// 数据修改后刷新界面
this.$data.count++
this.$refresh()
```

---

## 脚本管理

### 功能概述

脚本管理允许你创建和管理Shell脚本，这些脚本可以被插件调用。

### 操作指南

#### 新建脚本
1. 点击 **"脚本"** 按钮打开管理弹窗
2. 点击 **"新建"** 按钮
3. 输入脚本名称（如 `backup.sh`）
4. 编写脚本内容
5. 点击 **"保存"**

#### 编辑脚本
1. 鼠标悬停在脚本项上
2. 点击 **编辑** 图标
3. 修改内容后点击 **"保存"**

#### 导出脚本
- **单个导出**: 点击脚本项的 **下载** 图标
- **批量导出**: 点击顶部 **导出** 图标，生成JSON备份文件

#### 导入脚本
- 点击 **导入** 图标
- 支持 `.sh` 单文件或 `.json` 批量导入

### 脚本示例

#### 系统信息脚本
```bash
#!/bin/bash
echo "=== 系统信息 ==="
echo "主机名: $(hostname)"
echo "内核: $(uname -r)"
echo "运行时间: $(uptime -p)"
echo ""
echo "=== 内存使用 ==="
free -h
echo ""
echo "=== 磁盘使用 ==="
df -h /
```

#### 网络检测脚本
```bash
#!/bin/bash
echo "=== 网络接口 ==="
ip addr show | grep -E "^[0-9]+:|inet "
echo ""
echo "=== 路由表 ==="
ip route
echo ""
echo "=== DNS服务器 ==="
cat /etc/resolv.conf | grep nameserver
```

#### 清理缓存脚本
```bash
#!/bin/bash
echo "清理前:"
df -h /tmp
rm -rf /tmp/cache/*
sync
echo ""
echo "清理后:"
df -h /tmp
echo "清理完成!"
```

---

## API参考

### HTTP接口

#### 插件管理

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/plugins` | 获取插件列表 |
| POST | `/api/plugins` | 上传插件 |
| DELETE | `/api/plugins/:name` | 删除指定插件 |
| DELETE | `/api/plugins/all` | 删除所有插件 |

#### 脚本管理

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/scripts` | 获取脚本列表 |
| POST | `/api/scripts` | 上传脚本 |
| PUT | `/api/scripts/:name` | 更新脚本 |
| DELETE | `/api/scripts/:name` | 删除脚本 |

#### Shell执行

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/shell` | 执行Shell命令 |

### 请求/响应示例

#### 上传插件
```http
POST /api/plugins
Content-Type: application/json

{
  "name": "my_plugin",
  "content": "window.PLUGIN = { name: 'Test', ... }"
}
```

#### 执行Shell
```http
POST /api/shell
Content-Type: application/json

{"command": "ls -la /home"}
```

响应:
```json
{
  "Code": 0,
  "Error": "",
  "Data": "total 4\ndrwxr-xr-x 2 root root 4096 ..."
}
```

---

## 示例插件

### 示例1: 系统监控插件

```javascript
window.PLUGIN = {
  name: '系统监控',
  version: '1.0.0',
  author: 'Admin',
  description: '实时查看系统状态',
  icon: 'fa-chart-line',
  color: 'from-emerald-500 to-teal-500',
  
  template: `
    <div class="space-y-4">
      <div class="grid grid-cols-2 gap-4">
        <div class="p-4 bg-blue-500/10 rounded-xl">
          <p class="text-xs text-blue-400 mb-1">CPU使用率</p>
          <p class="text-2xl font-bold text-blue-500">{{ cpu }}%</p>
        </div>
        <div class="p-4 bg-green-500/10 rounded-xl">
          <p class="text-xs text-green-400 mb-1">内存使用</p>
          <p class="text-2xl font-bold text-green-500">{{ memory }}%</p>
        </div>
      </div>
      <button @click="refresh" class="w-full">刷新数据</button>
      <pre class="text-xs">{{ detail }}</pre>
    </div>
  `,
  
  data() {
    return { cpu: '0', memory: '0', detail: '' }
  },
  
  methods: {
    async refresh() {
      this.$api.toast('正在获取...', 'info')
      
      // 获取CPU使用率
      const cpuResult = await this.$api.shell("top -bn1 | grep 'Cpu(s)' | awk '{print $2}'")
      this.$data.cpu = parseFloat(cpuResult).toFixed(1)
      
      // 获取内存使用率
      const memResult = await this.$api.shell("free | grep Mem | awk '{print $3/$2 * 100}'")
      this.$data.memory = parseFloat(memResult).toFixed(1)
      
      // 获取详细信息
      this.$data.detail = await this.$api.shell('free -h && echo "" && df -h /')
      
      this.$refresh()
      this.$api.toast('刷新完成', 'success')
    }
  },
  
  mounted() {
    this.refresh()
  }
}
```

### 示例2: 网络工具插件

```javascript
window.PLUGIN = {
  name: '网络工具',
  version: '1.0.0',
  author: 'Admin',
  description: 'Ping测试和网络诊断',
  icon: 'fa-wifi',
  color: 'from-blue-500 to-cyan-400',
  
  template: `
    <div class="space-y-4">
      <div class="flex gap-2">
        <input v-model="host" type="text" placeholder="输入IP或域名" class="flex-1" />
        <button @click="ping">Ping</button>
      </div>
      <div class="flex gap-2">
        <button @click="checkDns">DNS查询</button>
        <button @click="showRoutes">路由表</button>
        <button @click="showInterfaces">网卡信息</button>
      </div>
      <pre class="text-xs bg-black/50 p-3 rounded-lg text-green-400 max-h-64 overflow-auto">{{ output }}</pre>
    </div>
  `,
  
  data() {
    return { host: '8.8.8.8', output: '等待操作...' }
  },
  
  methods: {
    async ping() {
      if (!this.$data.host) {
        this.$api.toast('请输入目标地址', 'error')
        return
      }
      this.$data.output = '正在Ping...'
      this.$refresh()
      this.$data.output = await this.$api.shell(`ping -c 4 ${this.$data.host}`)
      this.$refresh()
    },
    
    async checkDns() {
      if (!this.$data.host) return
      this.$data.output = await this.$api.shell(`nslookup ${this.$data.host}`)
      this.$refresh()
    },
    
    async showRoutes() {
      this.$data.output = await this.$api.shell('ip route')
      this.$refresh()
    },
    
    async showInterfaces() {
      this.$data.output = await this.$api.shell('ip addr')
      this.$refresh()
    }
  }
}
```

### 示例3: 脚本执行器插件

```javascript
window.PLUGIN = {
  name: '脚本执行器',
  version: '1.0.0',
  author: 'Admin',
  description: '快速执行已上传的脚本',
  icon: 'fa-terminal',
  color: 'from-amber-500 to-orange-500',
  
  template: `
    <div class="space-y-4">
      <p class="text-sm text-white/60">选择要执行的脚本：</p>
      <div class="flex flex-wrap gap-2">
        <button @click="runBackup">backup.sh</button>
        <button @click="runCleanup">cleanup.sh</button>
        <button @click="runStatus">status.sh</button>
      </div>
      <div class="mt-4">
        <p class="text-xs text-white/40 mb-2">自定义脚本名：</p>
        <div class="flex gap-2">
          <input v-model="scriptName" type="text" placeholder="脚本名.sh" class="flex-1" />
          <button @click="runCustom">执行</button>
        </div>
      </div>
      <pre class="text-xs bg-black/50 p-3 rounded-lg text-green-400 max-h-64 overflow-auto">{{ output }}</pre>
    </div>
  `,
  
  data() {
    return { scriptName: '', output: '等待执行...' }
  },
  
  methods: {
    async runBackup() {
      this.$data.output = '执行 backup.sh...\n'
      this.$refresh()
      this.$data.output += await this.$api.runScript('backup.sh')
      this.$refresh()
    },
    
    async runCleanup() {
      const confirmed = await this.$api.confirm('确认', '确定要执行清理脚本吗？')
      if (!confirmed) return
      this.$data.output = '执行 cleanup.sh...\n'
      this.$refresh()
      this.$data.output += await this.$api.runScript('cleanup.sh')
      this.$refresh()
    },
    
    async runStatus() {
      this.$data.output = '执行 status.sh...\n'
      this.$refresh()
      this.$data.output += await this.$api.runScript('status.sh')
      this.$refresh()
    },
    
    async runCustom() {
      if (!this.$data.scriptName) {
        this.$api.toast('请输入脚本名', 'error')
        return
      }
      this.$data.output = `执行 ${this.$data.scriptName}...\n`
      this.$refresh()
      this.$data.output += await this.$api.runScript(this.$data.scriptName)
      this.$refresh()
    }
  }
}
```

### 示例4: 文件管理器插件

```javascript
window.PLUGIN = {
  name: '文件管理器',
  version: '1.0.0',
  author: 'Admin',
  description: '浏览和管理文件',
  icon: 'fa-folder',
  color: 'from-yellow-500 to-amber-500',
  
  template: `
    <div class="space-y-4">
      <div class="flex gap-2">
        <input v-model="path" type="text" placeholder="路径" class="flex-1" />
        <button @click="browse">浏览</button>
        <button @click="goUp">上级</button>
      </div>
      <div class="flex gap-2 text-xs">
        <button @click="goHome">主目录</button>
        <button @click="goTmp">/tmp</button>
        <button @click="goPlugins">插件目录</button>
      </div>
      <pre class="text-xs bg-black/50 p-3 rounded-lg text-cyan-400 max-h-80 overflow-auto">{{ files }}</pre>
    </div>
  `,
  
  data() {
    return { path: '/home/root', files: '' }
  },
  
  methods: {
    async browse() {
      this.$data.files = await this.$api.shell(`ls -la "${this.$data.path}"`)
      this.$refresh()
    },
    
    goUp() {
      const parts = this.$data.path.split('/').filter(p => p)
      parts.pop()
      this.$data.path = '/' + parts.join('/')
      this.browse()
    },
    
    goHome() {
      this.$data.path = '/home/root'
      this.browse()
    },
    
    goTmp() {
      this.$data.path = '/tmp'
      this.browse()
    },
    
    goPlugins() {
      this.$data.path = '/home/root/6677/Plugins/plugins'
      this.browse()
    }
  },
  
  mounted() {
    this.browse()
  }
}
```

---

## 常见问题

### Q: 插件上传失败？
A: 检查以下几点：
- 文件必须是 `.js` 格式
- 代码必须定义 `window.PLUGIN` 对象
- 文件大小不能超过 100KB

### Q: Shell命令执行没有输出？
A: 可能原因：
- 命令执行时间过长（需要加 timeout）
- 命令语法错误
- 权限不足

### Q: 如何调试插件？
A: 
- 使用 `console.log()` 输出调试信息
- 在浏览器开发者工具中查看控制台
- 使用 `$api.toast()` 显示中间结果

### Q: 脚本执行报错？
A: 检查：
- 脚本第一行是否有 `#!/bin/bash`
- 脚本是否有执行权限
- 脚本路径是否正确

### Q: 如何在插件间共享数据？
A: 目前插件是独立运行的，可以通过：
- 写入临时文件共享
- 使用Shell命令传递

### Q: 模板渲染异常（显示原始表达式或空白）？
A: 参考[模板渲染与兼容性](#模板渲染与兼容性)章节，常见解决方案：
- 不在 `{{ }}` 中使用三元表达式，改为 data 属性
- 用 inline style 替代 Tailwind 类
- 必要时使用 innerHTML 降级方案

### Q: 插件界面卡住无响应？
A: 通常是 `$api.shell()` 调用了会阻塞的命令，解决方法：
- 给命令加 `timeout`：`timeout 10 sh xxx.sh`
- 后台执行加 `&`：`sh xxx.sh &`
- 两者结合：`timeout 30 sh xxx.sh 2>&1 &`

---

## 安全提示

⚠️ **重要安全说明**：

1. Shell命令在服务器端执行，请谨慎使用
2. 不要执行来源不明的插件
3. 避免在插件中硬编码敏感信息
4. 定期备份重要脚本

---

## 修订记录

| 日期 | 版本 | 修订内容 |
|------|------|----------|
| 2024-12-01 | 1.0.0 | 初始版本，包含基础文档结构和示例 |
| 2026-07-30 | 1.1.0 | 新增[模板渲染与兼容性](#模板渲染与兼容性)章节；补充 `{{ }}` 不支持三元表达式、`v-if` 多条件切换、Tailwind 颜色类兼容性等已知问题及解决方案；新增 innerHTML 降级方案；补充 `$api.shell()` 长时间命令阻塞问题及 timeout 处理策略；新增常见问题：模板渲染异常、插件卡住无响应 |
| 2026-07-30 | 1.2.0 | 新增[开发经验总结](#开发经验总结)章节；补充内存信息获取、配置文件存储、方法定义、弹窗实现等实践经验；新增 AI Agent 开发指南 |

---

## 开发经验总结

> 🤖 **本章节专为 AI Agent 开发插件编写，包含实践中发现的重要经验和避坑指南**

### 1. 系统信息获取

#### 内存信息获取（重要）

```javascript
// ❌ 错误：free -m 在某些 BusyBox 系统上返回 KB 而非 MB
const memResult = await this.$api.shell("free -m | grep Mem")

// ✅ 正确：使用 /proc/meminfo 获取准确的内存信息
const meminfo = await this.$api.shell("cat /proc/meminfo")
const totalMatch = meminfo.match(/MemTotal:\s+(\d+)\s+kB/)
const freeMatch = meminfo.match(/MemFree:\s+(\d+)\s+kB/)
const buffersMatch = meminfo.match(/Buffers:\s+(\d+)\s+kB/)
const cachedMatch = meminfo.match(/Cached:\s+(\d+)\s+kB/)

if (totalMatch) {
  const totalKB = parseInt(totalMatch[1])
  const freeKB = freeMatch ? parseInt(freeMatch[1]) : 0
  const buffersKB = buffersMatch ? parseInt(buffersMatch[1]) : 0
  const cachedKB = cachedMatch ? parseInt(cachedMatch[1]) : 0
  const usedKB = totalKB - freeKB - buffersKB - cachedKB
  
  // 转换为 MB
  const totalMB = (totalKB / 1024).toFixed(0)
  const usedMB = (usedKB / 1024).toFixed(0)
  const percent = ((usedKB / totalKB) * 100).toFixed(1)
  
  info.memory_total = totalMB + ' MB'
  info.memory_used = usedMB + ' MB'
  info.memory_percent = percent + '%'
}
```

#### 网络信息获取

```javascript
// IPv4 地址（排除回环地址）
const ipv4 = await this.$api.shell("ip -4 addr show | grep -oP '(?<=inet\\s)\\d+(\\.\\d+){3}' | grep -v '127.0.0.1' | head -1")

// IPv6 地址（排除本地链路地址）
const ipv6 = await this.$api.shell("ip -6 addr show | grep -oP '(?<=inet6\\s)[0-9a-f:]+' | grep -v '::1' | grep -v 'fe80' | head -1")

// MAC 地址
const mac = await this.$api.shell("ip link show | grep -oP '(?<=ether\\s)[0-9a-f:]+' | head -1")
```

### 2. 配置文件存储

#### 使用 JSON 格式（推荐）

```javascript
// ❌ 错误：使用 shell 脚本存储配置，解析复杂且易出错
const configContent = `#!/bin/sh
WEBHOOK_URL="${url}"
BODY='${body}'`
await this.$api.shell(`echo '${configContent}' > config.sh`)

// ✅ 正确：使用 JSON 格式，简单可靠
const config = {
  webhookUrl: this.$data.webhookUrl,
  headers: this.$data.headers,
  bodyTemplate: this.$data.bodyTemplate,
  autoSend: this.$data.autoSend
}
const configJson = JSON.stringify(config, null, 2)
await this.$api.shell(`cat > /path/to/config.json << 'EOF'\n${configJson}\nEOF`)
```

#### 加载配置后同步 UI 状态

```javascript
async loadConfig() {
  const configContent = await this.$api.shell('cat /path/to/config.json')
  const config = JSON.parse(configContent)
  
  // 加载配置值
  this.$data.webhookUrl = config.webhookUrl || ''
  this.$data.autoSend = config.autoSend !== undefined ? config.autoSend : true
  
  // ✅ 重要：同步更新 UI 状态变量
  this.$data.autoSendBtnText = this.$data.autoSend ? '已开启' : '已关闭'
  this.$data.autoSendBtnColor = this.$data.autoSend ? '#10b981' : '#374151'
  
  this.$refresh()
}
```

### 3. 方法定义与调用

#### 问题：方法调用失败

```javascript
// ❌ 可能失败：某些环境下 async 方法调用会报错
methods: {
  async collectSystemInfo() { /* ... */ },
  async sendWebhook() {
    const info = await this.collectSystemInfo() // 报错：this.collectSystemInfo is not a function
  }
}

// ✅ 解决方案：将方法调用内联化
methods: {
  async sendWebhook() {
    // 直接内联系统信息收集代码
    const info = {}
    try {
      info.hostname = (await this.$api.shell('hostname')).trim()
    } catch (e) {
      info.hostname = 'unknown'
    }
    // ... 其他信息收集
  }
}
```

#### 最佳实践

- 将公共逻辑内联到调用方法中
- 避免在方法间相互调用（特别是 async 方法）
- 如果必须复用代码，考虑使用独立函数而非方法

### 4. 模板语法限制

#### 已确认的限制

```html
<!-- ❌ 不支持：三元运算符 -->
{{ condition ? 'A' : 'B' }}

<!-- ❌ 不支持：事件修饰符 -->
<div @click.stop="handler">

<!-- ❌ 不支持：复杂表达式 -->
{{ items.length > 0 ? '有数据' : '无数据' }}

<!-- ✅ 正确：使用数据属性 -->
{{ statusText }}
{{ btnText }}
```

#### 按钮状态管理示例

```javascript
// 数据定义
data() {
  return {
    sending: false,
    btnText: '立即发送',
    btnColor: '#7c3aed'
  }
},

// 状态更新方法
methods: {
  async sendWebhook() {
    // 开始发送
    this.$data.sending = true
    this.$data.btnText = '发送中...'
    this.$data.btnColor = '#475569'
    this.$refresh()
    
    try {
      // 发送逻辑
    } finally {
      // 恢复状态
      this.$data.sending = false
      this.$data.btnText = '立即发送'
      this.$data.btnColor = '#7c3aed'
      this.$refresh()
    }
  }
}
```

### 5. 弹窗与对话框

#### 使用内置 API（推荐）

```javascript
// ✅ 推荐：使用 $api.alert 显示信息
this.$api.alert('标题', '内容文本')

// ✅ 推荐：使用 $api.confirm 进行确认
const confirmed = await this.$api.confirm('确认', '是否继续？')
```

#### 自定义弹窗注意事项

```html
<!-- ⚠️ 注意：自定义弹窗可能无法关闭 -->
<!-- 问题原因：@click.stop 等修饰符不被支持 -->

<!-- ✅ 解决方案：使用 $api.alert 替代 -->
```

### 6. Shell 命令执行

#### 命令转义

```javascript
// ❌ 错误：直接拼接可能导致转义问题
const body = '{"key": "value"}'
await this.$api.shell(`echo '${body}' > file.json')

// ✅ 正确：使用 heredoc 语法
await this.$api.shell(`cat > file.json << 'EOF'\n${body}\nEOF`)
```

#### 长时间命令处理

```javascript
// ❌ 错误：命令可能卡住
await this.$api.shell('/path/to/script.sh')

// ✅ 正确：添加超时和后台执行
await this.$api.shell('timeout 30 sh /path/to/script.sh 2>&1 &')
```

### 7. 开发流程建议

1. **先测试基础功能**：确保 `$api.shell()` 能正常执行
2. **逐步添加 UI**：先用简单按钮测试，再添加复杂交互
3. **避免复杂语法**：使用数据属性替代模板表达式
4. **使用内置弹窗**：`$api.alert` 和 `$api.confirm` 更可靠
5. **配置持久化**：使用 JSON 格式存储配置
6. **状态同步**：加载配置后更新所有 UI 状态变量

### 8. 调试技巧

```javascript
// 使用 toast 显示调试信息
this.$api.toast('变量值: ' + value, 'info')

// 使用 console.log（需要打开浏览器开发者工具）
console.log('调试信息:', data)

// 捕获并显示错误
try {
  await someOperation()
} catch (error) {
  this.$api.toast('操作失败: ' + error.message, 'error')
}
```
