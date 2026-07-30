/**
 * 极简内网测速
 * @version 6.4.0
 */
window.PLUGIN = {
  name: '极简内网测速',
  version: '6.4.0',
  author: 'Optimized',
  description: '测试浏览器到设备的局域网速度',
  icon: 'tachometer-alt',
  color: 'from-blue-500 to-indigo-500',
  
  template: `
    <div style="padding:16px;font-family:system-ui,-apple-system,sans-serif;">
      <div style="text-align:center;margin-bottom:20px;">
        <h2 style="color:#e2e8f0;font-size:18px;margin:0 0 8px 0;">内网测速</h2>
        <p style="color:#94a3b8;font-size:13px;margin:0;">{{ message }}</p>
      </div>
      <div style="background:#1e293b;border-radius:12px;padding:16px;margin-bottom:16px;">
        <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 0;border-bottom:1px solid #334155;">
          <span style="color:#94a3b8;font-size:14px;">Ping 延迟</span>
          <span style="color:#94a3b8;font-size:20px;font-weight:bold;">{{ ping }} <span style="font-size:12px;color:#64748b;">ms</span></span>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 0;border-bottom:1px solid #334155;">
          <span style="color:#94a3b8;font-size:14px;">下载速度</span>
          <span style="color:#22d3ee;font-size:20px;font-weight:bold;">{{ downloadSpeed }} <span style="font-size:12px;color:#64748b;">Mbps</span></span>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 0;">
          <span style="color:#94a3b8;font-size:14px;">上传速度</span>
          <span style="color:#4ade80;font-size:20px;font-weight:bold;">{{ uploadSpeed }} <span style="font-size:12px;color:#64748b;">Mbps</span></span>
        </div>
      </div>
      <button @click="doTest" style="width:100%;padding:14px;border:none;border-radius:8px;color:white;font-size:16px;font-weight:600;cursor:pointer;background:#3b82f6;">{{ btnText }}</button>
    </div>
  `,
  
  data() {
    return {
      loading: false,
      message: '点击开始按钮进行测速',
      ping: '-',
      downloadSpeed: '-',
      uploadSpeed: '-',
      btnText: '开始测速'
    }
  },
  
  methods: {
    doTest() {
      var self = this
      if (self.$data.loading) return
      
      self.$data.loading = true
      self.$data.btnText = '测速中...'
      self.$data.ping = '-'
      self.$data.downloadSpeed = '-'
      self.$data.uploadSpeed = '-'
      self.$refresh()
      
      var pingResults = []
      var pingCount = 10
      var pingDone = 0
      
      self.$data.message = '正在测试 Ping...'
      self.$refresh()
      
      function doOnePing() {
        var start = performance.now()
        self.$api.shell('echo 1').then(function() {
          var elapsed = performance.now() - start
          console.log('[SpeedTest] Ping #' + pingDone + ': ' + elapsed.toFixed(1) + 'ms')
          pingResults.push(elapsed)
          pingDone++
          if (pingDone < pingCount) {
            doOnePing()
          } else {
            finishPing()
          }
        }).catch(function() {
          pingDone++
          if (pingDone < pingCount) {
            doOnePing()
          } else {
            finishPing()
          }
        })
      }
      
      function finishPing() {
        if (pingResults.length > 0) {
          var sum = 0
          for (var i = 0; i < pingResults.length; i++) sum += pingResults[i]
          self.$data.ping = (sum / pingResults.length).toFixed(1)
        } else {
          self.$data.ping = '0'
        }
        console.log('[SpeedTest] Ping done, avg: ' + self.$data.ping + 'ms')
        self.$refresh()
        doDownloadTest()
      }
      
      function doDownloadTest() {
        console.log('[SpeedTest] Starting download test...')
        self.$data.message = '正在测试下载速度...'
        self.$refresh()
        
        // 生成1MB测试文件（十六进制约3MB）
        self.$api.shell('head -c 1048576 /dev/urandom | od -An -tx1 > /tmp/speedtest_dl.txt && wc -c /tmp/speedtest_dl.txt').then(function(r) {
          console.log('[SpeedTest] File created:', r)
          
          var totalBytes = 0
          var chunkSize = 16000  // 每次16KB
          var totalChunks = 20   // 20次 = 320KB
          var done = 0
          var start = performance.now()
          
          function readChunk() {
            if (done >= totalChunks) {
              finishDownload()
              return
            }
            
            var offset = done * chunkSize
            self.$api.shell('tail -c +' + (offset + 1) + ' /tmp/speedtest_dl.txt | head -c ' + chunkSize).then(function(result) {
              var size = result ? result.length : 0
              if (result && result.indexOf('命令执行失败') >= 0) {
                size = 0
              }
              totalBytes += size
              done++
              console.log('[SpeedTest] Download chunk ' + done + '/' + totalChunks + ', size=' + size + ', total=' + totalBytes)
              readChunk()
            }).catch(function(e) {
              console.error('[SpeedTest] Download chunk error:', e)
              done++
              readChunk()
            })
          }
          
          function finishDownload() {
            var duration = (performance.now() - start) / 1000
            console.log('[SpeedTest] Download done: ' + totalBytes + ' bytes in ' + duration.toFixed(3) + 's')
            
            if (totalBytes > 0 && duration > 0) {
              var speedMbps = (totalBytes * 8) / (duration * 1024 * 1024)
              self.$data.downloadSpeed = speedMbps.toFixed(1)
              console.log('[SpeedTest] Download speed: ' + speedMbps.toFixed(2) + ' Mbps')
            } else {
              self.$data.downloadSpeed = '0'
            }
            self.$refresh()
            
            self.$api.shell('rm -f /tmp/speedtest_dl.txt')
            
            setTimeout(function() {
              doUploadTest()
            }, 500)
          }
          
          readChunk()
        }).catch(function(e) {
          console.error('[SpeedTest] File creation error:', e)
          self.$data.downloadSpeed = '0'
          self.$refresh()
          doUploadTest()
        })
      }
      
      function doUploadTest() {
        console.log('[SpeedTest] Starting upload test...')
        self.$data.message = '正在测试上传速度...'
        self.$refresh()
        
        var rounds = 20
        var done = 0
        var totalBytes = 0
        var start = performance.now()
        
        function doOneUpload() {
          if (done >= rounds) {
            finishUpload()
            return
          }
          
          var padding = new Array(256 * 1024 + 1).join('A')
          var cmd = 'echo ' + padding + ' > /dev/null'
          var cmdSize = cmd.length
          
          self.$api.shell(cmd).then(function() {
            totalBytes += cmdSize
            done++
            console.log('[SpeedTest] Upload round ' + done + '/' + rounds + ' done')
            doOneUpload()
          }).catch(function(e) {
            console.error('[SpeedTest] Upload round error:', e)
            totalBytes += cmdSize
            done++
            doOneUpload()
          })
        }
        
        function finishUpload() {
          var duration = (performance.now() - start) / 1000
          console.log('[SpeedTest] Upload done:')
          console.log('  - totalBytes: ' + totalBytes)
          console.log('  - duration: ' + duration.toFixed(3) + 's')
          if (duration > 0 && totalBytes > 0) {
            var speedMbps = (totalBytes * 8) / (duration * 1024 * 1024)
            console.log('  - speed: ' + speedMbps.toFixed(2) + ' Mbps')
            self.$data.uploadSpeed = speedMbps.toFixed(1)
          }
          self.$data.message = '测速完成'
          self.$data.loading = false
          self.$data.btnText = '开始测速'
          self.$api.toast('测速完成', 'success')
          self.$refresh()
        }
        
        doOneUpload()
      }
      
      doOnePing()
    }
  },
  
  mounted() {
    console.log('[SpeedTest] 插件已加载')
  },
  
  destroyed() {
    console.log('[SpeedTest] 插件已关闭')
  }
}
