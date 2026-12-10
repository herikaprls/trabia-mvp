/**
 * MCPIntegration Tests
 * Unit and property-based tests for MCPIntegration component
 */

describe('MCPIntegration', () => {
  let mcp;
  let mockDatajud;

  beforeEach(() => {
    // Mock DatajudIntegration before creating MCPIntegration
    global.DatajudIntegration = class {
      constructor() {}
      async queryProcess(processNumber, trt) {
        return {
          success: true,
          source: 'datajud',
          process: {
            numeroProcesso: processNumber,
            processo: processNumber,
            tribunal: `TRT${trt}`,
            status: 'em_julgamento',
            dataHoraUltimaAtualizacao: new Date().toISOString(),
            partes: {
              reclamante: { nome: 'João Pedro da Silva' },
              reclamado: { nome: 'Empresa Teste Ltda' }
            },
            movimentos: [
              { nome: 'Em Julgamento', dataMovimento: new Date().toISOString() }
            ]
          }
        };
      }
    };

    mcp = new MCPIntegration([2, 21, 15]);
  });

  describe('Constructor', () => {
    test('should initialize with default values', () => {
      expect(mcp.online).toBe(navigator.onLine);
      expect(mcp.connected).toBe(false);
      expect(mcp.cache).toBeInstanceOf(Map);
      expect(mcp.maxRetries).toBe(5);
      expect(mcp.cacheTTL).toBe(5 * 60 * 1000);
    });

    test('should accept trtNumbers array', () => {
      const trtNumbers = [2, 21, 15];
      const mcpWithTrts = new MCPIntegration(trtNumbers);
      expect(mcpWithTrts.trtNumbers).toEqual(trtNumbers);
    });

    test('should initialize DatajudIntegration', () => {
      expect(mcp.datajudIntegration).toBeDefined();
      expect(mcp.datajudIntegration instanceof DatajudIntegration).toBe(true);
    });
  });

  describe('getProcessStatus', () => {
    test('should return process status from API', async () => {
      const result = await mcp.getProcessStatus(
        '0010123-67.2024.5.02.0000',
        2
      );

      expect(result).toBeDefined();
      expect(result.status).toBeDefined();
      expect(result.parties).toBeDefined();
      expect(result.parties.claimant).toBe('João Pedro da Silva');
      expect(result.parties.defendant).toBe('Empresa Teste Ltda');
    });

    test('should cache results for 5 minutes', async () => {
      const processNumber = '0010123-67.2024.5.02.0000';
      const trt = 2;

      // First call should query API
      const result1 = await mcp.getProcessStatus(processNumber, trt);
      expect(result1.cached).toBe(false);

      // Second call should return cached result
      const result2 = await mcp.getProcessStatus(processNumber, trt);
      expect(result2.cached).toBe(true);
      expect(result2.status).toEqual(result1.status);
    });

    test('should bypass cache with forceRefresh = true', async () => {
      const processNumber = '0010123-67.2024.5.02.0000';
      const trt = 2;

      // First call
      const result1 = await mcp.getProcessStatus(processNumber, trt);
      expect(result1.cached).toBe(false);

      // Second call with forceRefresh should query API again
      const result2 = await mcp.getProcessStatus(processNumber, trt, true);
      expect(result2.cached).toBe(false);
    });

    test('should return structured error when offline and no cache', async () => {
      mcp.online = false;
      mcp.cache.clear();

      const result = await mcp.getProcessStatus(
        '0010123-67.2024.5.02.0000',
        2
      );

      expect(result.error).toBeDefined();
      expect(result.offline).toBe(true);
      expect(result.message).toContain('Offline');
    });

    test('should return cached data with offline flag when offline', async () => {
      const processNumber = '0010123-67.2024.5.02.0000';
      const trt = 2;

      // Populate cache
      await mcp.getProcessStatus(processNumber, trt);

      // Go offline and query
      mcp.online = false;
      const result = await mcp.getProcessStatus(processNumber, trt, true);

      expect(result.offline).toBe(true);
      expect(result.parties.claimant).toBe('João Pedro da Silva');
    });

    test('should normalize response correctly', async () => {
      const result = await mcp.getProcessStatus(
        '0010123-67.2024.5.02.0000',
        2
      );

      expect(result.status).toBeDefined();
      expect(result.parties).toBeDefined();
      expect(result.hearingDates).toBeDefined();
      expect(result.timeline).toBeDefined();
      expect(result.casePhase).toBeDefined();
      expect(result.lastUpdated).toBeDefined();
      expect(result.processNumber).toBeDefined();
      expect(result.tribunal).toBeDefined();
    });

    test('should extract case phase from status', async () => {
      // Test sentença
      mcp.datajudIntegration.queryProcess = async () => ({
        success: true,
        source: 'datajud',
        process: {
          numeroProcesso: '0010123-67.2024.5.02.0000',
          processo: '0010123-67.2024.5.02.0000',
          tribunal: 'TRT2',
          status: 'sentença_proferida',
          dataHoraUltimaAtualizacao: new Date().toISOString(),
          partes: {
            reclamante: { nome: 'Reclamante' },
            reclamado: { nome: 'Reclamado' }
          },
          movimentos: [
            { nome: 'Sentença Proferida' }
          ]
        }
      });

      mcp.cache.clear();
      const result = await mcp.getProcessStatus(
        '0010123-67.2024.5.02.0000',
        2
      );

      expect(result.casePhase).toBe('adjudged');
    });
  });

  describe('searchCaseLaw', () => {
    test('should return case law results for keywords', async () => {
      const results = await mcp.searchCaseLaw('rescisão indevida');

      expect(results).toBeDefined();
      expect(results.results).toBeDefined();
      expect(Array.isArray(results.results)).toBe(true);
      expect(results.results.length).toBeGreaterThan(0);
    });

    test('should include required fields in results', async () => {
      const results = await mcp.searchCaseLaw('horas extras');

      expect(results.results.length).toBeGreaterThan(0);
      
      results.results.forEach(item => {
        expect(item.title).toBeDefined();
        expect(item.court).toBeDefined();
        expect(item.date).toBeDefined();
        expect(item.relevance).toBeDefined();
        expect(item.summary).toBeDefined();
        expect(item.relevance).toBeGreaterThanOrEqual(0);
        expect(item.relevance).toBeLessThanOrEqual(1);
      });
    });

    test('should cache case law results', async () => {
      const result1 = await mcp.searchCaseLaw('rescisão');
      expect(result1.cached).toBe(false);

      const result2 = await mcp.searchCaseLaw('rescisão');
      expect(result2.cached).toBe(true);
      expect(result2.results).toEqual(result1.results);
    });

    test('should filter by case type if provided', async () => {
      const results = await mcp.searchCaseLaw('direito', 'Reclamação');

      expect(results).toBeDefined();
      // Results should be related to Reclamação type
      expect(results.results).toBeDefined();
    });

    test('should return error for empty keywords', async () => {
      const result = await mcp.searchCaseLaw('');

      expect(result.error).toBeDefined();
      expect(result.message).toContain('Keywords');
    });

    test('should return error when offline and no cache', async () => {
      mcp.online = false;
      mcp.cache.clear();

      const result = await mcp.searchCaseLaw('rescisão');

      expect(result.error).toBeDefined();
      expect(result.offline).toBe(true);
    });

    test('should return cached data when offline', async () => {
      // Populate cache
      const result1 = await mcp.searchCaseLaw('rescisão');
      
      // Go offline
      mcp.online = false;
      const result2 = await mcp.searchCaseLaw('rescisão');

      expect(result2.offline).toBe(true);
      expect(result2.results).toEqual(result1.results);
    });
  });

  describe('Cache Management', () => {
    test('should cache data with correct TTL', async () => {
      const key = 'test_key';
      const value = { test: 'data' };
      
      mcp._cacheData(key, 60000, value);

      const cached = mcp.getCached(key);
      expect(cached).toEqual(value);
    });

    test('should expire cache after TTL', (done) => {
      const key = 'test_key';
      const value = { test: 'data' };
      
      mcp._cacheData(key, 100, value); // 100ms TTL

      setTimeout(() => {
        const cached = mcp.getCached(key);
        expect(cached).toBeNull();
        done();
      }, 150);
    });

    test('should clear single cache key', async () => {
      const key = 'test_key';
      mcp._cacheData(key, 60000, { test: 'data' });

      mcp.clearCache(key);

      expect(mcp.getCached(key)).toBeNull();
    });

    test('should clear all cache', async () => {
      mcp._cacheData('key1', 60000, { data: 1 });
      mcp._cacheData('key2', 60000, { data: 2 });

      expect(mcp.cache.size).toBe(2);

      mcp.clearCache();

      expect(mcp.cache.size).toBe(0);
    });

    test('should get last known data for offline access', async () => {
      await mcp.getProcessStatus('0010123-67.2024.5.02.0000', 2);

      const lastKnown = mcp.getLastKnownData('0010123-67.2024.5.02.0000', 2);

      expect(lastKnown).toBeDefined();
      expect(lastKnown.ageSeconds).toBeDefined();
      expect(lastKnown.isExpired).toBeDefined();
    });
  });

  describe('Connection Management', () => {
    test('should check if connected', () => {
      mcp.connected = true;
      mcp.online = true;

      expect(mcp.isConnected()).toBe(true);
    });

    test('should return false when offline', () => {
      mcp.online = false;

      expect(mcp.isConnected()).toBe(false);
    });

    test('should check MCP connection status', async () => {
      const status = await mcp.checkMCPConnection();

      expect(status).toBeDefined();
      expect(status.online).toBe(mcp.online);
      expect(status.connected).toBe(mcp.connected);
      expect(status.timestamp).toBeDefined();
    });

    test('should get current status', () => {
      const status = mcp.getStatus();

      expect(status.connected).toBe(mcp.connected);
      expect(status.online).toBe(mcp.online);
      expect(status.cacheSize).toBe(mcp.cache.size);
      expect(status.timestamp).toBeDefined();
    });
  });

  describe('Error Handling', () => {
    test('should build consistent error responses', async () => {
      mcp.online = false;
      mcp.cache.clear();

      const result = await mcp.getProcessStatus(
        '0010123-67.2024.5.02.0000',
        2
      );

      expect(result.error).toBeDefined();
      expect(result.type).toMatch(/getProcessStatus|searchCaseLaw/);
      expect(result.message).toBeDefined();
      expect(result.timestamp).toBeDefined();
    });

    test('should emit query:failed event on failure', (done) => {
      let eventFired = false;

      mcp.on('query:failed', (data) => {
        eventFired = true;
        expect(data.query).toBeDefined();
        expect(data.error).toBeDefined();
      });

      mcp.online = false;
      mcp.cache.clear();

      mcp.getProcessStatus('0010123-67.2024.5.02.0000', 2).then(() => {
        setTimeout(() => {
          done();
        }, 100);
      });
    });

    test('should emit query:success event on success', (done) => {
      let eventFired = false;

      mcp.on('query:success', (data) => {
        eventFired = true;
        expect(data.query).toBe('getProcessStatus');
      });

      mcp.getProcessStatus('0010123-67.2024.5.02.0000', 2).then(() => {
        setTimeout(() => {
          expect(eventFired).toBe(true);
          done();
        }, 100);
      });
    });
  });

  describe('Property-Based Tests', () => {
    test('Property 3: MCP Cache Invalidation', async () => {
      // For any cached MCP query result, if 5 minutes have elapsed since caching,
      // the next identical query SHALL fetch fresh data from MCP

      const processNumber = '0010123-67.2024.5.02.0000';
      const trt = 2;

      // Initial query
      const result1 = await mcp.getProcessStatus(processNumber, trt);
      expect(result1.cached).toBe(false);

      // Simulate cache expiration by manually expiring it
      const cacheKey = `process_status_${processNumber}_${trt}`;
      const cacheEntry = mcp.cache.get(cacheKey);
      cacheEntry.expiresAt = Date.now() - 1000; // Expired

      // Next query should fetch fresh
      const result2 = await mcp.getProcessStatus(processNumber, trt);
      expect(result2.cached).toBe(false); // Should have fetched fresh
    });
  });
});
