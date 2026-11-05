#!/bin/sh
# Installs the pull-based deploy on the VM (ADR 0009): a systemd service that runs auto-update.sh
# and a timer that starts it every five minutes. Run once, as root, from /opt/sapd:
#   sudo sh deploy/install-auto-update.sh
# Remove it with: sudo systemctl disable --now sapd-auto-update.timer
set -eu

[ "$(id -u)" = 0 ] || { echo "run as root: sudo sh $0" >&2; exit 1; }
user="${SUDO_USER:-sapd}"
dir="$(cd "$(dirname "$0")/.." && pwd)"

cat > /etc/systemd/system/sapd-auto-update.service <<UNIT
[Unit]
Description=Update the SAPD game stack when new images are published (ADR 0009)
Wants=network-online.target
After=network-online.target docker.service

[Service]
Type=oneshot
User=${user}
WorkingDirectory=${dir}
ExecStart=/bin/sh ${dir}/deploy/auto-update.sh
UNIT

cat > /etc/systemd/system/sapd-auto-update.timer <<UNIT
[Unit]
Description=Check for new SAPD game images every five minutes

[Timer]
OnBootSec=2min
OnCalendar=*:0/5
RandomizedDelaySec=30
Persistent=true

[Install]
WantedBy=timers.target
UNIT

systemctl daemon-reload
systemctl enable --now sapd-auto-update.timer
systemctl list-timers sapd-auto-update.timer --no-pager
echo "installed for user ${user} in ${dir}; logs: journalctl -u sapd-auto-update -n 50"
