# Base image with Node.js 20
FROM node:20.18-alpine AS base

# Step 1: Install dependencies
FROM base AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci --legacy-peer-deps || npm install --legacy-peer-deps
RUN npm install emoji-mart --legacy-peer-deps --no-save

# Step 2: Build the application
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Build arguments for Next.js (needed at build-time)
ARG NEXT_PUBLIC_API_BASE_URL
ARG APP_URL
ARG PORT=3000

ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production
ENV NEXT_PUBLIC_API_BASE_URL=${NEXT_PUBLIC_API_BASE_URL}
ENV APP_URL=${APP_URL}
ENV PORT=${PORT}

RUN npm run build

# Step 3: Production runner (Ultra-lightweight)
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV HOSTNAME="0.0.0.0"
ENV NODE_OPTIONS="--max-old-space-size=2048"

# Copy standalone build and static files
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

# Dynamic port from environment
EXPOSE ${PORT}

CMD ["node", "server.js"]