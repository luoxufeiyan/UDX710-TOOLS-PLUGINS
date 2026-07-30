/**
 * 极简内网测速 - 测试上传、下载速度和ping
 * @version 1.0.0
 * @author Jules
 */
window.PLUGIN = {
  name: '极简内网测速',
  version: '1.0.0',
  author: 'Jules',
  description: '极简测试局域网内的上传、下载速度和Ping',
  icon: 'tachometer-alt',
  color: 'from-blue-500 to-indigo-500',
  
  template: `
    <div class="space-y-4">
      <plugin-card title="测速状态" icon="network-wired" :loading="loading">
        <div class="space-y-2">
          <plugin-status label="Ping 延迟" :value="ping" unit="ms" :status="pingStatus" />
          <plugin-status label="下载速度" :value="downloadSpeed" unit="Mbps" :status="downloadStatus" />
          <plugin-status label="上传速度" :value="uploadSpeed" unit="Mbps" :status="uploadStatus" />
        </div>
      </plugin-card>
      
      <div class="flex flex-wrap gap-2">
        <plugin-btn type="primary" @click="startTest" :loading="loading" :disabled="loading" icon="play">
          {{ loading ? '测速中...' : '开始测速' }}
        </plugin-btn>
      </div>

      <div class="text-center text-sm text-slate-500 dark:text-white/50">
        {{ message }}
      </div>
    </div>
  `,
  
  data() {
    return {
      loading: false,
      message: '点击开始按钮进行测速',
      ping: '-',
      downloadSpeed: '-',
      uploadSpeed: '-',
      serverPort: 8989
    }
  },
  
  computed: {
    pingStatus() {
      if (this.ping === '-') return 'default'
      if (parseFloat(this.ping) < 10) return 'success'
      if (parseFloat(this.ping) < 50) return 'warning'
      return 'error'
    },
    downloadStatus() {
      if (this.downloadSpeed === '-') return 'default'
      return 'success'
    },
    uploadStatus() {
      if (this.uploadSpeed === '-') return 'default'
      return 'success'
    }
  },
  
  methods: {
    async setupBackend() {
      try {
        this.$data.message = '正在初始化后端服务...'
        this.$refresh()
        
        // 检查进程是否已运行
        const checkCmd = 'pgrep -f speedtest-go'
        try {
          await this.$api.shell(checkCmd)
          return true // 已经运行
        } catch (e) {
          // 未运行，继续启动
        }

        // 使用 /tmp 挂载为 tmpfs (内存)
        // 下载适用于 arm64 的二进制文件
        const script = `
          cd /tmp
          if [ ! -f "speedtest-go" ]; then
            wget -qO speedtest.tar.gz https://github.com/librespeed/speedtest-go/releases/download/v1.1.6/speedtest-go_1.1.6_linux_arm64.tar.gz
            tar -xzf speedtest.tar.gz
            chmod +x speedtest-go
            rm speedtest.tar.gz
          fi
          nohup ./speedtest-go > /dev/null 2>&1 &
        `
        
        // 注意：由于无法在前端长连接等待服务启动，我们执行脚本后稍作延迟
        await this.$api.shell(script)
        
        // 等待服务启动
        await new Promise(resolve => setTimeout(resolve, 2000))
        return true
      } catch (error) {
        console.error('Setup failed:', error)
        this.$api.toast('后端服务启动失败', 'error')
        return false
      }
    },
    
    async startTest() {
      if (this.$data.loading) return
      
      this.$data.loading = true
      this.$data.ping = '-'
      this.$data.downloadSpeed = '-'
      this.$data.uploadSpeed = '-'
      this.$refresh()
      
      const ready = await this.setupBackend()
      if (!ready) {
        this.$data.loading = false
        this.$data.message = '测速服务初始化失败'
        this.$refresh()
        return
      }

      const serverUrl = window.location.hostname
      const baseUrl = `http://${serverUrl}:${this.$data.serverPort}`
      
      try {
        // 1. 测试 Ping
        this.$data.message = '正在测试 Ping...'
        this.$refresh()
        await this.testPing(baseUrl)
        
        // 2. 测试下载
        this.$data.message = '正在测试下载速度...'
        this.$refresh()
        await this.testDownload(baseUrl)
        
        // 3. 测试上传
        this.$data.message = '正在测试上传速度...'
        this.$refresh()
        await this.testUpload(baseUrl)
        
        this.$data.message = '测速完成'
        this.$api.toast('测速完成', 'success')
      } catch (error) {
        console.error('Test failed:', error)
        this.$data.message = '测速出现异常'
        this.$api.toast('测速异常: ' + error.message, 'error')
      } finally {
        this.$data.loading = false
        this.$refresh()
      }
    },
    
    async testPing(baseUrl) {
      return new Promise((resolve, reject) => {
        let pings = []
        let count = 0
        const totalPings = 5
        
        const doPing = () => {
          const start = performance.now()
          const xhr = new XMLHttpRequest()
          // 使用 empty.php 获取空响应以测试延迟
          xhr.open('GET', `${baseUrl}/empty.php?r=${Math.random()}`, true)
          
          xhr.onload = () => {
            const time = performance.now() - start
            pings.push(time)
            
            count++
            if (count < totalPings) {
              doPing()
            } else {
              // 取平均值
              const avgPing = pings.reduce((a, b) => a + b, 0) / pings.length
              this.$data.ping = avgPing.toFixed(2)
              this.$refresh()
              resolve()
            }
          }
          
          xhr.onerror = () => reject(new Error('Ping failed'))
          xhr.timeout = 5000
          xhr.ontimeout = () => reject(new Error('Ping timeout'))
          xhr.send()
        }
        
        doPing()
      })
    },
    
    async testDownload(baseUrl) {
      return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest()
        // 获取20MB的随机数据块用于测试
        xhr.open('GET', `${baseUrl}/garbage.php?ckSize=20`, true)
        xhr.responseType = 'arraybuffer'
        
        const startTime = performance.now()
        let loaded = 0
        
        xhr.onprogress = (event) => {
          if (event.lengthComputable) {
            loaded = event.loaded
            const duration = (performance.now() - startTime) / 1000 // 秒
            if (duration > 0) {
              const speedBps = loaded / duration // 字节/秒
              const speedMbps = (speedBps * 8) / (1024 * 1024)
              this.$data.downloadSpeed = speedMbps.toFixed(2)
              this.$refresh()
            }
          }
        }
        
        xhr.onload = () => {
          const duration = (performance.now() - startTime) / 1000
          const speedBps = loaded / duration
          const speedMbps = (speedBps * 8) / (1024 * 1024)
          this.$data.downloadSpeed = speedMbps.toFixed(2)
          this.$refresh()
          resolve()
        }
        
        xhr.onerror = () => reject(new Error('Download test failed'))
        xhr.send()
      })
    },
    
    async testUpload(baseUrl) {
      return new Promise((resolve, reject) => {
        // 生成 10MB 的数据块
        const dataSize = 10 * 1024 * 1024
        const data = new Uint8Array(dataSize)
        // 简单填充以避免全零数据可能被压缩导致测速不准，不使用 getRandomValues 避免限制
        for (let i = 0; i < dataSize; i += 4096) {
           data[i] = Math.floor(Math.random() * 256)
        }
        
        const xhr = new XMLHttpRequest()
        xhr.open('POST', `${baseUrl}/empty.php`, true)
        
        const startTime = performance.now()
        let uploaded = 0
        
        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable) {
            uploaded = event.loaded
            const duration = (performance.now() - startTime) / 1000
            if (duration > 0) {
              const speedBps = uploaded / duration
              const speedMbps = (speedBps * 8) / (1024 * 1024)
              this.$data.uploadSpeed = speedMbps.toFixed(2)
              this.$refresh()
            }
          }
        }
        
        xhr.onload = () => {
          const duration = (performance.now() - startTime) / 1000
          const speedBps = uploaded / duration
          const speedMbps = (speedBps * 8) / (1024 * 1024)
          this.$data.uploadSpeed = speedMbps.toFixed(2)
          this.$refresh()
          resolve()
        }
        
        xhr.onerror = () => reject(new Error('Upload test failed'))
        // 跨域情况不一定支持 upload progress，但这里同局域网同一IP，只是不同端口。
        xhr.send(data.buffer)
      })
    }
  },
  
  mounted() {
    console.log('测速插件已加载')
  },

  destroyed() {
    // 关闭插件时清理后端服务以节省资源
    try {
      this.$api.shell('pkill -f speedtest-go').catch(() => {})
    } catch(e) {}
    console.log('测速插件已关闭')
  }
}
