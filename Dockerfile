FROM node:22-alpine AS build
WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

FROM node:22-alpine
LABEL org.opencontainers.image.source="https://github.com/GabrielalvesOpsec/cadastro-clientes-operacao"
WORKDIR /app/server
COPY server/package*.json ./
RUN npm ci --omit=dev
COPY server/ ./
COPY dados/ /app/dados/
COPY --from=build /app/client/dist /app/client/dist
ENV NODE_ENV=production
EXPOSE 3000
CMD ["sh", "-c", "npm run restaurar && npm start"]
