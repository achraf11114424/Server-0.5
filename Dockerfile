FROM node:24-slim

WORKDIR /app

COPY package*.json ./

RUN npm ci

COPY . .

RUN npm run build && npm prune --omit=dev

# Railway TCP proxy target fallback. Local source runs default to 12345 unless
# GAMEPLAY_PORT is set explicitly.
EXPOSE 8788

CMD [ "node", "dist/src/main.js" ]
