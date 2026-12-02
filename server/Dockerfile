# Production Node.js 20 Alpine base image for a lightweight backend container
FROM node:20-alpine

# Set container working directory for application source and Prisma assets
WORKDIR /app

# Install OpenSSL (required by Prisma on Alpine) and curl (for container healthcheck)
# Alpine uses musl libc and omits OpenSSL by default, which Prisma's query/schema engines require
RUN apk add --no-cache openssl curl

# Install production dependencies + Prisma CLI (matching lockfile v6.x) for runtime db push
# Copy manifests first to leverage Docker layer caching when only source code changes
COPY package*.json ./
RUN npm ci --omit=dev && npm install --no-save --no-package-lock prisma@^6.4.1 && npm cache clean --force

# Copy Prisma schema and generate Prisma Client
# Pre-generating Prisma Client at build time avoids runtime codegen overhead
COPY prisma ./prisma
RUN npx prisma generate

# Copy application source and entrypoint script
# Normalize CRLF line endings (from Windows hosts) and grant execute permissions on the entrypoint
COPY src ./src
COPY docker-entrypoint.sh ./docker-entrypoint.sh
RUN sed -i 's/\r$//' /app/docker-entrypoint.sh && chmod +x /app/docker-entrypoint.sh

# Configure production Node environment and API listening port
ENV NODE_ENV=production
ENV PORT=5000

# Document the container's Express HTTP listening port
EXPOSE 5000

# Verify Express and PostgreSQL readiness via the /api/health endpoint
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD curl -fsS http://127.0.0.1:5000/api/health >/dev/null || exit 1

# Run startup DB wait/schema sync before handing PID 1 to the Node.js server
ENTRYPOINT ["/app/docker-entrypoint.sh"]
