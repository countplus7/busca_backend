const cacheService = require('../services/cacheService');
const crypto = require('crypto');

class SmartCache {
  constructor() {
    this.defaultTTL = 300; // 5 minutos
    this.cacheStrategies = {
      'properties': { ttl: 600, invalidateOn: ['POST', 'PUT', 'DELETE'] },
      'users': { ttl: 1800, invalidateOn: ['PUT', 'DELETE'] },
      'news': { ttl: 3600, invalidateOn: ['POST', 'PUT', 'DELETE'] },
      'search': { ttl: 300, invalidateOn: [] },
      'featured': { ttl: 1800, invalidateOn: ['POST', 'PUT', 'DELETE'] },
      'statistics': { ttl: 900, invalidateOn: ['POST', 'PUT', 'DELETE'] }
    };
  }

  // Gerar chave de cache baseada na requisição
  generateCacheKey(req, prefix = '') {
    const url = req.originalUrl || req.url;
    const method = req.method;
    const query = JSON.stringify(req.query || {});
    const userId = req.user?.id || 'anonymous';
    const userRole = req.user?.role || 'guest';
    
    // Incluir parâmetros relevantes para diferenciação
    const keyData = `${method}:${url}:${query}:${userId}:${userRole}`;
    const hash = crypto.createHash('md5').update(keyData).digest('hex');
    
    return prefix ? `${prefix}:${hash}` : `cache:${hash}`;
  }

  // Determinar estratégia de cache baseada na rota
  getCacheStrategy(req) {
    const path = req.route?.path || req.path || '';
    
    // Mapear rotas para estratégias
    if (path.includes('/properties')) {
      if (path.includes('/featured')) return this.cacheStrategies.featured;
      if (path.includes('/search')) return this.cacheStrategies.search;
      return this.cacheStrategies.properties;
    }
    
    if (path.includes('/users')) return this.cacheStrategies.users;
    if (path.includes('/news')) return this.cacheStrategies.news;
    if (path.includes('/statistics') || path.includes('/stats')) return this.cacheStrategies.statistics;
    
    // Estratégia padrão
    return { ttl: this.defaultTTL, invalidateOn: ['POST', 'PUT', 'DELETE'] };
  }

  // Middleware para cache de leitura (GET)
  cacheGet(options = {}) {
    return async (req, res, next) => {
      // Só cachear requisições GET
      if (req.method !== 'GET') {
        return next();
      }

      // Verificar se deve pular cache
      if (this.shouldSkipCache(req)) {
        return next();
      }

      try {
        const strategy = options.strategy || this.getCacheStrategy(req);
        const cacheKey = this.generateCacheKey(req, options.prefix);
        
        // Tentar obter do cache
        const cachedData = await cacheService.get(cacheKey);
        
        if (cachedData) {
          // Cache hit
          res.set({
            'X-Cache': 'HIT',
            'X-Cache-Key': cacheKey,
            'Cache-Control': `public, max-age=${strategy.ttl}`
          });
          
          return res.json(cachedData);
        }
        
        // Cache miss - interceptar resposta
        const originalJson = res.json;
        res.json = function(data) {
          // Só cachear respostas de sucesso
          if (res.statusCode >= 200 && res.statusCode < 300) {
            // Cachear de forma assíncrona para não bloquear resposta
            setImmediate(async () => {
              try {
                await cacheService.set(cacheKey, data, strategy.ttl);
              } catch (error) {
                console.error('❌ Erro ao salvar no cache:', error.message);
              }
            });
          }
          
          // Headers de cache miss
          res.set({
            'X-Cache': 'MISS',
            'X-Cache-Key': cacheKey,
            'Cache-Control': `public, max-age=${strategy.ttl}`
          });
          
          return originalJson.call(this, data);
        };
        
        next();
        
      } catch (error) {
        console.error('❌ Erro no middleware de cache:', error.message);
        next();
      }
    };
  }

  // Middleware para invalidação de cache
  invalidateCache(options = {}) {
    return async (req, res, next) => {
      const strategy = options.strategy || this.getCacheStrategy(req);
      
      // Verificar se deve invalidar cache para este método
      if (!strategy.invalidateOn.includes(req.method)) {
        return next();
      }

      // Interceptar resposta para invalidar após sucesso
      const originalJson = res.json;
      res.json = function(data) {
        // Só invalidar em caso de sucesso
        if (res.statusCode >= 200 && res.statusCode < 300) {
          setImmediate(async () => {
            try {
              await smartCache.invalidateRelatedCache(req, options);
            } catch (error) {
              console.error('❌ Erro ao invalidar cache:', error.message);
            }
          });
        }
        
        return originalJson.call(this, data);
      };
      
      next();
    };
  }

