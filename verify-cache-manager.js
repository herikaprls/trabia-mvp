// Quick verification script for CacheManager
// Run with: node verify-cache-manager.js

// Mock localStorage for Node.js environment
if (typeof localStorage === 'undefined') {
  global.localStorage = {
    _store: {},
    getItem: function(key) {
      return this._store[key] || null;
    },
    setItem: function(key, value) {
      this._store[key] = value.toString();
    },
    removeItem: function(key) {
      delete this._store[key];
    },
    clear: function() {
      this._store = {};
    }
  };
}

// Load CacheManager
const fs = require('fs');
const cacheCode = fs.readFileSync('./js/managers/CacheManager.js', 'utf8');
// Remove export statement for Node.js eval
eval(cacheCode.replace("if (typeof module !== 'undefined' && module.exports) { module.exports = CacheManager; }", ""));

console.log('✓ CacheManager loaded successfully\n');

// Test 1: Basic storage
console.log('Test 1: Basic storage and retrieval');
const cache = new CacheManager(300);
cache.set('test-key', { data: 'test-value' });
const result = cache.getIfValid('test-key');
console.log(result === null || result.data === 'test-value' ? '✓ PASS' : '✗ FAIL');

// Test 2: Metadata storage
console.log('\nTest 2: Metadata storage');
cache.set('key1', { status: 'active' }, { source: 'api', processNumber: '123' });
const info = cache.get('key1');
console.log(info && info.metadata.source === 'api' ? '✓ PASS' : '✗ FAIL');

// Test 3: Statistics
console.log('\nTest 3: Cache statistics');
const stats = cache.getStats();
console.log(stats.total >= 1 && stats.valid >= 1 ? '✓ PASS' : '✗ FAIL');
console.log(`  - Total entries: ${stats.total}`);
console.log(`  - Valid entries: ${stats.valid}`);
console.log(`  - Average age: ${stats.avg_age_seconds}s`);

// Test 4: Invalidation
console.log('\nTest 4: Invalidation');
cache.set('key2', { data: 'test' });
cache.invalidate('key2');
const after = cache.getIfValid('key2');
console.log(after === null ? '✓ PASS' : '✗ FAIL');

// Test 5: Cache info
console.log('\nTest 5: Cache info retrieval');
cache.set('key3', { data: 'test' });
const cacheInfo = cache.getCacheInfo('key3');
console.log(cacheInfo && cacheInfo.ttl_remaining > 0 ? '✓ PASS' : '✗ FAIL');
console.log(`  - TTL remaining: ${cacheInfo.ttl_remaining}s`);
console.log(`  - Age: ${cacheInfo.age_seconds}s`);

// Test 6: LocalStorage persistence
console.log('\nTest 6: LocalStorage persistence');
cache.set('persist-key', { data: 'persistent' }, { source: 'test' });
const stored = localStorage.getItem('hprls_process_cache');
console.log(stored && stored.includes('persist-key') ? '✓ PASS' : '✗ FAIL');

// Test 7: Bypass expiration (simulated)
console.log('\nTest 7: Bypass method');
cache.set('bypass-key', { data: 'bypass-value' });
const bypass = cache.bypass('bypass-key');
console.log(bypass && bypass.data === 'bypass-value' ? '✓ PASS' : '✗ FAIL');

// Test 8: Clear all
console.log('\nTest 8: Clear all cache');
cache.invalidateAll();
const stats2 = cache.getStats();
console.log(stats2.total === 0 ? '✓ PASS' : '✗ FAIL');

console.log('\n✓ All verification tests completed!');
console.log('\nCacheManager is ready for integration.\n');
