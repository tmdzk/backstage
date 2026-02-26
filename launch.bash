podman stop backstage
podman rm backstage
yarn install --immutable
yarn workspace backend build
yarn workspace app build
podman build  -f dockerfile.prod -t backstage-prod .
podman run -d \
  --name backstage \
  -p 7007:7007 \
  -e BACKEND_AUTH_SECRET='backend-password' \
  -e AUTH_SESSION_SECRET='another-long-random' \
  -e AUTOMATION_API_BASE_URL='http://my-private-api:8080' \
  -e AUTOMATION_API_TOKEN='my-token' \
  -v "$PWD/pas_catalog:/app/pas_catalog:Z" \
  -v backstage_data:/app/data:Z \
  -v "$PWD/app-config.yaml:/app/app-config.yaml:Z" \
  backstage-prod
