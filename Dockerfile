FROM node:alpine
WORKDIR /app
COPY server.mjs package.json ./
CMD ["node", "server.mjs"]
