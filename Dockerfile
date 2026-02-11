FROM node:24-alpine

WORKDIR /app

# Copy Backend package files and install
COPY Backend/package*.json ./Backend/
WORKDIR /app/Backend
RUN npm install --production --ignore-scripts && \
    npm install --os=linux --cpu=x64 --libc=musl sharp

# Copy full source
WORKDIR /app
COPY . .

# Use non-root user
RUN chown -R node:node /app
USER node

ENV NODE_ENV=production
ENV PORT=8000

EXPOSE 8000

WORKDIR /app/Backend
CMD ["node", "index.js"]

