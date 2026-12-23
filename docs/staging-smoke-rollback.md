# Staging smoke and rollback

## Automated smoke check

After deploying an image set to staging, open **Actions → staging-smoke → Run workflow**, enter the public base URL, and start the workflow. The check verifies the frontend root and `/healthz`, API liveness and database readiness through the Nginx `/api` proxy, and that an unauthenticated dashboard request is rejected with `401`.

The workflow only checks an already deployed environment. It does not deploy images, run migrations, or change data. Configure the GitHub `staging` environment with any required approval rule before allowing operators to run the check.

Pull requests to `dev` also validate Compose configuration and exercise the smoke script against a local HTTP fixture through `staging-tooling-ci`. This verifies the tooling without contacting staging.

The same check can run from a shell with curl and bash:

```bash
bash scripts/staging-smoke.sh https://staging.example.com
```

## Rollback

Keep the last known-good API and frontend GHCR references from the deployment record. Before rollback, confirm that those API images remain compatible with the current database schema. Never run migration downgrades automatically.

From the staging checkout, restore both immutable image references and verify container health plus the HTTP smoke checks:

```bash
bash scripts/rollback-staging.sh \
  ghcr.io/sebastian0rtega/inventorymanagementsystem:<previous-api-sha> \
  ghcr.io/sebastian0rtega/inventorymanagementsystem:<previous-sha>-frontend
```

The script requires `backend/.env`, defaults to the Compose project `ims-staging`, and accepts `COMPOSE_PROJECT` and `STAGING_BASE_URL` overrides. It pulls the previous images, recreates only `api` and `frontend`, waits for their health checks, and runs the smoke check. It does not roll back the database schema. Record the images, timestamp, operator, and smoke result in the staging execution record.
