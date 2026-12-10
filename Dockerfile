FROM node:18-slim
WORKDIR /app
COPY package.json ./package.json
COPY server.js ./server.js
RUN npm install --omit=dev
EXPOSE 3000
CMD ["node", "server.js"]
