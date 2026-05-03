FROM node:22-alpine

WORKDIR /app

RUN apk add --no-cache openssl

COPY package*.json ./
RUN npm ci

COPY prisma ./prisma
RUN npx prisma generate

COPY tsconfig.json jest.config.ts ./
COPY src ./src
COPY scripts ./scripts

RUN npm run build

EXPOSE 4000

CMD ["node", "dist/src/server.js"]
