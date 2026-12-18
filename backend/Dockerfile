# Prompts (IA: Claude, Anthropic) Yeray
# 1. "¿Cómo ajusto el Dockerfile al cambiar el contexto de build a la raíz del repo?"
FROM node:22-slim
WORKDIR /app

COPY backend/package*.json ./
RUN npm ci

COPY backend/src ./src
COPY frontend ./frontend
EXPOSE 4000

CMD ["npm", "start"]
