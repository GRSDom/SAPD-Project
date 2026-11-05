#!/bin/sh
# One-time preparation of a fresh Ubuntu 24.04 VM for the game (ADR 0009, docs/deploy/azure.md).
# Run it once as root (sudo sh vm-setup.sh) after the first SSH login: it adds swap (the VM has 1 GiB of
# RAM), installs Docker Engine with the Compose plugin from Docker's own apt repository, turns on
# automatic security updates and creates the folders the stack uses.
set -eu

[ "$(id -u)" = 0 ] || { echo "run as root: sudo sh $0" >&2; exit 1; }

# Swap: the game stack fits in 1 GiB only with some swap behind it.
if ! swapon --show | grep -q /swapfile; then
  fallocate -l 2G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

# Docker Engine and the Compose plugin (https://docs.docker.com/engine/install/ubuntu/)
apt-get update
apt-get install -y ca-certificates curl unattended-upgrades
install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
chmod a+r /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "${UBUNTU_CODENAME:-$VERSION_CODENAME}") stable" > /etc/apt/sources.list.d/docker.list
apt-get update
apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
systemctl enable --now docker

# The deploy user (the one you log in with) may run docker without sudo after the next login.
if [ -n "${SUDO_USER:-}" ]; then usermod -aG docker "$SUDO_USER"; fi

# Where the stack lives and where the nightly database dumps go.
install -d -m 0755 /opt/sapd /var/backups/sapd
[ -n "${SUDO_USER:-}" ] && chown "$SUDO_USER" /opt/sapd

dpkg-reconfigure -f noninteractive unattended-upgrades
docker --version
docker compose version
echo "done: log out and in again so the docker group applies"
