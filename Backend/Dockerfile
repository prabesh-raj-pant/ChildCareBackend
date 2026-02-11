FROM node:24-alpine

WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm install --production --ignore-scripts && \
    npm install --os=linux --cpu=x64 --libc=musl sharp

# Copy source
COPY . .

# Use non-root user
RUN chown -R node:node /app
USER node

ENV NODE_ENV=production
ENV PORT=8000

EXPOSE 8000

CMD ["node", "index.js"]

