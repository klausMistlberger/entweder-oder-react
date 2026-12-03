FROM node:26.14.0-slim@sha256:0266f6c9d930c7e62881a56f737231ea23fc02b0e96703da0784a09032f71389 AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:26.14.0-alpine@sha256:0b8e30cad39525bc7475b098af04fae90f37a981945a51bc129288087ec9129f AS prod
WORKDIR /app
COPY docker/serve/package.json docker/serve/package-lock.json /opt/serve/
RUN npm ci --prefix /opt/serve --omit=dev
COPY --from=build --chown=node:node /app/dist ./
USER node
EXPOSE 3000
CMD ["/opt/serve/node_modules/.bin/serve", "-s", ".", "-l", "3000"]
