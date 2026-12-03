  FROM node:22-alpine
  WORKDIR /app

  # Lets Node verify the RDS certificate
  ADD https://truststore.pki.rds.amazonaws.com/eu-north-1/eu-north-1-bundle.pem /app/rds-ca.pem
  RUN chmod 644 /app/rds-ca.pem
  ENV NODE_EXTRA_CA_CERTS=/app/rds-ca.pem

  COPY package*.json ./
  RUN npm ci --omit=dev
  COPY *.js schema.sql ./

  USER node
  EXPOSE 3000
  CMD ["node", "server.js"]
