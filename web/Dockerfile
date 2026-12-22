# Contexto: raiz do repositório (o package-lock.json é um só).
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY api/package.json api/
COPY web/package.json web/
RUN npm ci -w web --no-audit --no-fund
COPY web web
# O Vite grava a URL da API no build; mudar exige `docker compose up --build`.
ARG VITE_API_URL
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build -w web

FROM nginx:alpine
# A imagem troca ${VITE_API_URL} ao subir, para a CSP só permitir a nossa API.
COPY web/nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/web/dist /usr/share/nginx/html
