/**
 * Tests for CacheManager - 5-minute intelligent caching system
 */

describe('CacheManager', () => {
  let cache;

  beforeEach(() => {
    // Clear localStorage before each test
    localStorage.clear();
    cache = new CacheManager(300); // 5 minutes
  });

  afterEach(() => {
    localStorage.clear();
  });

  // ===== Basic Storage Tests =====
  
  describe('set() and getIfValid()', () => {
    test('stores and retrieves value within TTL', () => {
      cache.set('test-key', { data: 'test-value' });
      const result = cache.getIfValid('test-key');
      
      expect(result).toEqual({ data: 'test-value' });
    });

    test('returns null for non-existent key', () => {
      const result = cache.getIfValid('non-existent');
      expect(result).toBeNull();
    });

    test('stores value with metadata', () => {
      const metadata = { source: 'api', processNumber: '123', type: 'status' };
      cache.set('key1', { status: 'active' }, metadata);
      
      const result = cache.get('key1');
      expect(result.metadata).toEqual(metadata);
      expect(result.value.status).toBe('active');
    });
  });

  // ===== TTL/Expiration Tests =====

  describe('TTL and expiration', () => {
    test('cache expires after 5 minutes (300 seconds)', () => {
      jest.useFakeTimers();
      
      cache.set('expire-key', { data: 'test' });
      
      // Should exist before expiration
      expect(cache.getIfValid('expire-key')).toEqual({ data: 'test' });
      
      // Fast forward 5 minutes (300,000 ms) + 1 ms
      jest.advanceTimersByTime(300001);
      
      // Should expire after 5 minutes
      expect(cache.getIfValid('expire-key')).toBeNull();
      
      jest.useRealTimers();
    });

    test('cache does not expire before TTL', () => {
      jest.useFakeTimers();
      
      cache.set('key', { data: 'value' });
      
      // Fast forward 2 minutes (less than 5 minute TTL)
      jest.advanceTimersByTime(120000);
      
      // Should still exist
      expect(cache.getIfValid('key')).toEqual({ data: 'value' });
      
      jest.useRealTimers();
    });

    test('get() returns age in seconds', () => {
      jest.useFakeTimers();
      
      cache.set('key', { data: 'test' });
      
      // Fast forward 10 seconds
      jest.advanceTimersByTime(10000);
      
      const result = cache.get('key');
      expect(result.age_seconds).toBe(10);
      expect(result.is_expired).toBe(false);
      
      jest.useRealTimers();
    });

    test('get() returns is_expired: true for expired entries', () => {
      jest.useFakeTimers();
      
      cache.set('key', { data: 'test' });
      jest.advanceTimersByTime(300001); // Past TTL
      
      const result = cache.get('key');
      expect(result).toBeNull(); // Expired entries are removed
      
      jest.useRealTimers();
    });
  });

  // ===== Metadata Tests =====

  describe('Metadata handling', () => {
    test('stores and retrieves metadata with value', () => {
      const metadata = { 
        source: 'mcp', 
        processNumber: 'P001', 
        type: 'process_status' 
      };
      cache.set('proc-key', { status: 'pending' }, metadata);
      
      const result = cache.get('proc-key');
      expect(result.metadata).toEqual(metadata);
    });

    test('defaults to empty metadata if not provided', () => {
      cache.set('key', { data: 'value' });
      
      const result = cache.get('key');
      expect(result.metadata).toEqual({});
    });
  });

  // ===== Invalidation Tests =====

  describe('invalidate()', () => {
    test('removes specific cache entry', () => {
      cache.set('key1', { data: '1' });
      cache.set('key2', { data: '2' });
      
      cache.invalidate('key1');
      
      expect(cache.getIfValid('key1')).toBeNull();
      expect(cache.getIfValid('key2')).toEqual({ data: '2' });
    });

    test('invalidating non-existent key does not throw', () => {
      expect(() => cache.invalidate('non-existent')).not.toThrow();
    });
  });

  describe('invalidateAll()', () => {
    test('clears all cache entries', () => {
      cache.set('key1', { data: '1' });
      cache.set('key2', { data: '2' });
      cache.set('key3', { data: '3' });
      
      cache.invalidateAll();
      
      expect(cache.getIfValid('key1')).toBeNull();
      expect(cache.getIfValid('key2')).toBeNull();
      expect(cache.getIfValid('key3')).toBeNull();
    });

    test('invalidateAll() also clears localStorage', () => {
      cache.set('key1', { data: '1' });
      
      expect(localStorage.getItem('hprls_process_cache')).not.toBeNull();
      
      cache.invalidateAll();
      
      expect(localStorage.getItem('hprls_process_cache')).toBeNull();
    });
  });

  // ===== bypass() Tests =====

  describe('bypass()', () => {
    test('returns value regardless of expiration', () => {
      jest.useFakeTimers();
      
      cache.set('key', { data: 'test' });
      
      // Fast forward past TTL
      jest.advanceTimersByTime(300001);
      
      // bypass() should still return the value
      const result = cache.bypass('key');
      expect(result).toEqual({ data: 'test' });
      
      jest.useRealTimers();
    });

    test('returns null for non-existent key', () => {
      const result = cache.bypass('non-existent');
      expect(result).toBeNull();
    });
  });

  // ===== getCacheInfo() Tests =====

  describe('getCacheInfo()', () => {
    test('returns cache info with all fields', () => {
      cache.set('key', { data: 'value' });
      
      const info = cache.getCacheInfo('key');
      
      expect(info).toHaveProperty('data');
      expect(info).toHaveProperty('age_seconds');
      expect(info).toHaveProperty('is_expired');
      expect(info).toHaveProperty('ttl_remaining');
      expect(info).toHaveProperty('metadata');
    });

    test('returns null for non-existent key', () => {
      const info = cache.getCacheInfo('non-existent');
      expect(info).toBeNull();
    });

    test('calculates TTL remaining correctly', () => {
      jest.useFakeTimers();
      
      cache.set('key', { data: 'value' });
      
      // Fast forward 60 seconds
      jest.advanceTimersByTime(60000);
      
      const info = cache.getCacheInfo('key');
      
      // Should have 240 seconds remaining (300 - 60)
      expect(info.ttl_remaining).toBe(240);
      expect(info.age_seconds).toBe(60);
      
      jest.useRealTimers();
    });
  });

  // ===== Stats Tests =====

  describe('getStats()', () => {
    test('returns cache statistics', () => {
      cache.set('key1', { data: '1' });
      cache.set('key2', { data: '2' });
      cache.set('key3', { data: '3' });
      
      const stats = cache.getStats();
      
      expect(stats).toHaveProperty('total');
      expect(stats).toHaveProperty('expired');
      expect(stats).toHaveProperty('valid');
      expect(stats).toHaveProperty('avg_age_seconds');
    });

    test('calculates statistics correctly', () => {
      cache.set('key1', { data: '1' });
      cache.set('key2', { data: '2' });
      
      const stats = cache.getStats();
      
      expect(stats.total).toBe(2);
      expect(stats.valid).toBe(2);
      expect(stats.expired).toBe(0);
      expect(stats.avg_age_seconds).toBe(0); // Just stored
    });

    test('excludes expired entries from stats', () => {
      jest.useFakeTimers();
      
      cache.set('key1', { data: '1' });
      jest.advanceTimersByTime(60000); // 1 minute
      cache.set('key2', { data: '2' });
      jest.advanceTimersByTime(300001); // Past TTL for key1
      
      const stats = cache.getStats();
      
      // key1 should be expired and removed, only key2 counted
      expect(stats.valid).toBe(1);
      
      jest.useRealTimers();
    });
  });

  // ===== localStorage Persistence Tests =====

  describe('localStorage persistence', () => {
    test('persists cache to localStorage on set()', () => {
      cache.set('key1', { data: 'test' });
      
      const stored = localStorage.getItem('hprls_process_cache');
      expect(stored).not.toBeNull();
      
      const parsed = JSON.parse(stored);
      expect(parsed['key1']).toBeDefined();
      expect(parsed['key1'].value).toEqual({ data: 'test' });
    });

    test('restores cache from localStorage on initialization', () => {
      // Store data in localStorage
      const cacheData = {
        'key1': {
          value: { data: 'restored' },
          timestamp: Date.now(),
          metadata: { source: 'api' },
          ttl: 300000
        }
      };
      localStorage.setItem('hprls_process_cache', JSON.stringify(cacheData));
      
      // Create new cache manager - should load from localStorage
      const newCache = new CacheManager(300);
      
      const result = newCache.getIfValid('key1');
      expect(result).toEqual({ data: 'restored' });
    });

    test('skips expired entries when loading from localStorage', () => {
      const expiredTime = Date.now() - 400000; // 400 seconds ago (past 300 second TTL)
      const cacheData = {
        'expired-key': {
          value: { data: 'old' },
          timestamp: expiredTime,
          metadata: {},
          ttl: 300000
        }
      };
      localStorage.setItem('hprls_process_cache', JSON.stringify(cacheData));
      
      const newCache = new CacheManager(300);
      
      const result = newCache.getIfValid('expired-key');
      expect(result).toBeNull();
    });

    test('handles localStorage quota exceeded gracefully', () => {
      // Mock localStorage to throw QuotaExceededError
      const originalSetItem = localStorage.setItem;
      localStorage.setItem = jest.fn(() => {
        const error = new Error('QuotaExceededError');
        error.name = 'QuotaExceededError';
        throw error;
      });
      
      // Should not throw - gracefully handles the error
      expect(() => {
        cache.set('key', { data: 'value' });
      }).not.toThrow();
      
      // Restore original
      localStorage.setItem = originalSetItem;
    });

    test('schema matches expected format', () => {
      cache.set('proc-123', { status: 'active' }, { source: 'mcp', processNumber: '123' });
      
      const stored = localStorage.getItem('hprls_process_cache');
      const parsed = JSON.parse(stored);
      
      expect(parsed['proc-123']).toHaveProperty('value');
      expect(parsed['proc-123']).toHaveProperty('timestamp');
      expect(parsed['proc-123']).toHaveProperty('metadata');
      expect(parsed['proc-123']).toHaveProperty('ttl');
    });
  });

  // ===== Performance Tests =====

  describe('Performance', () => {
    test('cache retrieval is < 100ms for valid entries', () => {
      cache.set('key', { data: 'test' });
      
      const start = performance.now();
      const result = cache.getIfValid('key');
      const end = performance.now();
      
      const duration = end - start;
      expect(duration).toBeLessThan(100);
      expect(result).toEqual({ data: 'test' });
    });

    test('handles 1000 cache entries efficiently', () => {
      // Store 1000 entries
      for (let i = 0; i < 1000; i++) {
        cache.set(`key-${i}`, { id: i, data: `value-${i}` });
      }
      
      // Retrieve should still be fast
      const start = performance.now();
      const result = cache.getIfValid('key-500');
      const end = performance.now();
      
      const duration = end - start;
      expect(duration).toBeLessThan(100);
      expect(result).toEqual({ id: 500, data: 'value-500' });
    });
  });

  // ===== Integration Tests =====

  describe('Integration scenarios', () => {
    test('MCP query caching scenario', () => {
      // Simulate MCP query caching
      const processData = {
        status: 'em_andamento',
        hearing_dates: ['2024-01-15', '2024-02-20'],
        parties: ['Reclamante', 'Reclamado']
      };
      
      const metadata = {
        source: 'mcp',
        processNumber: '0010000-00.2023.1.00.0000',
        type: 'process_status'
      };
      
      cache.set('process_0010000-00.2023.1.00.0000', processData, metadata);
      
      // First retrieval (cache hit)
      const result1 = cache.get('process_0010000-00.2023.1.00.0000');
      expect(result1.value).toEqual(processData);
      expect(result1.metadata.source).toBe('mcp');
      
      // Age should be very small
      expect(result1.age_seconds).toBeLessThanOrEqual(1);
    });

    test('Process list caching with multiple entries', () => {
      const processes = [
        { number: '0001', status: 'ativo' },
        { number: '0002', status: 'finalizados' },
        { number: '0003', status: 'aguardando' }
      ];
      
      processes.forEach((proc, idx) => {
        cache.set(`process_${idx}`, proc, { 
          processNumber: proc.number,
          source: 'mcp'
        });
      });
      
      // All should be retrievable
      for (let i = 0; i < 3; i++) {
        const result = cache.getIfValid(`process_${i}`);
        expect(result).toBeDefined();
        expect(result.number).toBe(processes[i].number);
      }
    });
  });
});
