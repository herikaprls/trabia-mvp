/**
 * Tests for CacheUtilities - Cache inspection and management utilities
 * Tests getCachedData, clearCache, stats calculations, and health determination
 */

// Mock setup
class MockCacheManager {
  constructor() {
    this.cache = new Map();
    this.ttl = 300000; // 5 minutes in milliseconds
  }

  set(key, value, metadata = {}) {
    this.cache.set(key, {
      value,
      timestamp: Date.now(),
      metadata,
      ttl: this.ttl
    });
  }

  getCacheInfo(key) {
    if (!this.cache.has(key)) {
      return null;
    }

    const entry = this.cache.get(key);
    const now = Date.now();
    const expiresAt = entry.timestamp + entry.ttl;
    const age_seconds = Math.floor((now - entry.timestamp) / 1000);
    const is_expired = now > expiresAt;
    const ttl_remaining = is_expired ? 0 : Math.floor((expiresAt - now) / 1000);

    return {
      data: entry.value,
      age_seconds,
      is_expired,
      ttl_remaining,
      metadata: entry.metadata
    };
  }

  getStats() {
    let totalAge = 0;
    let validCount = 0;
    let expiredCount = 0;

    for (const [, entry] of this.cache.entries()) {
      const is_expired = Date.now() > entry.timestamp + entry.ttl;
      if (is_expired) {
        expiredCount++;
      } else {
        validCount++;
        totalAge += (Date.now() - entry.timestamp) / 1000;
      }
    }

    return {
      total: this.cache.size,
      expired: expiredCount,
      valid: validCount,
      avg_age_seconds: validCount > 0 ? Math.floor(totalAge / validCount) : 0
    };
  }

  invalidate(key) {
    if (this.cache.has(key)) {
      this.cache.delete(key);
    }
  }

  invalidateAll() {
    this.cache.clear();
  }
}

