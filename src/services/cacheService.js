const Redis = require('ioredis');

class CacheService {
  constructor() {
    this.redis = null;
    this.isConnected = false;
    this.init();
  }

  async init() {
    // Se Redis estiver desabilitado via variável de ambiente
    if (process.env.DISABLE_REDIS === 'true') {
      console.log('⚠️ Redis desabilitado via DISABLE_REDIS');
      this.isConnected = false;
      return;
    }

    try {
      const redisConfig = {
        host: process.env.REDIS_HOST || 'localhost',
        port: process.env.REDIS_PORT || 6379,
        password: process.env.REDIS_PASSWORD || undefined,
        db: process.env.REDIS_DB || 0,
        retryDelayOnFailover: 100,
        maxRetriesPerRequest: 3,
        lazyConnect: true,
        keepAlive: 30000,
        connectTimeout: 10000,
        commandTimeout: 5000,
        // Configurações para alta disponibilidade
        enableOfflineQueue: false,
        maxRetriesPerRequest: null,
      };

      // Se estiver usando Redis URL (para produção)
      if (process.env.REDIS_URL) {
        this.redis = new Redis(process.env.REDIS_URL, {
          ...redisConfig,
          tls: process.env.REDIS_TLS === 'true' ? {} : undefined
        });
      } else {
        this.redis = new Redis(redisConfig);
      }

      // Event listeners
      this.redis.on('connect', () => {
        console.log('✅ Redis conectado');
        this.isConnected = true;
      });

      this.redis.on('error', (err) => {
        console.warn('⚠️ Redis não disponível:', err.message);
        this.isConnected = false;
      });

      this.redis.on('close', () => {
        console.log('🔌 Conexão Redis fechada');
        this.isConnected = false;
      });

      this.redis.on('reconnecting', () => {
        console.log('🔄 Reconectando ao Redis...');
      });

      // Conectar com timeout
      const connectPromise = this.redis.connect();
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Timeout de conexão Redis')), 5000);
      });
      
      await Promise.race([connectPromise, timeoutPromise]);
      
    } catch (error) {
      console.warn('⚠️ Redis não disponível, continuando sem cache:', error.message);
      this.isConnected = false;
      if (this.redis) {
        this.redis.disconnect();
        this.redis = null;
      }
    }
  }

  // Verificar se o Redis está disponível
  isAvailable() {
    return this.isConnected && this.redis && this.redis.status === 'ready';
  }

  // Obter valor do cache
  async get(key) {
    if (!this.isAvailable()) {
      console.warn('⚠️ Redis não disponível para GET:', key);
      return null;
    }

    try {
      const value = await this.redis.get(key);
      return value ? JSON.parse(value) : null;
    } catch (error) {
      console.error('❌ Erro ao obter do cache:', error.message);
      return null;
    }
  }

  // Definir valor no cache
  async set(key, value, ttlSeconds = 300) {
    if (!this.isAvailable()) {
      console.warn('⚠️ Redis não disponível para SET:', key);
      return false;
    }

    try {
      const serializedValue = JSON.stringify(value);
      await this.redis.setex(key, ttlSeconds, serializedValue);
      return true;
    } catch (error) {
      console.error('❌ Erro ao definir cache:', error.message);
      return false;
    }
  }

  // Deletar do cache
  async del(key) {
    if (!this.isAvailable()) {
      console.warn('⚠️ Redis não disponível para DEL:', key);
      return false;
    }

    try {
      await this.redis.del(key);
      return true;
    } catch (error) {
      console.error('❌ Erro ao deletar do cache:', error.message);
      return false;
    }
  }

  // Deletar múltiplas chaves por padrão
  async delPattern(pattern) {
    if (!this.isAvailable()) {
      console.warn('⚠️ Redis não disponível para DEL pattern:', pattern);
      return false;
    }

    try {
      const keys = await this.redis.keys(pattern);
      if (keys.length > 0) {
        await this.redis.del(...keys);
      }
      return true;
    } catch (error) {
      console.error('❌ Erro ao deletar padrão do cache:', error.message);
      return false;
    }
  }

  // Incrementar contador
  async incr(key, ttlSeconds = 3600) {
    if (!this.isAvailable()) {
      console.warn('⚠️ Redis não disponível para INCR:', key);
      return 1;
    }

    try {
      const value = await this.redis.incr(key);
      if (value === 1) {
        await this.redis.expire(key, ttlSeconds);
      }
      return value;
    } catch (error) {
      console.error('❌ Erro ao incrementar contador:', error.message);
      return 1;
    }
  }

  // Verificar se chave existe
  async exists(key) {
    if (!this.isAvailable()) {
      return false;
    }

    try {
      const exists = await this.redis.exists(key);
      return exists === 1;
    } catch (error) {
      console.error('❌ Erro ao verificar existência:', error.message);
      return false;
    }
  }

  // Obter TTL de uma chave
  async ttl(key) {
    if (!this.isAvailable()) {
      return -1;
    }

    try {
      return await this.redis.ttl(key);
    } catch (error) {
      console.error('❌ Erro ao obter TTL:', error.message);
      return -1;
    }
  }

  // Limpar todo o cache (usar com cuidado)
  async flush() {
    if (!this.isAvailable()) {
      console.warn('⚠️ Redis não disponível para FLUSH');
      return false;
    }

    try {
      await this.redis.flushdb();
      console.log('🧹 Cache Redis limpo');
      return true;
    } catch (error) {
      console.error('❌ Erro ao limpar cache:', error.message);
      return false;
    }
  }

  // Método para limpar todo o cache
  async flushall() {
    if (!this.isAvailable()) {
      console.warn('⚠️ Redis não disponível para FLUSHALL');
      return false;
    }

    try {
      await this.redis.flushall();
      console.log('🧹 Todo o cache Redis limpo');
      return true;
    } catch (error) {
      console.error('❌ Erro ao limpar todo o cache:', error.message);
      return false;
    }
  }

  // Obter estatísticas do cache
  async getStats() {
    if (!this.isAvailable()) {
      return { connected: false };
    }

    try {
      const info = await this.redis.info('memory');
      const dbsize = await this.redis.dbsize();
      
      return {
        connected: true,
        keys: dbsize,
        memory: this.parseRedisInfo(info),
        status: this.redis.status
      };
    } catch (error) {
      console.error('❌ Erro ao obter estatísticas:', error.message);
      return { connected: false, error: error.message };
    }
  }

  // Parser para informações do Redis
  parseRedisInfo(info) {
    const lines = info.split('\r\n');
    const memory = {};
    
    lines.forEach(line => {
      if (line.includes(':')) {
        const [key, value] = line.split(':');
        if (key.includes('memory')) {
          memory[key] = value;
        }
      }
    });
    
    return memory;
  }

  // Fechar conexão
  async disconnect() {
    if (this.redis) {
      await this.redis.quit();
      console.log('👋 Redis desconectado');
    }
  }
}

// Singleton instance
const cacheService = new CacheService();

module.exports = cacheService;