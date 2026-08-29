FROM node:22-slim AS builder

WORKDIR /app

# Install dependencies first for better caching
COPY frontend/package.json frontend/package-lock.json ./
RUN npm install --legacy-peer-deps

# Copy the rest of the frontend source code and build
COPY frontend/ ./
RUN npm run build

# Use Nginx to serve the static files
FROM nginx:alpine
COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

# Expose port
EXPOSE 80

# Start Nginx
CMD ["nginx", "-g", "daemon off;"]
