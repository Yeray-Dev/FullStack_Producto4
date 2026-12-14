FROM node:22-slim
WORKDIR /app

COPY backend/package*.json ./
RUN npm ci

COPY backend/src ./src
COPY frontend ./frontend
EXPOSE 4000

CMD ["npm", "start"]
