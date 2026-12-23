#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 2 ]]; then
  echo "Usage: bash scripts/rollback-staging.sh <previous-api-image> <previous-frontend-image>" >&2
  exit 2
fi

previous_api_image="$1"
previous_frontend_image="$2"
image_prefix="ghcr.io/sebastian0rtega/inventorymanagementsystem:"
api_tag="${previous_api_image#"$image_prefix"}"
frontend_tag="${previous_frontend_image#"$image_prefix"}"
if [[ "$api_tag" == "$previous_api_image" || ! "$api_tag" =~ ^[a-f0-9]{40}$ ]]; then
  echo "Previous API image must use the immutable 40-character Git SHA tag." >&2
  exit 2
fi
if [[ "$frontend_tag" == "$previous_frontend_image" || ! "$frontend_tag" =~ ^[a-f0-9]{40}-frontend$ ]]; then
  echo "Previous frontend image must use the immutable <40-character-sha>-frontend tag." >&2
  exit 2
fi

project="${COMPOSE_PROJECT:-ims-staging}"
compose=(docker compose --project-name "$project" --env-file backend/.env)
export API_IMAGE="$previous_api_image"
export FRONTEND_IMAGE="$previous_frontend_image"

wait_healthy() {
  local service="$1"
  local container_id=""
  local state=""
  for attempt in $(seq 1 45); do
    container_id="$("${compose[@]}" ps -q "$service")"
    if [[ -n "$container_id" ]]; then
      state="$(docker inspect --format='{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "$container_id")"
      if [[ "$state" == healthy ]]; then
        echo "PASS $service recovered healthy"
        return 0
      fi
      if [[ "$state" == exited || "$state" == unhealthy || "$state" == dead ]]; then
        echo "FAIL $service entered state $state" >&2
        "${compose[@]}" logs --tail=80 "$service" >&2 || true
        return 1
      fi
    fi
    sleep 2
  done
  echo "FAIL timed out waiting for $service (last state: ${state:-missing})" >&2
  "${compose[@]}" logs --tail=80 "$service" >&2 || true
  return 1
}

printf 'Restoring API image: %s\nRestoring frontend image: %s\n' "$previous_api_image" "$previous_frontend_image"
"${compose[@]}" pull api frontend
"${compose[@]}" up -d --no-build --no-deps api frontend
wait_healthy api
wait_healthy frontend
bash scripts/staging-smoke.sh "${STAGING_BASE_URL:-http://localhost:8080}"
"${compose[@]}" ps