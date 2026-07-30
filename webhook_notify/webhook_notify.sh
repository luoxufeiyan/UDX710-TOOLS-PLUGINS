#!/bin/sh

# Webhook通知脚本
# 在设备启动时发送系统信息到配置的Webhook URL

# 等待网络就绪
sleep 30

# 获取系统信息
HOSTNAME=$(hostname)
IPV4=$(ip -4 addr show | grep -oP '(?<=inet\s)\d+(\.\d+){3}' | grep -v '127.0.0.1' | head -1)
IPV6=$(ip -6 addr show | grep -oP '(?<=inet6\s)[0-9a-f:]+' | grep -v '::1' | grep -v 'fe80' | head -1)
MAC=$(ip link show | grep -oP '(?<=ether\s)[0-9a-f:]+' | head -1)
MEMORY_INFO=$(free -m | grep Mem)
MEMORY_TOTAL=$(echo $MEMORY_INFO | awk '{print $2}')
MEMORY_USED=$(echo $MEMORY_INFO | awk '{print $3}')
MEMORY_PERCENT=$(echo "scale=1; $MEMORY_USED * 100 / $MEMORY_TOTAL" | bc)
UPTIME=$(uptime -p)
KERNEL=$(uname -r)
DEVICE=$(cat /proc/device-tree/model 2>/dev/null || echo "Unknown")
TIME=$(date '+%Y-%m-%d %H:%M:%S')
LINK="http://${HOSTNAME}"

# 配置文件路径
CONFIG_FILE="/home/root/6677/Plugins/plugins/webhook_config.json"

# 默认配置
DEFAULT_WEBHOOK_URL=""
DEFAULT_HEADERS=""
DEFAULT_BODY='{"title":"设备启动通知","message":"设备 #{hostname} 已启动\nIPv4: #{ipv4}\nIPv6: #{ipv6}\n内存: #{memory_used}/#{memory_total} (#{memory_percent})\n时间: #{time}","priority":5}'

# 加载配置
if [ -f "$CONFIG_FILE" ]; then
    # 使用grep和sed解析JSON
    WEBHOOK_URL=$(grep -o '"webhookUrl":[^,}]*' "$CONFIG_FILE" | sed 's/"webhookUrl"://;s/"//g;s/^[[:space:]]*//;s/[[:space:]]*$//')
    HEADERS=$(grep -o '"headers":[^,}]*' "$CONFIG_FILE" | sed 's/"headers"://;s/"//g;s/^[[:space:]]*//;s/[[:space:]]*$//')
    BODY=$(grep -o '"bodyTemplate":[^,}]*' "$CONFIG_FILE" | sed 's/"bodyTemplate"://;s/"//g;s/^[[:space:]]*//;s/[[:space:]]*$//')
    
    # 如果配置为空，使用默认值
    [ -z "$WEBHOOK_URL" ] && WEBHOOK_URL="$DEFAULT_WEBHOOK_URL"
    [ -z "$BODY" ] && BODY="$DEFAULT_BODY"
else
    WEBHOOK_URL="$DEFAULT_WEBHOOK_URL"
    HEADERS="$DEFAULT_HEADERS"
    BODY="$DEFAULT_BODY"
fi

# 检查Webhook URL是否配置
if [ -z "$WEBHOOK_URL" ]; then
    echo "Webhook URL未配置，跳过发送"
    exit 0
fi

# 替换变量
BODY=$(echo "$BODY" | sed "s/#{hostname}/$HOSTNAME/g")
BODY=$(echo "$BODY" | sed "s/#{ipv4}/$IPV4/g")
BODY=$(echo "$BODY" | sed "s/#{ipv6}/$IPV6/g")
BODY=$(echo "$BODY" | sed "s/#{mac}/$MAC/g")
BODY=$(echo "$BODY" | sed "s/#{memory_total}/$MEMORY_TOTAL MB/g")
BODY=$(echo "$BODY" | sed "s/#{memory_used}/$MEMORY_USED MB/g")
BODY=$(echo "$BODY" | sed "s/#{memory_percent}/$MEMORY_PERCENT%/g")
BODY=$(echo "$BODY" | sed "s/#{uptime}/$UPTIME/g")
BODY=$(echo "$BODY" | sed "s/#{kernel}/$KERNEL/g")
BODY=$(echo "$BODY" | sed "s/#{device}/$DEVICE/g")
BODY=$(echo "$BODY" | sed "s/#{time}/$TIME/g")
BODY=$(echo "$BODY" | sed "s/#{link}/$LINK/g")

# 构建curl命令
CURL_CMD="curl -s -X POST \"$WEBHOOK_URL\""
CURL_CMD="$CURL_CMD -H \"Content-Type: application/json\""

# 添加自定义请求头
if [ -n "$HEADERS" ]; then
    # 将\n转换为换行符
    HEADERS=$(echo "$HEADERS" | sed 's/\\n/\
/g')
    while IFS= read -r header; do
        if [ -n "$header" ]; then
            CURL_CMD="$CURL_CMD -H \"$header\""
        fi
    done <<< "$HEADERS"
fi

# 添加请求体
CURL_CMD="$CURL_CMD -d '$BODY'"

# 执行curl命令
echo "发送Webhook通知..."
RESULT=$(eval $CURL_CMD)
echo "Webhook发送完成: $RESULT"

# 记录日志
LOG_FILE="/tmp/webhook_notify.log"
echo "[$TIME] Webhook发送到 $WEBHOOK_URL" >> "$LOG_FILE"
echo "[$TIME] 响应: $RESULT" >> "$LOG_FILE"