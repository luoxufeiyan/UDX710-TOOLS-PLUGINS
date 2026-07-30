window.PLUGIN = {
  name: 'Webhook通知',
  version: '1.0.0',
  author: 'OpenCode',
  description: '设备启动时通过Webhook发送系统信息',
  icon: 'fa-bell',
  color: 'from-purple-500 to-pink-500',

  template: `
    <div class="p-4 space-y-4">
      <div class="rounded-xl p-4" style="background:#1e293b">
        <h3 class="text-lg font-bold text-white mb-3">Webhook配置</h3>
        
        <div class="space-y-3">
          <div>
            <label class="block text-sm text-slate-400 mb-1">Webhook URL</label>
            <input v-model="webhookUrl" type="text" placeholder="https://example.com/webhook" 
                   class="w-full px-3 py-2 rounded-lg text-sm" style="background:#0f172a;color:white;border:1px solid #334155">
          </div>
          
          <div>
            <label class="block text-sm text-slate-400 mb-1">自定义请求头（每行一个，格式：Header-Name: value）</label>
            <textarea v-model="headers" rows="3" placeholder="X-Gotify-Key: your-key&#10;Authorization: Bearer token" 
                      class="w-full px-3 py-2 rounded-lg text-sm" style="background:#0f172a;color:white;border:1px solid #334155"></textarea>
          </div>
          
          <div>
            <label class="block text-sm text-slate-400 mb-1">请求体模板（JSON）</label>
            <textarea v-model="bodyTemplate" rows="8" class="w-full px-3 py-2 rounded-lg text-sm font-mono" 
                      style="background:#0f172a;color:white;border:1px solid #334155"></textarea>
          </div>
          
          <div class="flex items-center justify-between p-3 rounded-lg" style="background:#0f172a">
            <div>
              <p class="text-sm text-white">插件打开时自动发送</p>
              <p class="text-xs text-slate-500 mt-1">每次打开插件时自动发送通知</p>
            </div>
            <button @click="toggleAutoSend" class="px-3 py-1 rounded text-sm font-medium" 
                    :style="{background: autoSendBtnColor, color: 'white'}">
              {{ autoSendBtnText }}
            </button>
          </div>
        </div>
      </div>
      
      <div class="flex gap-3">
        <button @click="sendWebhook" :disabled="sending" 
                class="flex-1 rounded-xl py-3 text-white font-semibold" 
                :style="{background: btnColor}">
          {{ btnText }}
        </button>
        <button @click="preview" class="rounded-xl px-5 py-3 text-white font-semibold" style="background:#334155">
          预览
        </button>
      </div>
      
      <div class="flex gap-3">
        <button @click="loadConfig" class="flex-1 rounded-xl py-3 text-white font-semibold" style="background:#0ea5e9">
          加载配置
        </button>
        <button @click="saveConfig" class="flex-1 rounded-xl py-3 text-white font-semibold" style="background:#10b981">
          保存配置
        </button>
      </div>
      
      <div v-if="lastResult" class="rounded-xl p-4" style="background:#0f172a">
        <p class="text-xs text-slate-400 mb-2">上次发送结果：</p>
        <pre class="text-xs whitespace-pre-wrap" :style="{color: lastSuccess ? '#4ade80' : '#f87171'}">{{ lastResult }}</pre>
      </div>
      
      <div class="border-t border-slate-700 pt-4 mt-4">
        <p class="text-sm text-slate-400 mb-3">可用变量</p>
        <div class="rounded-xl overflow-hidden" style="background:#0f172a">
          <table class="w-full text-xs">
            <tr class="border-b border-slate-800">
              <td class="px-3 py-2 text-cyan-400 font-mono">#{hostname}</td>
              <td class="px-3 py-2 text-slate-400">主机名</td>
            </tr>
            <tr class="border-b border-slate-800">
              <td class="px-3 py-2 text-cyan-400 font-mono">#{ipv4}</td>
              <td class="px-3 py-2 text-slate-400">IPv4地址</td>
            </tr>
            <tr class="border-b border-slate-800">
              <td class="px-3 py-2 text-cyan-400 font-mono">#{ipv6}</td>
              <td class="px-3 py-2 text-slate-400">IPv6地址</td>
            </tr>
            <tr class="border-b border-slate-800">
              <td class="px-3 py-2 text-cyan-400 font-mono">#{mac}</td>
              <td class="px-3 py-2 text-slate-400">MAC地址</td>
            </tr>
            <tr class="border-b border-slate-800">
              <td class="px-3 py-2 text-cyan-400 font-mono">#{memory_used}</td>
              <td class="px-3 py-2 text-slate-400">已用内存</td>
            </tr>
            <tr class="border-b border-slate-800">
              <td class="px-3 py-2 text-cyan-400 font-mono">#{memory_total}</td>
              <td class="px-3 py-2 text-slate-400">总内存</td>
            </tr>
            <tr class="border-b border-slate-800">
              <td class="px-3 py-2 text-cyan-400 font-mono">#{memory_percent}</td>
              <td class="px-3 py-2 text-slate-400">内存使用率</td>
            </tr>
            <tr class="border-b border-slate-800">
              <td class="px-3 py-2 text-cyan-400 font-mono">#{uptime}</td>
              <td class="px-3 py-2 text-slate-400">运行时间</td>
            </tr>
            <tr class="border-b border-slate-800">
              <td class="px-3 py-2 text-cyan-400 font-mono">#{kernel}</td>
              <td class="px-3 py-2 text-slate-400">内核版本</td>
            </tr>
            <tr class="border-b border-slate-800">
              <td class="px-3 py-2 text-cyan-400 font-mono">#{time}</td>
              <td class="px-3 py-2 text-slate-400">当前时间</td>
            </tr>
            <tr class="border-b border-slate-800">
              <td class="px-3 py-2 text-cyan-400 font-mono">#{link}</td>
              <td class="px-3 py-2 text-slate-400">设备链接</td>
            </tr>
            <tr>
              <td class="px-3 py-2 text-cyan-400 font-mono">#{device}</td>
              <td class="px-3 py-2 text-slate-400">设备型号</td>
            </tr>
          </table>
        </div>
      </div>
    </div>
  `,

  data() {
    return {
      webhookUrl: '',
      headers: '',
      bodyTemplate: JSON.stringify({
        title: "设备启动通知",
        message: "设备 #{hostname} 已启动\nIPv4: #{ipv4}\nIPv6: #{ipv6}\n内存: #{memory_used}/#{memory_total} (#{memory_percent})\n时间: #{time}",
        priority: 5
      }, null, 2),
      autoSend: true,
      sending: false,
      lastResult: '',
      lastSuccess: false,
      btnText: '立即发送',
      btnColor: '#7c3aed',
      autoSendBtnText: '已开启',
      autoSendBtnColor: '#10b981'
    }
  },

  methods: {
    toggleAutoSend() {
      this.$data.autoSend = !this.$data.autoSend
      this.$data.autoSendBtnText = this.$data.autoSend ? '已开启' : '已关闭'
      this.$data.autoSendBtnColor = this.$data.autoSend ? '#10b981' : '#374151'
      this.$refresh()
    },
    
    async sendWebhook() {
      if (!this.$data.webhookUrl) {
        this.$api.toast('请输入Webhook URL', 'error')
        return
      }
      
      this.$data.sending = true
      this.$data.lastResult = ''
      this.$data.btnText = '发送中...'
      this.$data.btnColor = '#475569'
      this.$refresh()
      
      try {
        // 收集系统信息
        const info = {}
        
        try {
          info.hostname = (await this.$api.shell('hostname')).trim()
        } catch (e) {
          info.hostname = 'unknown'
        }
        
        try {
          const ipv4Result = await this.$api.shell("ip -4 addr show | grep -oP '(?<=inet\\s)\\d+(\\.\\d+){3}' | grep -v '127.0.0.1' | head -1")
          info.ipv4 = ipv4Result.trim() || 'N/A'
        } catch (e) {
          info.ipv4 = 'N/A'
        }
        
        try {
          const ipv6Result = await this.$api.shell("ip -6 addr show | grep -oP '(?<=inet6\\s)[0-9a-f:]+' | grep -v '::1' | grep -v 'fe80' | head -1")
          info.ipv6 = ipv6Result.trim() || 'N/A'
        } catch (e) {
          info.ipv6 = 'N/A'
        }
        
        try {
          const macResult = await this.$api.shell("ip link show | grep -oP '(?<=ether\\s)[0-9a-f:]+' | head -1")
          info.mac = macResult.trim() || 'N/A'
        } catch (e) {
          info.mac = 'N/A'
        }
        
        try {
          // 使用/proc/meminfo获取内存信息，更可靠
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
            
            // 转换为MB
            const totalMB = (totalKB / 1024).toFixed(0)
            const usedMB = (usedKB / 1024).toFixed(0)
            const percent = ((usedKB / totalKB) * 100).toFixed(1)
            
            info.memory_total = totalMB + ' MB'
            info.memory_used = usedMB + ' MB'
            info.memory_percent = percent + '%'
          } else {
            info.memory_total = 'N/A'
            info.memory_used = 'N/A'
            info.memory_percent = 'N/A'
          }
        } catch (e) {
          info.memory_total = 'N/A'
          info.memory_used = 'N/A'
          info.memory_percent = 'N/A'
        }
        
        try {
          info.uptime = (await this.$api.shell('uptime -p')).trim()
        } catch (e) {
          info.uptime = 'N/A'
        }
        
        try {
          info.kernel = (await this.$api.shell('uname -r')).trim()
        } catch (e) {
          info.kernel = 'N/A'
        }
        
        try {
          info.device = (await this.$api.shell("cat /proc/device-tree/model 2>/dev/null || echo 'Unknown'")).trim()
        } catch (e) {
          info.device = 'Unknown'
        }
        
        info.time = new Date().toLocaleString('zh-CN', { 
          year: 'numeric', month: '2-digit', day: '2-digit',
          hour: '2-digit', minute: '2-digit', second: '2-digit',
          hour12: false 
        })
        
        info.link = `http://${info.hostname}`
        
        // 替换变量
        let body = this.$data.bodyTemplate
        for (const [key, value] of Object.entries(info)) {
          body = body.replace(new RegExp(`#{${key}}`, 'g'), value)
        }
        
        // 构建curl命令
        let curlCmd = `curl -s -X POST "${this.$data.webhookUrl}"`
        curlCmd += ` -H "Content-Type: application/json"`
        
        // 添加自定义请求头
        if (this.$data.headers.trim()) {
          const headerLines = this.$data.headers.split('\n').filter(line => line.trim())
          for (const header of headerLines) {
            const colonIndex = header.indexOf(':')
            if (colonIndex > 0) {
              const name = header.substring(0, colonIndex).trim()
              const value = header.substring(colonIndex + 1).trim()
              curlCmd += ` -H "${name}: ${value}"`
            }
          }
        }
        
        // 添加请求体 - 使用printf安全转义
        const escapedBody = body.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\t/g, '\\t')
        curlCmd += ` -d "$(printf '%s' "${escapedBody}")"`
        
        // 执行curl命令
        const result = await this.$api.shell(curlCmd)
        
        this.$data.lastResult = `发送成功！\n响应: ${result}`
        this.$data.lastSuccess = true
        this.$api.toast('Webhook发送成功', 'success')
      } catch (error) {
        this.$data.lastResult = `发送失败: ${error.message || error}`
        this.$data.lastSuccess = false
        this.$api.toast('Webhook发送失败', 'error')
      } finally {
        this.$data.sending = false
        this.$data.btnText = '立即发送'
        this.$data.btnColor = '#7c3aed'
        this.$refresh()
      }
    },
    
    async preview() {
      try {
        // 收集系统信息
        const info = {}
        
        try {
          info.hostname = (await this.$api.shell('hostname')).trim()
        } catch (e) {
          info.hostname = 'unknown'
        }
        
        try {
          const ipv4Result = await this.$api.shell("ip -4 addr show | grep -oP '(?<=inet\\s)\\d+(\\.\\d+){3}' | grep -v '127.0.0.1' | head -1")
          info.ipv4 = ipv4Result.trim() || 'N/A'
        } catch (e) {
          info.ipv4 = 'N/A'
        }
        
        try {
          const ipv6Result = await this.$api.shell("ip -6 addr show | grep -oP '(?<=inet6\\s)[0-9a-f:]+' | grep -v '::1' | grep -v 'fe80' | head -1")
          info.ipv6 = ipv6Result.trim() || 'N/A'
        } catch (e) {
          info.ipv6 = 'N/A'
        }
        
        try {
          const macResult = await this.$api.shell("ip link show | grep -oP '(?<=ether\\s)[0-9a-f:]+' | head -1")
          info.mac = macResult.trim() || 'N/A'
        } catch (e) {
          info.mac = 'N/A'
        }
        
        try {
          // 使用/proc/meminfo获取内存信息，更可靠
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
            
            // 转换为MB
            const totalMB = (totalKB / 1024).toFixed(0)
            const usedMB = (usedKB / 1024).toFixed(0)
            const percent = ((usedKB / totalKB) * 100).toFixed(1)
            
            info.memory_total = totalMB + ' MB'
            info.memory_used = usedMB + ' MB'
            info.memory_percent = percent + '%'
          } else {
            info.memory_total = 'N/A'
            info.memory_used = 'N/A'
            info.memory_percent = 'N/A'
          }
        } catch (e) {
          info.memory_total = 'N/A'
          info.memory_used = 'N/A'
          info.memory_percent = 'N/A'
        }
        
        try {
          info.uptime = (await this.$api.shell('uptime -p')).trim()
        } catch (e) {
          info.uptime = 'N/A'
        }
        
        try {
          info.kernel = (await this.$api.shell('uname -r')).trim()
        } catch (e) {
          info.kernel = 'N/A'
        }
        
        try {
          info.device = (await this.$api.shell("cat /proc/device-tree/model 2>/dev/null || echo 'Unknown'")).trim()
        } catch (e) {
          info.device = 'Unknown'
        }
        
        info.time = new Date().toLocaleString('zh-CN', { 
          year: 'numeric', month: '2-digit', day: '2-digit',
          hour: '2-digit', minute: '2-digit', second: '2-digit',
          hour12: false 
        })
        
        info.link = `http://${info.hostname}`
        
        // 替换变量
        let previewBody = this.$data.bodyTemplate
        for (const [key, value] of Object.entries(info)) {
          previewBody = previewBody.replace(new RegExp(`#{${key}}`, 'g'), value)
        }
        
        // 格式化显示
        let previewText = `URL: ${this.$data.webhookUrl}\n\n`
        previewText += `请求头:\n`
        if (this.$data.headers.trim()) {
          previewText += this.$data.headers + '\n'
        } else {
          previewText += '(无自定义请求头)\n'
        }
        previewText += `\n请求体:\n`
        try {
          previewText += JSON.stringify(JSON.parse(previewBody), null, 2)
        } catch (e) {
          previewText += previewBody
        }
        
        this.$api.alert('预览', previewText)
      } catch (error) {
        this.$api.toast('预览失败: ' + error, 'error')
      }
    },
    
    async loadConfig() {
      try {
        const configPath = '/home/root/6677/Plugins/plugins/webhook_config.json'
        const configExists = await this.$api.shell(`test -f ${configPath} && echo "exists" || echo "not exists"`)
        
        if (configExists.trim() === 'exists') {
          const configContent = await this.$api.shell(`cat ${configPath}`)
          
          try {
            const config = JSON.parse(configContent)
            this.$data.webhookUrl = config.webhookUrl || ''
            this.$data.headers = config.headers || ''
            this.$data.bodyTemplate = config.bodyTemplate || this.$data.bodyTemplate
            this.$data.autoSend = config.autoSend !== undefined ? config.autoSend : true
            this.$data.autoSendBtnText = this.$data.autoSend ? '已开启' : '已关闭'
            this.$data.autoSendBtnColor = this.$data.autoSend ? '#10b981' : '#374151'
            this.$refresh()
            console.log('配置已加载')
          } catch (e) {
            console.error('解析配置文件失败:', e)
          }
        }
      } catch (error) {
        console.error('加载配置失败:', error)
      }
    },
    
    async saveConfig() {
      try {
        const configPath = '/home/root/6677/Plugins/plugins/webhook_config.json'
        
        const config = {
          webhookUrl: this.$data.webhookUrl,
          headers: this.$data.headers,
          bodyTemplate: this.$data.bodyTemplate,
          autoSend: this.$data.autoSend
        }
        
        const configJson = JSON.stringify(config, null, 2)
        
        // 写入配置文件
        await this.$api.shell(`cat > ${configPath} << 'EOF'\n${configJson}\nEOF`)
        
        this.$api.toast('配置已保存', 'success')
      } catch (error) {
        this.$api.toast('保存配置失败: ' + error, 'error')
      }
    }
  },

  async mounted() {
    console.log('Webhook通知插件已加载')
    
    // 加载配置
    await this.loadConfig()
    
    // 如果设置了自动发送，则在启动时发送
    if (this.$data.autoSend && this.$data.webhookUrl) {
      // 延迟几秒，确保系统完全启动
      setTimeout(() => {
        this.sendWebhook()
      }, 5000)
    }
  }
}