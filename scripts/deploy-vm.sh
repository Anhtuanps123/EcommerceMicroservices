#!/usr/bin/env bash
# Chạy trên VM: kéo image GHCR (build sẵn trên GitHub Actions) → migrate → up
#   bash scripts/deploy-vm.sh                    # IMAGE_TAG=latest
#   IMAGE_TAG=<commit sha> bash scripts/deploy-vm.sh
# Env tuỳ chọn: SKIP_PULL=1 (bỏ git pull), EXTRA_ENV_FILE=<file .env thứ 2>
# Cần: infrastructure/.env production, đã `docker login ghcr.io` (PAT read:packages)
set -euo pipefail

# Bọc trong main để bash đọc hết file trước khi chạy (git pull có thể sửa chính file này)
main() {
  cd "$(dirname "$0")/.."

  # Lấy file compose / script mới
  if [ "${SKIP_PULL:-}" != 1 ]; then
    git pull --ff-only
  fi

  cd infrastructure
  export IMAGE_TAG="${IMAGE_TAG:-latest}"
  local env_args=()
  if [ -n "${EXTRA_ENV_FILE:-}" ]; then
    env_args=(--env-file .env --env-file "$EXTRA_ENV_FILE")
  fi
  local dc=(docker compose "${env_args[@]}" -f docker-compose.yml -f docker-compose.prod.yml -f docker-compose.ghcr.yml --profile app)

  echo "==> Kéo image tag $IMAGE_TAG"
  "${dc[@]}" pull --quiet

  echo "==> Migrate"
  for m in auth-migrate product-migrate order-migrate realtime-migrate; do
    "${dc[@]}" run --rm "$m"
  done

  echo "==> Khởi động"
  "${dc[@]}" up -d --no-build

  # Dangling + image GHCR của repo không còn container dùng (tag SHA cũ)
  echo "==> Dọn image cũ"
  docker image prune -f
  docker image prune -af --filter "label=org.opencontainers.image.source=https://github.com/Anhtuanps123/EcommerceMicroservices"

  "${dc[@]}" ps
}

main "$@"
