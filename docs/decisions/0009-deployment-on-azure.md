# 0009 – Deployment on Azure with Docker

- **Status:** accepted (implemented and in production for the open beta, 2026-12)
- **Date:** 2026-11-05
- **Deciders:** project team

## Context

Docker is mandatory for the course and [ADR 0004](0004-docker-topology.md) makes the two Dockerfiles and `docker-compose.yml` the unit of delivery: one command starts the whole stack on any machine. For the beta with real players (see the [review of PR #40](../review/2026-11-05-pr40-review.md)) the game must run on a public host: the position and the compass only work over HTTPS, players need a stable address, and the data needs backups.

What the team has: an Azure for Students subscription (a $100 credit for 12 months, no card, disabled when the credit ends) and the free monthly grants of the Azure free services for 12 months. Taken from the Azure portal and Microsoft's pages, to be re-checked before relying on them: 750 hours of a burstable Linux VM (B2pts v2 Arm or B2ats v2 x86, 2 vCPU and 1 GiB of RAM), 750 hours of Azure Database for PostgreSQL flexible server (B1MS, 32 GB), two 64 GB P6 disks, 5 GB of Blob storage, 15 GB of outbound traffic.

Constraints: the Docker constraint must stay visible in production, not only on the developers' Macs; two people operate it, so it has to be small; location is personal data, so the data stays in the EU; the beta is small (tens of players).

## Options considered

1. **One VM with Docker Engine and Compose, the whole stack in containers (chosen).** The same `docker-compose.yml` plus a production overlay. Images are built once by CI, pushed to a registry and pulled by the VM.
2. **One VM with Docker, but PostgreSQL as the managed Azure service.** Saves the VM's RAM and gives managed backups, and uses both free grants. But the database is no longer a container, so the production topology differs from ADR 0004 and the "everything runs in Docker" story is lost for the part that holds the data.
3. **Azure Container Apps, Container Instances or App Service for containers.** They run the same images but hide the Docker daemon and do not use Compose; free plans have cold starts and different limits. Closer to an orchestrator, and a different architecture from the one the course asks us to document.
4. **Kubernetes (AKS).** Out of proportion for two people and a beta.

Also considered for the registry: Azure Container Registry (a monthly cost that is not in the free list) against GitHub Container Registry (free for us, next to the code and the CI).

## Decision

Option 1.

- **Host:** an Ubuntu 24.04 VM, size `Standard_B2ats_v2` (AMD x86, 2 vCPU, 1 GiB of RAM, in the free grant) in an **EU region that the subscription's policy allows and that offers the size**. The first attempt in Sweden Central failed with `RequestDisallowedByAzure`: the Azure for Students policy restricts the regions where resources can be created, and the size picker does not show that restriction, so the allowed list must be read first (see the runbook). With a 64 GB premium disk (the free P6), a static public IP with an Azure DNS name (`<name>.<region>.cloudapp.azure.com`, so no domain is needed for the beta) and a network security group that opens 80 and 443 to everyone and 22 to the team's addresses only. Fallbacks if the size is not available in an allowed region: `Standard_B2pts_v2` (Arm), `Standard_B2ts_v2` (Intel, listed at 8.76 USD a month in the team's portal, paid from the credit), and for more memory `Standard_B2ls_v2` (4 GiB, check the price); a VM is resized in place (deallocate, change size, start).
- **Registry and build:** the workflow `.github/workflows/images.yml` builds `apps/api/Dockerfile` and `apps/web/Dockerfile` for **x86 and Arm** (QEMU emulation, slower but cached) on every push to `main` and publishes `ghcr.io/<owner>/sapd-api` and `sapd-web` tagged with the commit hash (and `latest`). The images are private; the VM logs in once with a token that can read packages. A pull request only runs the `docker` job of the CI, which builds the same Dockerfiles and checks that the production overlay still resolves.
- **Run:** `docker-compose.prod.yml` is an overlay on `docker-compose.yml`: `api` and `web` use the registry images instead of `build`, nothing is published except Caddy (80, 443), the database port is closed, every service restarts always. The base file is unchanged, so `docker compose up --build` on a laptop still works as ADR 0004 describes.
- **TLS:** a `caddy` container in front of the `web` service (nginx, which keeps forwarding `/api/` to the API) gets and renews the certificate by itself and sets security headers, among them `Permissions-Policy` limited to this origin for the position and the compass.
- **State and backups:** PostgreSQL stays the `db` container with its named volume on the VM disk. A `backup` container writes a compressed `pg_dump` every night into `/var/backups/sapd` and keeps 14 days; a cron job on the VM (`deploy/azure-backup-upload.sh`) copies each new dump to a Blob container with a write-only SAS token, so losing the VM does not lose the data.
- **Release, pull-based:** a systemd timer on the VM runs `deploy/auto-update.sh` every five minutes: it pulls the `latest` images and, if they changed, restarts what changed and waits for the API's health check. `latest` is published only by a merge to the protected `main`, which needs the other author's approval, so **approving and merging a pull request is the deployment approval**. Nothing outside can tell the server to deploy; it only reads the registry with a read-only token. `deploy/deploy.sh <tag>` pins a commit (a rollback, or a pause of the automatic updates) and `deploy/deploy.sh latest` resumes them. Changes to the Compose files, the Caddyfile or the scripts are not pulled: they are copied by hand (`scp`), which is rare.
  Options considered for this part: an SSH deploy job from GitHub (needs port 22 open to GitHub's changing addresses, or to the whole internet); a self-hosted GitHub runner on the VM (no open port, deploy status visible in GitHub, but any workflow pushed to a branch could run code on the server before review, and one more service in 1 GiB of RAM); Azure `run-command` through an OIDC login (no SSH, but it needs an application registered in the university's Entra tenant, which a student account may not be allowed to do). The pull-based timer has the smallest attack surface and the fewest moving parts; its costs are a delay of up to five minutes and no deploy status on GitHub (it is in `journalctl -u sapd-auto-update` on the VM).
- **Configuration and secrets:** a `.env.prod` on the VM only (mode 600, never committed, template `.env.prod.example`); the application reads everything from the environment (ADR 0008 for the JWT secrets).
- **Swap:** 2 GiB of swap, added by `deploy/vm-setup.sh`, because the whole stack has to fit in 1 GiB of RAM.

Patterns applied: **pull-based deployment** (the server converges to what the registry publishes, as in GitOps), **immutable image** (built once in CI, the same bytes run everywhere, identified by the commit hash), **registry**, **configuration from the environment** (twelve-factor), **reverse proxy that terminates TLS** (an extra layer in front of the single entry point of ADR 0004), **volume** for state, **rollback by tag**.

## Consequences

- **The Docker story is intact:** local development, CI and production run the same images through the same Compose file; the production overlay is the only difference and is checked by the CI.
- **Memory is the risk.** PostgreSQL, the Node API, nginx and Caddy have to share 1 GiB; this was estimated, not measured. Measure with `docker stats` under a realistic load before the beta (20 to 30 players) and, if it does not fit, either use a larger VM paid from the credit (check the price in the Azure calculator) or move to option 2, which changes only `DATABASE_URL` and drops the `db` and `backup` services.
- **Operations are ours:** updates of the operating system (automatic security updates are on), backups and their restore, disk space, certificate renewal (automatic), and monitoring. There is a single VM, so no high availability and no autoscaling; a restart means seconds of downtime.
- **Cost:** the VM and the 64 GB disk are expected to fall in the free grants; the credit pays for the static public IPv4 address (about 3.6 USD a month at the list price, to be checked, so about 44 USD in the 12 months) and any traffic above the free 15 GB, which leaves room in the 100 USD to size the VM up if memory turns out to be short. Deallocating the VM does not stop the IP's cost. Egress matters: the offline cache is about 17 MiB per first visit because of the photos, so compressing them is part of the beta work. The estimate on the portal's "Review + create" page is the reference.
- **After the credit:** at the end of the 12 months or of the credit the subscription is disabled and the service stops; for the course this is acceptable, for a lasting service it is not.
- **Images are multi-architecture (amd64 and arm64)**, so the same tag runs on an x86 VM, an Arm VM and the Macs; the price is a slower CI build under emulation. The PostGIS and Caddy images are multi-architecture too.
- **Not decided or not done yet:** the restore procedure is written ([docs/deploy/azure.md](../deploy/azure.md)) but has not been rehearsed; a Content-Security-Policy (MapLibre needs workers and blob URLs, so it has to be tested); rate limiting and CORS in the API (ADR 0008 lists them as open); monitoring and alerts; schema migrations (the tables are created on first use); a staging environment; and region availability, to be checked in the portal because student subscriptions can restrict regions and sizes.
- **Not run on Azure:** the compose overlay, the Caddyfile and the backup script were validated locally (the merged Compose configuration, Caddy's own `validate`, a real dump of a throwaway PostGIS container); the VM, the DNS name, the certificate and the deploy job have not been exercised.

## Amendment 2026-11-11: the game's own address

The Azure DNS name always carries the region (`sapd-lucera.spaincentral.cloudapp.azure.com`). The team registered `artdexapp.tech` with the free `.TECH` offer of the GitHub Student Developer Pack, valid for one year, which covers the course and the beta data retention up to 28/02/2027. The game is now at **`game.artdexapp.tech`**: an `A` record at Name.com points it at the VM's static public IP.

- **Configuration.**
  - `SITE_ADDRESS` lists both host names. Caddy obtains a certificate for each one.
  - `CANONICAL_HOST` names the address players use. Page loads arriving at the other host (`Sec-Fetch-Mode: navigate`) get a 308 redirect to it.
- **Why only page loads are redirected.** An app installed from the old address runs from its service worker cache. Redirecting its `/api` calls would break them, because the API sends no CORS headers. Redirecting `sw.js` would stop its updates, because a service worker script must not be redirected. So everything except page loads is still served on the old host, until each player reinstalls from the new address.
- **For players.** A new address is a new origin for the browser. Installing from it means a new app, a new login and a new local store. The progress comes back from the server (ADR 0005 amendment of 2026-11-11), except for facts that were never sent.
- **Renewal.** The free year ends in November 2027. Renew the domain, or switch `CANONICAL_HOST` back to the Azure name.


## Amendment 2026-11-13: the database on the VM's loopback, and a read-only account

**Context.** The team wanted to browse the production data with DBCode. In production the database had no port at all. Only an SSH tunnel to the container's Docker address worked, and that address changes when the container is recreated.

**Decision.**
- `docker-compose.prod.yml` publishes PostgreSQL on `127.0.0.1:5432` of the VM only. The Azure firewall still allows only 22, 80 and 443, so the database is reachable only through an SSH tunnel, at a fixed address.
- `deploy/create-readonly-db-user.sh` creates `sapd_lettura`, once, on the VM:
  - it has `SELECT` on every table, present and future;
  - its transactions are read-only by default;
  - its password is generated on the VM and kept in `/etc/sapd/readonly-db.env` (root, mode 600), never printed.
- Browsing uses that account. The main user is kept for maintenance. The runbook (docs/deploy/azure.md, "Looking at the database") has the tunnel and the DBCode settings.

**Consequences.** Recreating the `db` container to apply the port takes a few seconds of downtime for the API. The account can read password and security-answer hashes and emails: screenshots and exports of `players` are personal data.
