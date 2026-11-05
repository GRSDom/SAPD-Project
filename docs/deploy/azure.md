# Deploying the game on Azure (runbook for ADR 0009)

What the team has to create and configure, in order, and what to run. Nothing here has been executed on Azure yet: follow it once with the real subscription and correct this file where reality differs. Never paste a password, a key, a token or a connection string into a chat, an issue or a commit.

Names used below are examples: `sapd-rg` (resource group), `sapd-vm`, `sapd-lucera` (DNS label), `<REGION>` (an EU region, see step 1), `<owner>` (the lower-case GitHub account that owns the repository).

## 0. Before Azure

1. Merge PR #40 (it carries the API with the JWT guard and the secrets the stack needs) and the PR that adds this runbook. `main` must build.
2. Decide who is the operator (the person whose subscription pays and who has SSH access).

## 1. Region and size (do this before creating anything)

**The region must pass two different checks, and the size picker only shows the second.** (a) The subscription's **policy** decides where resources may be created: on the team's first try the deployment of everything (VM, network, IP, security group) failed with `RequestDisallowedByAzure` for **Sweden Central**, even though the size picker showed `B2ats_v2` there. (b) The **size** must be offered in that region.

1. Read the allowed regions: portal > **Policy** > Authoring > **Assignments** > open the assignment that restricts regions (its name mentions "regions" or "locations", for example "Allowed resource deployment regions") > **Parameters** > the list of allowed locations. (With the Azure CLI: `az policy assignment list --output json` and look for the allowed locations in `parameters`.)
2. For each allowed region, check the size (CLI: `az vm list-skus --location <region> --size Standard_B2ats_v2 --output table`; an empty `Restrictions` column means available; or the portal's VM size picker with that region selected). Prefer an EU region (the data stays in the EU); among them the closest to Lucera, for example Italy North, then West Europe, Germany West Central, France Central.
3. If `Standard_B2ats_v2` is not available in any allowed EU region, try in this order: `Standard_B2pts_v2` (Arm; image "Ubuntu Server 24.04 LTS **Arm64**", the images are built for both architectures), `Standard_B2ts_v2` (Intel, 8.76 USD a month in the team's portal in one region, paid from the credit), `Standard_B1s`, then more memory with `Standard_B2ls_v2` (4 GiB; read its price first).
4. If no allowed region is in the EU, stop and decide together: either accept a non-EU allowed region for a beta with no personal data beyond a nickname and an email (then say so in the privacy notice), or ask the university's Azure administrator or Microsoft support to allow another region. Do not create anything yet.
5. Before pressing Create, read the **estimated cost** on "Review + create": the VM and the disk should show as free or very small, the public IP about 3.6 USD a month. If the disk shows a higher price than expected, choose Standard SSD instead of Premium.

## 2. Resources (portal or CLI)

Portal: create a **Resource group** `sapd-rg` in `<REGION>`, then **Virtual machine** with:

| Setting | Value |
|---|---|
| Image | Ubuntu Server 24.04 LTS, x64 (Arm64 if the size is `B2pts_v2`) |
| Size | `Standard_B2ats_v2` (or the alternative from step 1) |
| Authentication | SSH public key (create a new key pair and download it; keep the private key only on the operator's computer) |
| Username | `sapd` |
| OS disk | Premium SSD, 64 GiB (the free P6) |
| Public IP | Standard SKU, static, IPv4, name `sapd-vm-ip`; the availability zone must be the **same as the VM's** (or "no zone" for both). The DNS name label is not asked in the VM wizard: after creation open the IP resource > Configuration > DNS name label `sapd-lucera` (gives `sapd-lucera.<REGION>.cloudapp.azure.com`) |
| Network security group | name `sapd-vm-nsg`; in the wizard's "Create network security group" dialog edit the default `default-allow-ssh` rule so its **source is "IP addresses" with the operator's public IP /32** (check it at https://ifconfig.me), then add inbound rules **allow-http** (TCP 80) and **allow-https** (TCP 443), source Any, action Allow; no other inbound rule, no outbound rule needed |
| Auto-shutdown | off |

The same with the CLI (review before running; it creates billable resources). For an Arm size use the image `Canonical:ubuntu-24_04-lts:server-arm64`:
```bash
az group create --name sapd-rg --location <REGION>
az vm create --resource-group sapd-rg --name sapd-vm --image Canonical:ubuntu-24_04-lts:server:latest \
  --size Standard_B2ats_v2 --admin-username sapd --generate-ssh-keys \
  --storage-sku Premium_LRS --os-disk-size-gb 64 \
  --public-ip-sku Standard --public-ip-address-dns-name sapd-lucera \
  --nsg-rule NONE
az vm open-port --resource-group sapd-rg --name sapd-vm --port 80  --priority 1010
az vm open-port --resource-group sapd-rg --name sapd-vm --port 443 --priority 1020
az network nsg rule create --resource-group sapd-rg --nsg-name sapd-vmNSG --name ssh-operator \
  --priority 1000 --access Allow --protocol Tcp --destination-port-ranges 22 --source-address-prefixes <OPERATOR_IP>
```
Set a **budget alert** (Cost Management > Budgets) at 50% and 80% of the credit, and check **Cost analysis** after the first week: the public IP is the expected cost (about 3.6 USD a month; the VM and the disk should be free). To save credit when nobody plays, *deallocate* the VM (portal: Stop; CLI: `az vm deallocate`): only the VM's compute stops, the IP's cost does not, and the data on the disk stays.

## 3. Prepare the VM (once)

```bash
ssh sapd@sapd-lucera.<REGION>.cloudapp.azure.com
# copy deploy/vm-setup.sh from the repository (scp from your computer), then:
sudo sh vm-setup.sh       # swap, Docker Engine + Compose, automatic security updates, /opt/sapd, /var/backups/sapd
exit                      # log in again so the docker group applies
```

## 4. Secrets and registry login on the VM (once)

1. On the VM create `/opt/sapd/.env.prod` from `.env.prod.example`: `SITE_ADDRESS` (the DNS name), `GHCR_OWNER`, a long random `POSTGRES_PASSWORD`, two different `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` (`node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"` on your computer, or `openssl rand -hex 64` on the VM). `chmod 600 /opt/sapd/.env.prod`.
2. Let the VM read the private images: on GitHub create a **classic personal access token with only `read:packages`** (Settings > Developer settings > Tokens (classic)) for the operator, then on the VM `docker login ghcr.io -u <github user>` and paste the token when asked. A token typed at the prompt is stored in `~/.docker/config.json` on the VM only.

## 5. First deploy

1. Make sure CI has published images for the commit you want: GitHub > Actions > "Images" > the run on `main`; the tag is the commit hash. (Packages appear under the repository's Packages; the first time, check that the repository has access to them.)
2. From your computer, copy the files and start the stack:
   ```bash
   scp -r docker-compose.yml docker-compose.prod.yml deploy sapd@sapd-lucera.<REGION>.cloudapp.azure.com:/opt/sapd/
   ssh sapd@sapd-lucera.<REGION>.cloudapp.azure.com "/opt/sapd/deploy/deploy.sh <commit hash>"
   ```
3. Open `https://sapd-lucera.<REGION>.cloudapp.azure.com`. The first request takes a few seconds while Caddy gets the certificate. Check `https://.../api/health`.
4. Measure memory while a few people play: `ssh ... "docker stats --no-stream"` and `free -m`. If the swap is being used heavily or a container is restarted (`docker compose ps`), the VM is too small: see ADR 0009.

## 6. Automatic deploys (after step 5 works)

The VM updates itself: every five minutes it checks GitHub Container Registry and, if a merge to `main` published new images, restarts the stack with them (ADR 0009). No port has to be opened and no key goes to GitHub.

1. Copy the scripts if the VM has an older copy: `scp -r deploy docker-compose.yml docker-compose.prod.yml sapd@<VM>:/opt/sapd/`.
2. Make sure `.env.prod` has `IMAGE_TAG=latest` (`/opt/sapd/deploy/deploy.sh latest` sets it and deploys).
3. Install the timer once: `cd /opt/sapd && sudo sh deploy/install-auto-update.sh`.
4. Check it: `systemctl list-timers sapd-auto-update.timer` shows the next run; `journalctl -u sapd-auto-update -n 50` shows what each run did ("updated: api healthy" after a merge, nothing when there was nothing new).

Day to day:
- **Release:** approve and merge the pull request. Within about ten minutes (the image build plus the next check) the VM runs it.
- **Roll back or pause:** `/opt/sapd/deploy/deploy.sh <previous commit hash>`: the stack goes back to that version and the automatic updates pause while the tag is pinned. **Resume:** `/opt/sapd/deploy/deploy.sh latest`.
- **Changed Compose files, Caddyfile or scripts** are not pulled automatically: copy them with `scp` as in step 5.
- **Stop the automatic updates for good:** `sudo systemctl disable --now sapd-auto-update.timer`.

## 7. Backups

1. On the VM check that the first dump exists and is not empty: `ls -l /var/backups/sapd`. **A dump of about 20 bytes is an empty archive** (a failed `pg_dump` that was stored anyway: this happened once, when the stack restarted while the dump ran; `backup.sh` now writes to a file first, checks that the dump is complete and retries). Delete such a file, and read `docker logs <project>-backup-1` for `backup FAILED` lines.
2. Off-VM copy: in the portal create a **Storage account** (Standard, LRS, same region, 5 GB are free) with a **private** container `sapd-backups`. Create a **SAS token for that container with only "Create" and "Write"**, short expiry (renew it every few months), and keep the full URL (`https://<account>.blob.core.windows.net/sapd-backups?<token>`).
3. On the VM: `crontab -e` and add
   ```
   30 3 * * * BACKUP_BLOB_URL='<the container URL with the SAS token>' /opt/sapd/deploy/azure-backup-upload.sh >> /var/log/sapd-backup.log 2>&1
   ```
   Make the log writable (`sudo touch /var/log/sapd-backup.log && sudo chown sapd /var/log/sapd-backup.log`).
4. **Rehearse a restore once** on your computer with a downloaded dump: start `docker compose up db`, then `gunzip -c sapd-<stamp>.sql.gz | docker compose exec -T db psql -U sapd -d sapd`. A backup that was never restored is not a backup.

## What to tell Claude (no secrets)

Once steps 1 to 3 are done, send: the region, the DNS name of the VM, the VM size actually created, any error or restriction the portal showed, and whether the subscription is "Azure for Students" or a free account. Do not send keys, tokens, passwords, the `.env.prod` or the SAS URL. If you install the Azure CLI on this Mac and run `az login` yourself, Claude can run read-only checks (`az vm list-skus`, `az vm show`, `az consumption`) on your request; creating or deleting resources stays a step you confirm.

## Updating and rolling back

- Update: merge to `main`; the VM picks it up by itself (step 6), or run `ssh ... "/opt/sapd/deploy/deploy.sh <new commit hash>"`.
- Roll back: `deploy.sh <previous hash>` (it pauses the automatic updates until `deploy.sh latest`).
- Logs: `ssh ... "cd /opt/sapd && docker compose -f docker-compose.yml -f docker-compose.prod.yml logs --tail 100 api"`.
- Stop everything: `docker compose -f docker-compose.yml -f docker-compose.prod.yml down` (keeps the data; `down -v` deletes it).
