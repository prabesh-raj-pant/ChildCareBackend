FROM node:24-alpine

WORKDIR /app

# Install native dependencies required by sharp
RUN apk add --no-cache vips-dev build-base python3

# Install dependencies
COPY package*.json ./
RUN if [ -f package-lock.json ]; then npm ci --omit=dev; else npm install --production; fi

# Copy source
COPY . .

# Use non-root user
RUN chown -R node:node /app
USER node

ENV NODE_ENV=production
ENV PORT=8000

EXPOSE 8000

CMD ["node", "index.js"]

