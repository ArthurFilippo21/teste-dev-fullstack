# Contexto: raiz do repositório (o package-lock.json é um só).
FROM node:24-alpine
RUN apk add --no-cache openssl
WORKDIR /app
COPY package.json package-lock.json ./
COPY web/package.json web/
COPY api/package.json api/prisma.config.ts api/
COPY api/prisma api/prisma
RUN npm ci -w api --no-audit --no-fund
COPY api api
WORKDIR /app/api
RUN npm run build
USER node
CMD ["sh", "-c", "npm run migrar && npm run seed && exec node dist/src/main.js"]
