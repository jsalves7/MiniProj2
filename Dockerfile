# Animalec: duas imagens a partir do mesmo Dockerfile.
#   docker build --target backend  -t animalec-backend  .
#   docker build --target frontend -t animalec-frontend .

# ---------- Back-end (Node/Express) ----------
FROM node:20-alpine AS backend
ENV NODE_ENV=production
WORKDIR /app
COPY Back-end_Animalec/package*.json ./
RUN npm ci --omit=dev
COPY Back-end_Animalec/ ./
EXPOSE 8080
USER node
CMD ["node", "app.js"]

# ---------- Front-end: compilação (Vue CLI 4) ----------
FROM node:20-alpine AS frontend-build
# O endereço da API fica gravado no JavaScript durante a compilação.
ARG API_URL=http://localhost:8080
ENV VUE_APP_API_URL=$API_URL
# Vue CLI 4 usa webpack 4, que precisa do fornecedor OpenSSL antigo no Node 17+.
ENV NODE_OPTIONS=--openssl-legacy-provider
WORKDIR /build
COPY Front-end_Animalec/package*.json ./
RUN npm ci
COPY Front-end_Animalec/ ./
RUN npm run build

# ---------- Front-end: servidor estático ----------
FROM nginx:alpine AS frontend
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=frontend-build /build/dist /usr/share/nginx/html
EXPOSE 8081
