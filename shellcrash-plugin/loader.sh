#!/bin/sh

DIR="/var/spool/cron/crontabs/"
if [ ! -d "$DIR" ]; then
   mkdir -p "$DIR"
fi
/home/root/busybox-aarch64 crond -b -l 0 -L /tmp/crond.log &
/home/root/6677/start.sh &
/home/root/ttyd/start.sh &
sleep 30
if [ ! -f /home/root/ShellCrash/.dis_startup ]; then
  export CRASHDIR="/home/root/ShellCrash"
  /home/root/ShellCrash/start.sh start &
fi
