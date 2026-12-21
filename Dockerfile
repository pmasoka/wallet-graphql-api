FROM node:22-alpine

WORKDIR /app

RUN apk add --no-cache make \
    && npm install -g npm@11.21.3

# Copy Prisma configuration before npm ci because postinstall runs prisma generate.
COPY package.json package-lock.json ./
COPY prisma.config.ts ./
COPY prisma ./prisma

# Retry temporary registry failures and allow longer downloads.
RUN npm ci --fetch-retries=10 --fetch-retry-mintimeout=20000 --fetch-retry-maxtimeout=120000 --fetch-timeout=900000 --maxsockets=1

# Copy the remaining application source.
COPY . .

# Compile all three NestJS applications.
RUN npm run build

CMD ["node", "dist/apps/wallet-gateway/src/main.js"]
