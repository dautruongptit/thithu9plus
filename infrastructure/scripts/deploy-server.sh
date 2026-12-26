#!/usr/bin/env bash
#
# Safe deploy for the thithu9plus stack on the Ubuntu Docker host.
# Steps: lock -> disk check -> ensure MySQL -> backup DBs -> tag current images as :previous
#        -> build -> up -d -> health-check -> (on failure) rollback images + clear failed migrations.
#
# Run from CI (self-hosted runner) or manually on the server:
#   bash infrastructure/scripts/deploy-server.sh
#
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT_DIR"

# Load .env (DB_ROOT_PASSWORD, GATEWAY_PORT, PROJECT_NAME, ...).
if [ -f .env ]; then set -a; . ./.env; set +a; fi

PROJECT_NAME="${PROJECT_NAME:-thithu9plus}"
GATEWAY_PORT="${GATEWAY_PORT:-8700}"
BACKUP_DIR="${BACKUP_DIR:-$ROOT_DIR/backups}"
KEEP_BACKUPS="${KEEP_BACKUPS:-10}"
MIN_FREE_MB="${MIN_FREE_MB:-8192}"
HEALTH_RETRIES="${HEALTH_RETRIES:-24}"
HEALTH_DELAY="${HEALTH_DELAY:-5}"

DATABASES=(auth_db question_db exam_db support_db document_db school_db)
IMAGES=(auth question exam support document school web gateway)   # built image short-names

log() { echo "[deploy $(date +%H:%M:%S)] $*"; }
compose() { docker compose "$@"; }

# ---- Telegram notification (optional; set TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID in .env) ----
notify() {
  [ -n "${TELEGRAM_BOT_TOKEN:-}" ] && [ -n "${TELEGRAM_CHAT_ID:-}" ] || return 0
  curl -s --max-time 10 "https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage" \
    --data-urlencode "chat_id=${TELEGRAM_CHAT_ID}" \
    --data-urlencode "text=$1" \
    --data-urlencode "parse_mode=HTML" >/dev/null 2>&1 || true
}

SHA="$(git rev-parse --short HEAD 2>/dev/null || echo unknown)"
DEPLOY_OK=0
finish() {
  rc=$?
  if [ "$DEPLOY_OK" = 1 ]; then
    notify "✅ <b>${PROJECT_NAME}</b> deploy OK
commit <code>${SHA}</code> · $(hostname)"
  else
    notify "❌ <b>${PROJECT_NAME}</b> deploy FAILED (exit ${rc})
commit <code>${SHA}</code> · $(hostname)
DB backup: ${BACKUP_FILE:-none}"
  fi
}
trap finish EXIT

# ---- single-run lock ----
exec 9>"/tmp/${PROJECT_NAME}-deploy.lock"
if ! flock -n 9; then log "Another deploy is in progress. Abort."; exit 1; fi

# ---- disk space guard (never let a build fill the disk) ----
# Images and build cache live in Docker's data dir, often on another filesystem than the repo.
DOCKER_DIR="$(docker info --format '{{.DockerRootDir}}')"
for DIR in "$DOCKER_DIR" "$ROOT_DIR"; do
  # Docker's dir may not be readable by this user; its parent is on the same filesystem.
  while [ ! -x "$DIR" ] || ! df -Pm "$DIR" >/dev/null 2>&1; do DIR="$(dirname "$DIR")"; done
  FREE_MB="$(df -Pm "$DIR" | awk 'NR==2{print $4}')"
  if [ "${FREE_MB:-0}" -lt "$MIN_FREE_MB" ]; then
    log "Low disk space on $DIR: ${FREE_MB}MB < ${MIN_FREE_MB}MB required. Abort."; exit 1
  fi
  log "Disk free on $DIR: ${FREE_MB}MB"
done

BACKUP_FILE=""

rollback() {
  log "!! Rolling back to previous images"
  for s in "${IMAGES[@]}"; do
    prev="${PROJECT_NAME}-${s}:previous"
    if docker image inspect "$prev" >/dev/null 2>&1; then
      docker tag "$prev" "${PROJECT_NAME}-${s}:latest"
    fi
  done
  compose up -d --remove-orphans || true
  # Remove failed Flyway rows so a corrected migration can re-run on the next push.
  for db in "${DATABASES[@]}"; do
    compose exec -T mysql mysql -uroot -p"${DB_ROOT_PASSWORD:-}" \
      -e "DELETE FROM \`$db\`.flyway_schema_history WHERE success = 0;" >/dev/null 2>&1 || true
  done
  log "Rollback complete. DB backup kept at: ${BACKUP_FILE:-<none>}"
}

# ---- ensure MySQL is up (needed for backup) ----
compose up -d mysql
log "Waiting for MySQL..."
for i in $(seq 1 30); do
  if compose exec -T mysql mysqladmin ping -h 127.0.0.1 -uroot -p"${DB_ROOT_PASSWORD:-}" --silent >/dev/null 2>&1; then
    break
  fi
  [ "$i" -eq 30 ] && { log "MySQL did not become ready. Abort."; exit 1; }
  sleep 3
done

# ---- backup all databases BEFORE building/migrating ----
mkdir -p "$BACKUP_DIR"
BACKUP_FILE="$BACKUP_DIR/db-$(date +%Y%m%d-%H%M%S).sql.gz"
log "Backing up databases -> $BACKUP_FILE"
if compose exec -T mysql mysqldump -uroot -p"${DB_ROOT_PASSWORD:-}" \
      --databases "${DATABASES[@]}" --single-transaction --routines --triggers 2>/dev/null \
      | gzip > "$BACKUP_FILE"; then
  log "Backup done ($(du -h "$BACKUP_FILE" | cut -f1))"
else
  rm -f "$BACKUP_FILE"; BACKUP_FILE=""
  log "Backup skipped (databases not ready yet — likely first deploy)"
fi
# keep only the newest KEEP_BACKUPS
ls -1t "$BACKUP_DIR"/db-*.sql.gz 2>/dev/null | tail -n +"$((KEEP_BACKUPS + 1))" | xargs -r rm -f

# ---- snapshot current images for rollback ----
log "Tagging current images as :previous"
for s in "${IMAGES[@]}"; do
  img="${PROJECT_NAME}-${s}:latest"
  if docker image inspect "$img" >/dev/null 2>&1; then
    docker tag "$img" "${PROJECT_NAME}-${s}:previous"
  fi
done

# ---- build new images (old containers keep running until `up`) ----
log "Building images..."
compose build

# ---- switch to new version ----
log "Starting / updating stack..."
compose up -d --remove-orphans

# ---- health check; rollback on failure ----
log "Health-checking gateway (http://127.0.0.1:${GATEWAY_PORT}/) ..."
ok=0
for i in $(seq 1 "$HEALTH_RETRIES"); do
  if curl -fsS "http://127.0.0.1:${GATEWAY_PORT}/" >/dev/null 2>&1; then ok=1; break; fi
  log "  waiting... ($i/${HEALTH_RETRIES})"; sleep "$HEALTH_DELAY"
done

if [ "$ok" -ne 1 ]; then
  log "Health check FAILED."
  compose ps || true
  rollback
  exit 1
fi

log "Deploy OK. Pruning dangling images only (never -a, never --volumes)."
docker image prune -f >/dev/null 2>&1 || true
# Every deploy leaves build layers behind; drop the least recently used ones. Docker does not count
# layers it calls "shared" towards this limit, so the total on disk stays a few GB above it.
docker builder prune -af --max-used-space 2GB >/dev/null 2>&1 || log "Could not trim the build cache."
DEPLOY_OK=1
log "Done."
