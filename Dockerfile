FROM node:24-bookworm-slim AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

FROM base AS source
COPY package*.json ./
RUN npm ci
COPY --chown=node:node next.config.ts tsconfig.json ./
COPY --chown=node:node src ./src
COPY --chown=node:node public ./public

FROM source AS development
RUN chown node:node /app
USER node
EXPOSE 3103
CMD ["npm", "run", "dev", "--", "--hostname", "0.0.0.0"]

FROM source AS build
RUN npm run build

FROM base AS runtime
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3103
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3103
CMD ["node", "server.js"]
