# Multi-stage Dockerfile for CampusConnect Frontend
FROM node:22-alpine AS builder

WORKDIR /app

# Copy root and frontend package manifests
COPY package*.json ./
COPY frontend/package*.json ./frontend/

# Install dependencies
RUN npm install --workspace=frontend

# Copy frontend source code
COPY frontend ./frontend

# Build Vite SPA
RUN npm run build --workspace=frontend

# Nginx Alpine Production Server
FROM nginx:alpine AS runner

COPY --from=builder /app/frontend/dist /usr/share/nginx/html
COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
