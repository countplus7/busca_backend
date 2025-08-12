# Multi-stage build para otimização
FROM node:18-alpine AS base

# Instalar dependências do sistema
RUN apk add --no-cache dumb-init

# Criar usuário não-root para segurança
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nodejs -u 1001

# Definir diretório de trabalho
WORKDIR /app

# Copiar arquivos de dependências
COPY package*.json ./

# Stage de dependências
FROM base AS deps
RUN npm ci --only=production && npm cache clean --force

# Stage de desenvolvimento (para debugging)
FROM base AS dev
RUN npm ci
COPY . .
USER nodejs
EXPOSE 5000
CMD ["dumb-init", "npm", "run", "dev"]

# Stage de produção
FROM base AS production

# Copiar dependências do stage anterior
COPY --from=deps --chown=nodejs:nodejs /app/node_modules ./node_modules

# Copiar código fonte
COPY --chown=nodejs:nodejs . .

# Criar diretório de uploads
RUN mkdir -p uploads && chown nodejs:nodejs uploads

# Configurar variáveis de ambiente para produção
ENV NODE_ENV=production
ENV NODE_OPTIONS="--max-old-space-size=1024"

# Mudar para usuário não-root
USER nodejs

# Expor porta
EXPOSE 5000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node healthcheck.js

# Comando de inicialização com dumb-init para gerenciamento de processos
CMD ["dumb-init", "node", "src/server.js"]