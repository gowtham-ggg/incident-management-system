FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY tsconfig.json ./
COPY src ./src

RUN npm run build

ENV TARGET_API_URL=http://backend:4000/api/signals

CMD ["npm", "run", "scenario:mixed-load"]
