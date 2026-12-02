FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:1.29-alpine
COPY --from=build /app/dist/gymflow/browser /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