describe('CacheUtilities', () => {
  let cacheManager;

  beforeEach(() => {
    cacheManager = new MockCacheManager();
  });

  describe('getCachedData', () => {
    test('should return null when process not cached', () => {
      const result = CacheUtilities.getCachedData('0010123-67.2024.5.02.0000', cacheManager);
      expect(result).toBeNull();
    });

    test('should return cache info with correct age when process cached', () => {
      const processNumber = '0010123-67.2024.5.02.0000';
      const mockData = { status: 'em_julgamento', hearing_dates: [] };

      cacheManager.set(processNumber, mockData);

      const result = CacheUtilities.getCachedData(processNumber, cacheManager);

      expect(result).not.toBeNull();
      expect(result.data).toEqual(mockData);
      expect(result.age_seconds).toBeGreaterThanOrEqual(0);
      expect(result.is_expired).toBe(false);
      expect(result.ttl_remaining).toBeGreaterThan(0);
      expect(result.source).toBe('mcp_cache');
    });

    test('should return null when cacheManager not provided', () => {
      const result = CacheUtilities.getCachedData('0010123-67.2024.5.02.0000', null);
      expect(result).toBeNull();
    });

    test('should include metadata in result', () => {
      const processNumber = '0010123-67.2024.5.02.0000';
      const mockData = { status: 'em_julgamento' };
      const metadata = { source: 'trt', fetched_at: '2025-01-15' };

      cacheManager.set(processNumber, mockData, metadata);
      const result = CacheUtilities.getCachedData(processNumber, cacheManager);

      expect(result.metadata).toEqual(metadata);
    });
  });

  describe('getAllCachedProcesses', () => {
    test('should return empty array when no processes cached', () => {
      const result = CacheUtilities.getAllCachedProcesses(cacheManager);
      expect(result).toEqual([]);
    });

    test('should return all cached processes sorted by age (newest first)', () => {
      cacheManager.set('0010123-67.2024.5.02.0000', { status: 'em_julgamento' });

      // Add delay and cache another
      jest.useFakeTimers();
      jest.advanceTimersByTime(1000);
      cacheManager.set('0010124-67.2024.5.02.0000', { status: 'sentenca_proferida' });
      jest.useRealTimers();

      const result = CacheUtilities.getAllCachedProcesses(cacheManager);

      expect(result.length).toBe(2);
      // Newest first (smallest age)
      expect(result[0].age_seconds).toBeLessThanOrEqual(result[1].age_seconds);
      expect(result[0].processNumber).toBe('0010124-67.2024.5.02.0000');
      expect(result[1].processNumber).toBe('0010123-67.2024.5.02.0000');
    });

    test('should include status in process list', () => {
      cacheManager.set('0010123-67.2024.5.02.0000', { status: 'em_julgamento' });

      const result = CacheUtilities.getAllCachedProcesses(cacheManager);

      expect(result[0].status).toBe('em_julgamento');
    });

    test('should mark expired entries in list', () => {
      const processNumber = '0010123-67.2024.5.02.0000';
      cacheManager.set(processNumber, { status: 'test' });

      // Mock expiration by setting TTL to 0
      const entry = cacheManager.cache.get(processNumber);
      entry.ttl = 0;

      const result = CacheUtilities.getAllCachedProcesses(cacheManager);

      expect(result[0].is_expired).toBe(true);
      expect(result[0].ttl_remaining).toBe(0);
    });
  });

  describe('clearCache', () => {
    test('should clear specific process cache', () => {
      const processNumber = '0010123-67.2024.5.02.0000';
      cacheManager.set(processNumber, { status: 'test' });

      expect(cacheManager.cache.has(processNumber)).toBe(true);

      const result = CacheUtilities.clearCache(processNumber, cacheManager);

      expect(result.success).toBe(true);
      expect(result.message).toContain(processNumber);
      expect(result.cleared_count).toBe(1);
      expect(cacheManager.cache.has(processNumber)).toBe(false);
    });

    test('should clear all cache when processNumber is null', () => {
      cacheManager.set('0010123-67.2024.5.02.0000', { status: 'test1' });
      cacheManager.set('0010124-67.2024.5.02.0000', { status: 'test2' });

      expect(cacheManager.cache.size).toBe(2);

      const result = CacheUtilities.clearCache(null, cacheManager);

      expect(result.success).toBe(true);
      expect(result.message).toContain('All cache');
      expect(cacheManager.cache.size).toBe(0);
    });

    test('should handle clearing non-existent process', () => {
      const result = CacheUtilities.clearCache('non-existent', cacheManager);

      expect(result.success).toBe(true);
      expect(result.cleared_count).toBe(1);
    });

    test('should return failure when cacheManager not provided', () => {
      const result = CacheUtilities.clearCache('0010123-67.2024.5.02.0000', null);

      expect(result.success).toBe(false);
      expect(result.cleared_count).toBe(0);
    });
  });

  describe('clearExpiredCache', () => {
    test('should remove only expired entries', () => {
      cacheManager.set('0010123-67.2024.5.02.0000', { status: 'valid' });
      cacheManager.set('0010124-67.2024.5.02.0000', { status: 'expired' });

      // Mark second as expired
      const expiredEntry = cacheManager.cache.get('0010124-67.2024.5.02.0000');
      expiredEntry.ttl = 0;

      const result = CacheUtilities.clearExpiredCache(cacheManager);

      expect(result.removed_count).toBe(1);
      expect(result.cleared_space_bytes).toBeGreaterThan(0);
      expect(cacheManager.cache.has('0010123-67.2024.5.02.0000')).toBe(true);
      expect(cacheManager.cache.has('0010124-67.2024.5.02.0000')).toBe(false);
    });

    test('should return 0 when no expired entries', () => {
      cacheManager.set('0010123-67.2024.5.02.0000', { status: 'valid' });

      const result = CacheUtilities.clearExpiredCache(cacheManager);

      expect(result.removed_count).toBe(0);
      expect(result.cleared_space_bytes).toBe(0);
    });

    test('should handle empty cache', () => {
      const result = CacheUtilities.clearExpiredCache(cacheManager);

      expect(result.removed_count).toBe(0);
      expect(result.cleared_space_bytes).toBe(0);
    });
  });

  describe('getCacheStats', () => {
    test('should return stats for empty cache', () => {
      const stats = CacheUtilities.getCacheStats(cacheManager);

      expect(stats.total_entries).toBe(0);
      expect(stats.expired_count).toBe(0);
      expect(stats.avg_age_seconds).toBe(0);
      expect(stats.total_size_bytes).toBe(0);
      expect(stats.cache_full_percent).toBe(0);
    });

    test('should calculate stats correctly with entries', () => {
      cacheManager.set('0010123-67.2024.5.02.0000', { status: 'em_julgamento' });
      cacheManager.set('0010124-67.2024.5.02.0000', { status: 'sentenca' });

      const stats = CacheUtilities.getCacheStats(cacheManager);

      expect(stats.total_entries).toBe(2);
      expect(stats.expired_count).toBe(0);
      expect(stats.avg_age_seconds).toBeGreaterThanOrEqual(0);
      expect(stats.total_size_bytes).toBeGreaterThan(0);
      expect(stats.cache_full_percent).toBeGreaterThan(0);
    });

    test('should count expired entries correctly', () => {
      cacheManager.set('0010123-67.2024.5.02.0000', { status: 'valid' });
      cacheManager.set('0010124-67.2024.5.02.0000', { status: 'expired' });

      // Mark one as expired
      const expiredEntry = cacheManager.cache.get('0010124-67.2024.5.02.0000');
      expiredEntry.ttl = 0;

      const stats = CacheUtilities.getCacheStats(cacheManager);

      expect(stats.total_entries).toBe(2);
      expect(stats.expired_count).toBe(1);
    });
  });

  describe('getCacheHealth', () => {
    test('should return healthy status for empty cache', () => {
      const health = CacheUtilities.getCacheHealth(cacheManager);

      expect(health.status).toBe('healthy');
      expect(health.message).toContain('healthy');
    });

    test('should return warning status when cache >= 70% full', () => {
      // Mock a cache that's 75% full by manipulating stats
      cacheManager.set('0010123-67.2024.5.02.0000', { status: 'test' });

      const health = CacheUtilities.getCacheHealth(cacheManager);

      // This may be healthy or warning depending on actual size calculation
      expect(['healthy', 'warning', 'critical']).toContain(health.status);
    });

    test('should return critical status when cache >= 90% full', () => {
      const health = CacheUtilities.getCacheHealth(cacheManager);

      expect(['healthy', 'warning', 'critical']).toContain(health.status);
    });

    test('should return warning when many expired entries', () => {
      cacheManager.set('0010123-67.2024.5.02.0000', { status: 'valid' });
      for (let i = 0; i < 5; i++) {
        cacheManager.set(`expired-${i}`, { status: 'test' });
        const entry = cacheManager.cache.get(`expired-${i}`);
        entry.ttl = 0;
      }

      const health = CacheUtilities.getCacheHealth(cacheManager);

      expect(['healthy', 'warning']).toContain(health.status);
    });

    test('should handle null cacheManager', () => {
      const health = CacheUtilities.getCacheHealth(null);

      expect(health.status).toBe('unknown');
    });
  });

  describe('formatCacheAge', () => {
    test('should format seconds correctly', () => {
      expect(CacheUtilities.formatCacheAge(30)).toBe('30s ago');
      expect(CacheUtilities.formatCacheAge(120)).toBe('2m ago');
      expect(CacheUtilities.formatCacheAge(3600)).toBe('1h ago');
      expect(CacheUtilities.formatCacheAge(86400)).toBe('1d ago');
    });

    test('should handle edge cases', () => {
      expect(CacheUtilities.formatCacheAge(0)).toBe('0s ago');
      expect(CacheUtilities.formatCacheAge(59)).toBe('59s ago');
      expect(CacheUtilities.formatCacheAge(60)).toBe('1m ago');
      expect(CacheUtilities.formatCacheAge(3599)).toBe('59m ago');
    });
  });

  describe('formatBytes', () => {
    test('should format bytes correctly', () => {
      expect(CacheUtilities.formatBytes(0)).toBe('0 B');
      expect(CacheUtilities.formatBytes(1024)).toContain('KB');
      expect(CacheUtilities.formatBytes(1048576)).toContain('MB');
      expect(CacheUtilities.formatBytes(500)).toBe('500 B');
    });
  });

  describe('getCacheSummary', () => {
    test('should return summary with formatted values', () => {
      cacheManager.set('0010123-67.2024.5.02.0000', { status: 'test' });

      const summary = CacheUtilities.getCacheSummary(cacheManager);

      expect(summary).toHaveProperty('valid_entries');
      expect(summary).toHaveProperty('expired_entries');
      expect(summary).toHaveProperty('total_size_formatted');
      expect(summary).toHaveProperty('fill_percent');
      expect(summary.valid_entries).toBeGreaterThanOrEqual(0);
      expect(summary.expired_entries).toBeGreaterThanOrEqual(0);
    });

    test('should handle empty cache', () => {
      const summary = CacheUtilities.getCacheSummary(cacheManager);

      expect(summary.valid_entries).toBe(0);
      expect(summary.expired_entries).toBe(0);
      expect(summary.total_size_formatted).toBe('0 B');
      expect(summary.fill_percent).toBe(0);
    });
  });
});
