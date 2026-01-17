FROM node:20-alpine

WORKDIR /app

COPY package*.json ./

# Install all dependencies (including devDependencies) to allow building
RUN npm ci

COPY . .

# Build the application
RUN npm run build

EXPOSE 3000

CMD ["npm", "start"]
