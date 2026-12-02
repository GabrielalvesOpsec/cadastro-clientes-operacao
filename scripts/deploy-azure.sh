#!/usr/bin/env bash
set -euo pipefail

# Deploy automatizado no Azure App Service (Linux Container) usando a imagem
# pública publicada no GitHub Container Registry (GHCR).
# Uso:
#   export MONGODB_URI="mongodb+srv://usuario:senha@cluster.mongodb.net/?retryWrites=true&w=majority"
#   bash scripts/deploy-azure.sh

if [ -z "${MONGODB_URI:-}" ]; then
  echo "Erro: defina a variável de ambiente MONGODB_URI antes de executar." >&2
  echo "Exemplo: export MONGODB_URI='mongodb+srv://usuario:senha@cluster.mongodb.net/?retryWrites=true&w=majority'" >&2
  exit 1
fi

if [[ "$MONGODB_URI" != mongodb://* && "$MONGODB_URI" != mongodb+srv://* ]]; then
  echo "Erro: MONGODB_URI deve começar com 'mongodb://' ou 'mongodb+srv://'." >&2
  exit 1
fi

RG="${AZURE_RESOURCE_GROUP:-rg-cadastro-clientes}"
LOCATION="${AZURE_LOCATION:-brazilsouth}"
PLAN="${AZURE_PLAN:-plan-cadastro-clientes}"
SKU="${AZURE_SKU:-B1}"
APP_NAME="${AZURE_APP_NAME:-cadastro-clientes-gabriel-$RANDOM}"
IMAGE="${DOCKER_IMAGE:-ghcr.io/gabrielalvesopsec/cadastro-clientes-operacao:latest}"
MONGODB_DB="${MONGODB_DB:-operacao}"

echo "==> Verificando autenticação na Azure..."
az account show --query "{Assinatura:name, Usuario:user.name, Estado:state}" -o table

echo "==> Criando Resource Group '$RG' ($LOCATION)..."
az group create --name "$RG" --location "$LOCATION" --output none

echo "==> Criando App Service Plan Linux '$PLAN' (SKU $SKU)..."
az appservice plan create \
  --name "$PLAN" \
  --resource-group "$RG" \
  --is-linux \
  --sku "$SKU" \
  --output none

if az webapp show --name "$APP_NAME" --resource-group "$RG" >/dev/null 2>&1; then
  echo "==> Atualizando container do Web App '$APP_NAME'..."
  az webapp config container set \
    --name "$APP_NAME" \
    --resource-group "$RG" \
    --container-image-name "$IMAGE" \
    --output none
else
  echo "==> Criando Web App '$APP_NAME' com imagem '$IMAGE'..."
  az webapp create \
    --name "$APP_NAME" \
    --resource-group "$RG" \
    --plan "$PLAN" \
    --container-image-name "$IMAGE" \
    --output none
fi

echo "==> Configurando variáveis de ambiente e HTTPS..."
az webapp config appsettings set \
  --name "$APP_NAME" \
  --resource-group "$RG" \
  --settings \
    MONGODB_URI="$MONGODB_URI" \
    MONGODB_DB="$MONGODB_DB" \
    PORT="3000" \
    WEBSITES_PORT="3000" \
    NODE_ENV="production" \
  --output none

az webapp update \
  --name "$APP_NAME" \
  --resource-group "$RG" \
  --https-only true \
  --output none

az webapp config set \
  --name "$APP_NAME" \
  --resource-group "$RG" \
  --always-on true \
  --output none

echo "==> Reiniciando aplicação..."
az webapp restart --name "$APP_NAME" --resource-group "$RG" --output none

URL="https://${APP_NAME}.azurewebsites.net"
echo ""
echo "Deploy concluído! Aguardando subida do container (~30-60s na primeira carga)..."
echo "URL pública: $URL"
echo "Health check: $URL/api/saude"
