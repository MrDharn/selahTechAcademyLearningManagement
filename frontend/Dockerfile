FROM node:20-alpine AS build_stage
WORKDIR /application
COPY package.json package-lock.json* ./
RUN npm install
COPY . .
# Optional: browser error monitoring. Baked into the site at build time (docker compose passes it as a build argument).
ARG VITE_SENTRY_DSN=
ENV VITE_SENTRY_DSN=$VITE_SENTRY_DSN
RUN npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build_stage /application/dist /usr/share/nginx/html
EXPOSE 80
