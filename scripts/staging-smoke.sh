#!/usr/bin/env bash
set -euo pipefail

base_url="${1:-}"
if [[ -z "$base_url" ]]; then
  echo "Usage: bash scripts/staging-smoke.sh <staging-base-url>" >&2
  exit 2
fi
if [[ ! "$base_url" =~ ^https?:// ]]; then
  echo "Staging base URL must start with http:// or https://" >&2
  exit 2
fi
base_url="${base_url%/}"

check_status() {
  local path="$1"
  local expected="$2"
  local label="$3"
  local body_file
  local status
  body_file="$(mktemp)"
  if ! status="$(curl --silent --show-error --connect-timeout 5 --max-time 15 \
    --output "$body_file" --write-out '%{http_code}' "$base_url$path")"; then
    echo "FAIL $label: request failed" >&2
    cat "$body_file" >&2 || true
    rm -f "$body_file"
    return 1
  fi
  if [[ "$status" != "$expected" ]]; then
    echo "FAIL $label: expected HTTP $expected, got $status" >&2
    cat "$body_file" >&2 || true
    rm -f "$body_file"
    return 1
  fi
  echo "PASS $label (HTTP $status)" >&2
  printf '%s' "$body_file"
}

check_body() {
  local path="$1"
  local expected="$2"
  local label="$3"
  local body_file
  body_file="$(check_status "$path" 200 "$label")"
  if ! grep -Fq "$expected" "$body_file"; then
    echo "FAIL $label: response did not contain expected status" >&2
    cat "$body_file" >&2
    rm -f "$body_file"
    return 1
  fi
  rm -f "$body_file"
}

check_body '/healthz' 'ok' 'frontend liveness'
check_status '/' 200 'frontend entry point' >/dev/null
check_body '/api/health' '"status":"ok"' 'API liveness'
check_body '/api/health/database' '"status":"connected"' 'database readiness'
check_status '/api/dashboard/summary' 401 'protected API route without credentials' >/dev/null