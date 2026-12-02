FROM node:20-alpine

WORKDIR /app

# Install OpenSSL (required by Prisma on Alpine) and curl (for container healthcheck)
RUN apk add --no-cache openssl curl

# Install production dependencies + Prisma CLI (matching lockfile v6.x) for runtime db push
COPY package*.json ./
RUN npm ci --omit=dev && npm install --no-save --no-package-lock prisma@^6.4.1 && npm cache clean --force

# Copy Prisma schema and generate Prisma Client
COPY prisma ./prisma
RUN npx prisma generate

# Copy application source and entrypoint script
COPY src ./src
COPY docker-entrypoint.sh ./docker-entrypoint.sh
RUN sed -i 's/\r$//' /app/docker-entrypoint.sh && chmod +x /app/docker-entrypoint.sh

ENV NODE_ENV=production
ENV PORT=5000

EXPOSE 5000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD curl -fsS http://127.0.0.1:5000/api/health >/dev/null || exit 1

ENTRYPOINT ["/app/docker-entrypoint.sh"]
