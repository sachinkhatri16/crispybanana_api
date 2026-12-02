# Stage 1 (Builder): compile the React + Vite SPA bundle inside a Node.js 20 Alpine image
FROM node:20-alpine AS builder

WORKDIR /app

# Install frontend dependencies cleanly from package-lock.json before copying app source for layer caching
COPY package*.json ./
RUN npm ci

# Copy all client source files into the builder stage
COPY . .

# Inject build-time Vite API base path (defaults to /api for same-origin Nginx reverse proxying)
ARG VITE_API_URL=/api
ENV VITE_API_URL=$VITE_API_URL

# Produce minified static production assets in /app/dist
RUN npm run build

# Stage 2 (Runtime): lightweight Nginx Alpine image serving only the compiled static bundle (no Node/devDeps)
FROM nginx:1.27-alpine

# Install custom Nginx SPA fallback and /api/ reverse-proxy configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf
# Copy compiled static assets from the builder stage into Nginx's web root
COPY --from=builder /app/dist /usr/share/nginx/html

# Expose HTTP port 80 inside the container
EXPOSE 80

# Probe Nginx root endpoint to confirm the static server is responding
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -q --spider http://127.0.0.1:80/ || exit 1

# Keep Nginx running in the foreground as PID 1 so Docker monitors container lifecycle properly
CMD ["nginx", "-g", "daemon off;"]
