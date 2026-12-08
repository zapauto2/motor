# Сборка
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Переменные NEXT_PUBLIC_* встраиваются в сборку — передайте их через --build-arg или .env
ARG NEXT_PUBLIC_SITE_URL NEXT_PUBLIC_PHONE NEXT_PUBLIC_PHONE_DISPLAY NEXT_PUBLIC_WHATSAPP NEXT_PUBLIC_TELEGRAM NEXT_PUBLIC_YM_ID
ENV NEXT_TELEMETRY_DISABLED=1 BUILD_STANDALONE=1
RUN npm run build

# Запуск
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
USER node
EXPOSE 3000
CMD ["node", "server.js"]
