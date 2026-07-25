# ── Stage 1: build ──────────────────────────────────────────────────────────
# Builds the Vite app to a single self-contained index.html in /app/dist
FROM node:22-alpine AS builder

WORKDIR /app

# Pass VITE_NEON_API_URL at build time:
#   docker build --build-arg VITE_NEON_API_URL=https://api.example.com/api .
ARG VITE_NEON_API_URL
ENV VITE_NEON_API_URL=${VITE_NEON_API_URL}

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# ── Stage 2: serve ────────────────────────────────────────────────────────────
# Serves the built single-file bundle with nginx.
# NOTE: If you're deploying to Cloudflare Pages, you don't need this image —
# point Cloudflare Pages at your repo with build command "npm run build" and
# output directory "dist", and set VITE_NEON_API_URL as a CF Pages env var.
FROM nginx:alpine AS production

COPY --from=builder /app/dist /usr/share/nginx/html

# SPA fallback: all routes serve index.html
RUN printf 'server {\n\
    listen 80;\n\
    root /usr/share/nginx/html;\n\
    index index.html;\n\
    location / {\n\
        try_files $uri $uri/ /index.html;\n\
    }\n\
}\n' > /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
