# stage 1: build the react app to plain static files
FROM node:22-alpine AS build

WORKDIR /app

# package files first, so npm ci is cached when only code changes
COPY src/frontend/package.json src/frontend/package-lock.json ./
RUN npm ci

COPY src/frontend/ .
RUN npm run build


# stage 2: nginx with the built app inside
FROM owasp/modsecurity-crs:4.31.0-nginx-alpine-202612100312

COPY docker/nginx/nginx.conf /etc/nginx/templates/conf.d/default.conf.template

COPY docker/nginx/modsecurity/REQUEST-900-EXCLUSION-RULES-BEFORE-CRS.conf /etc/modsecurity.d/owasp-crs/rules/

# only the result of the build, no node and no sources
COPY --from=build /app/dist /usr/share/nginx/html
