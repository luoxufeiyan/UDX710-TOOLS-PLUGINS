window.PLUGIN = {
  name: '德先生',
  version: '1.4.0',
  author: 'MiSub',
  description: 'ShellCrash 状态监控与开关控制',
  icon: 'fa-shield-alt',
  color: 'from-emerald-500 to-teal-500',

  template: `
    <div class="p-4 space-y-4">
      <div class="rounded-2xl p-5 text-white" style="background:linear-gradient(135deg,{{ statusColor1 }},{{ statusColor2 }})">
        <p class="text-2xl font-bold">{{ statusText }}</p>
        <p class="text-sm opacity-80 mt-1">{{ statusDesc }}</p>
      </div>

      <div class="grid grid-cols-3 gap-3">
        <div class="rounded-xl p-4 text-center" style="background:#1e293b">
          <p class="text-xs mb-2" style="color:#94a3b8">内存占用</p>
          <p class="text-lg font-bold text-cyan-400">{{ mem }}</p>
        </div>
        <div class="rounded-xl p-4 text-center" style="background:#1e293b">
          <p class="text-xs mb-2" style="color:#94a3b8">运行时长</p>
          <p class="text-lg font-bold text-cyan-400">{{ uptime }}</p>
        </div>
        <div class="rounded-xl p-4 text-center" style="background:#1e293b">
          <p class="text-xs mb-2" style="color:#94a3b8">开机自启</p>
          <p class="text-lg font-bold" style="color:{{ autoColor }}">{{ autoText }}</p>
        </div>
      </div>

      <div class="flex gap-3">
        <button @click="toggle" class="flex-1 rounded-xl py-3 text-white font-semibold text-base" style="background:{{ btnColor }}">{{ btnText }}</button>
        <button @click="refresh" class="rounded-xl px-5 py-3 text-white font-semibold text-base" style="background:#334155">刷新</button>
      </div>

      <button @click="toggleAuto" class="w-full rounded-xl py-3 text-white font-semibold text-base" style="background:{{ autoBtnColor }}">{{ autoBtnText }}</button>

      <a href="http://192.168.66.1:9999/ui/#/proxies" target="_blank" class="block rounded-xl py-3 text-center text-cyan-400 font-medium" style="background:#1e293b;text-decoration:none">
        打开管理面板
      </a>

      <div v-if="output" class="rounded-xl p-4" style="background:#0f172a">
        <pre class="text-xs text-green-400 whitespace-pre-wrap break-all">{{ output }}</pre>
      </div>
    </div>
  `,

  data() {
    return {
      statusText: '检测中...',
      statusDesc: '',
      statusColor1: '#475569',
      statusColor2: '#64748b',
      mem: '-',
      uptime: '-',
      btnText: '请稍候...',
      btnColor: '#475569',
      autoText: '-',
      autoColor: '#94a3b8',
      autoBtnText: '请稍候...',
      autoBtnColor: '#475569',
      autoEnabled: false,
      output: ''
    }
  },

  methods: {
    async refresh() {
      this.$data.btnText = '请稍候...'
      this.$data.btnColor = '#475569'
      this.$data.autoBtnText = '请稍候...'
      this.$data.autoBtnColor = '#475569'
      this.$data.statusText = '检测中...'
      this.$data.statusColor1 = '#475569'
      this.$data.statusColor2 = '#64748b'
      this.$refresh()

      var result = await this.$api.shell('pidof CrashCore || echo none')
      var pid = result.trim()
      var isUp = pid !== 'none' && pid.length > 0

      if (isUp) {
        this.$data.statusText = '运行中'
        this.$data.statusDesc = 'Mihomo 服务正常工作'
        this.$data.statusColor1 = '#059669'
        this.$data.statusColor2 = '#10b981'
        this.$data.btnText = '停止服务'
        this.$data.btnColor = '#dc2626'

        var memRaw = await this.$api.shell("ps | grep CrashCore | grep -v grep | awk '{print $3}'")
        if (memRaw && memRaw.trim().length > 0 && !isNaN(parseInt(memRaw))) {
          this.$data.mem = (parseInt(memRaw) / 1024).toFixed(1) + ' MB'
        } else {
          this.$data.mem = '-'
        }

        var logLine = await this.$api.shell("cat /tmp/ShellCrash/ShellCrash.log 2>/dev/null | grep '已启动' | tail -1")
        if (logLine && logLine.indexOf('~') > -1) {
          this.$data.uptime = logLine.split('~')[0].replace(/.*_/, '')
        } else {
          this.$data.uptime = '未知'
        }
      } else {
        this.$data.statusText = '未运行'
        this.$data.statusDesc = '服务已停止'
        this.$data.statusColor1 = '#dc2626'
        this.$data.statusColor2 = '#ef4444'
        this.$data.btnText = '启动服务'
        this.$data.btnColor = '#059669'
        this.$data.mem = '-'
        this.$data.uptime = '-'
      }

      var autoResult = await this.$api.shell('test -f /home/root/ShellCrash/.dis_startup && echo off || echo on')
      var autoStatus = autoResult.trim()
      this.$data.autoEnabled = autoStatus === 'on'

      if (this.$data.autoEnabled) {
        this.$data.autoText = '开机自动启动'
        this.$data.autoColor = '#4ade80'
        this.$data.autoBtnText = '关闭开机自启'
        this.$data.autoBtnColor = '#d97706'
      } else {
        this.$data.autoText = '开机不自动启动'
        this.$data.autoColor = '#f87171'
        this.$data.autoBtnText = '开启开机自启'
        this.$data.autoBtnColor = '#0ea5e9'
      }

      this.$refresh()
    },

    async toggle() {
      this.$data.btnText = '请稍候...'
      this.$data.btnColor = '#475569'
      this.$refresh()

      if (this.$data.statusText === '运行中') {
        var ok = await this.$api.confirm('停止服务', '确定停止 ShellCrash？')
        if (!ok) {
          await this.refresh()
          return
        }
        this.$data.output = '正在停止...'
        this.$refresh()

        await this.$api.shell('export CRASHDIR=/home/root/ShellCrash && timeout 8 sh /home/root/ShellCrash/start.sh stop 2>/dev/null; killall CrashCore 2>/dev/null; sleep 1; iptables -t nat -F shellcrash 2>/dev/null; iptables -t nat -F shellcrash_dns 2>/dev/null; iptables -t nat -F shellcrash_dns_out 2>/dev/null; iptables -t nat -F shellcrash_out 2>/dev/null; iptables -t mangle -F shellcrash_mark 2>/dev/null; iptables -t mangle -F shellcrash_mark_out 2>/dev/null; ip rule del fwmark 7892 table 100 2>/dev/null; ip route flush table 100 2>/dev/null; echo done')

        this.$data.output = '已停止并清理规则'
      } else {
        this.$data.output = '正在启动...'
        this.$refresh()

        await this.$api.shell('export CRASHDIR=/home/root/ShellCrash && timeout 30 sh /home/root/ShellCrash/start.sh start 2>&1 &')
        this.$data.output = '启动命令已执行'
      }

      this.$refresh()
      await new Promise(function(r) { setTimeout(r, 3000) })
      await this.refresh()
    },

    async toggleAuto() {
      this.$data.autoBtnText = '请稍候...'
      this.$data.autoBtnColor = '#475569'
      this.$refresh()

      if (this.$data.autoEnabled) {
        await this.$api.shell('touch /home/root/ShellCrash/.dis_startup')
        await this.$api.shell('sed -i "/ShellCrash保守模式守护进程/d" /var/spool/cron/crontabs/root 2>/dev/null')
        this.$data.output = '已关闭开机自启'
      } else {
        await this.$api.shell('rm -f /home/root/ShellCrash/.dis_startup')
        await this.$api.shell('echo "* * * * * /bin/ash /home/root/ShellCrash/starts/start_legacy_wd.sh shellcrash #ShellCrash保守模式守护进程" >> /var/spool/cron/crontabs/root 2>/dev/null')
        this.$data.output = '已开启开机自启'
      }

      this.$refresh()
      await this.refresh()
      this.$api.toast(this.$data.autoEnabled ? '已开启开机自启' : '已关闭开机自启', 'success')
    }
  },

  mounted() {
    this.refresh()
  }
}