  // Invalidar cache relacionado
  async invalidateRelatedCache(req, options = {}) {
    const patterns = this.getInvalidationPatterns(req, options);
    
    for (const pattern of patterns) {
      try {
        await cacheService.delPattern(pattern);
        console.log(`🧹 Cache invalidado: ${pattern}`);
      } catch (error) {
        console.error(`❌ Erro ao invalidar padrão ${pattern}:`, error.message);
      }
    }
  }

  // Obter padrões de invalidação baseados na rota
  getInvalidationPatterns(req, options) {
    const patterns = [];
    const path = req.route?.path || req.path || '';
    
    if (options.patterns) {
      return options.patterns;
    }
    
    // Padrões baseados na rota
    if (path.includes('/properties')) {
      patterns.push('cache:*properties*');
      patterns.push('cache:*featured*');
      patterns.push('cache:*search*');
      patterns.push('cache:*statistics*');
    }
    
    if (path.includes('/users')) {
      patterns.push('cache:*users*');
      patterns.push('cache:*statistics*');
    }
    
    if (path.includes('/news')) {
      patterns.push('cache:*news*');
    }
    
    // Se nenhum padrão específico, invalidar cache geral
    if (patterns.length === 0) {
      patterns.push('cache:*');
    }
    
    return patterns;
  }

  // Verificar se deve pular cache
  shouldSkipCache(req) {
    // Headers que indicam para não usar cache
    const cacheControl = req.get('Cache-Control');
    if (cacheControl && (cacheControl.includes('no-cache') || cacheControl.includes('no-store'))) {
      return true;
    }
    
    // Query parameter para forçar refresh
    if (req.query.refresh === 'true' || req.query.nocache === 'true') {
      return true;
    }
    
    // Requisições com autenticação sensível
    if (req.path.includes('/auth/') || req.path.includes('/admin/')) {
      return true;
    }
    
    // DESABILITAR CACHE PARA ROTAS DE USUÁRIOS E PLANOS
    if (req.path.includes('/users') || req.path.includes('/plans')) {
      return true;
    }
    
    // Uploads e downloads
    if (req.path.includes('/upload') || req.path.includes('/download')) {
      return true;
    }
    
    return false;
  }

  // Cache manual para uso em controllers
  async get(key, fallbackFn, ttl = this.defaultTTL) {
    try {
      // Tentar obter do cache
      let data = await cacheService.get(key);
      
      if (data === null && fallbackFn) {
        // Cache miss - executar função fallback
        data = await fallbackFn();
        
        if (data !== null && data !== undefined) {
          // Salvar no cache
          await cacheService.set(key, data, ttl);
        }
      }
      
      return data;
    } catch (error) {
      console.error('❌ Erro no cache manual:', error.message);
      
      // Em caso de erro, executar fallback se disponível
      if (fallbackFn) {
        return await fallbackFn();
      }
      
      return null;
    }
  }

  // Invalidar cache manual
  async invalidate(keyOrPattern) {
    try {
      if (keyOrPattern.includes('*')) {
        await cacheService.delPattern(keyOrPattern);
      } else {
        await cacheService.del(keyOrPattern);
      }
      return true;
    } catch (error) {
      console.error('❌ Erro ao invalidar cache manual:', error.message);
      return false;
    }
  }

  // Middleware combinado (cache + invalidação)
  middleware(options = {}) {
    return [
      this.cacheGet(options),
      this.invalidateCache(options)
    ];
  }

  // Estatísticas de cache
  async getStats() {
    try {
      const cacheStats = await cacheService.getStats();
      
      return {
        ...cacheStats,
        strategies: Object.keys(this.cacheStrategies).length,
        availableStrategies: Object.keys(this.cacheStrategies),
        smartCache: {
          enabled: true,
          strategiesCount: Object.keys(this.cacheStrategies).length
        }
      };
    } catch (error) {
      console.error('❌ Erro ao obter estatísticas do smart cache:', error);
      return {
        connected: false,
        error: error.message,
        smartCache: {
          enabled: false,
          strategiesCount: 0
        }
      };
    }
  }
}

// Singleton instance
const smartCache = new SmartCache();

module.exports = smartCache;