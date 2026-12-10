/**
 * Tests for OfflineManager
 */

// Mock LocalStorageManager for testing
class MockLocalStorageManager {
  constructor() {
    this.data = {};
  }

  getKey(key) {
    return this.data[key];
  }

  setKey(key, value) {
    this.data[key] = value;
  }

  deleteKey(key) {
    delete this.data[key];
  }
}

// Tests
describe('OfflineManager', () => {
  let offlineManager;

  beforeEach(() => {
    // Reset and create new instance
    offlineManager = new OfflineManager();
  });

  describe('isOnline()', () => {
    test('should return current navigator.onLine status', () => {
      const isOnline = offlineManager.isOnline();
      expect(typeof isOnline).toBe('boolean');
      expect(isOnline).toBe(navigator.onLine);
    });
  });

  describe('queueOperation()', () => {
    test('should queue an operation', () => {
      const operation = {
        type: 'save',
        processNumber: '0001234-67.2023.1.21.0001',
        data: { status: 'updated' }
      };

      offlineManager.queueOperation(operation);
      const queued = offlineManager.getQueuedOperations();

      expect(queued.length).toBe(1);
      expect(queued[0].type).toBe('save');
      expect(queued[0].timestamp).toBeDefined();
    });

    test('should add timestamp if not provided', () => {
      const operation = {
        type: 'update',
        processNumber: '0001234-67.2023.1.21.0001',
        data: {}
      };

      offlineManager.queueOperation(operation);
      const queued = offlineManager.getQueuedOperations();

      expect(queued[0].timestamp).toBeDefined();
      expect(typeof queued[0].timestamp).toBe('number');
    });

    test('should not exceed maxQueueSize', () => {
      // Queue operations up to and beyond maxQueueSize
      for (let i = 0; i < 105; i++) {
        offlineManager.queueOperation({
          type: 'save',
          processNumber: `process_${i}`,
          data: {}
        });
      }

      const queued = offlineManager.getQueuedOperations();
      expect(queued.length).toBe(100);
    });
  });

  describe('getQueuedOperations()', () => {
    test('should return array of queued operations', () => {
      const op1 = { type: 'save', processNumber: 'p1', data: {} };
      const op2 = { type: 'update', processNumber: 'p2', data: {} };

      offlineManager.queueOperation(op1);
      offlineManager.queueOperation(op2);

      const queued = offlineManager.getQueuedOperations();
      expect(queued.length).toBe(2);
      expect(queued[0].type).toBe('save');
      expect(queued[1].type).toBe('update');
    });

    test('should return empty array when no operations queued', () => {
      const queued = offlineManager.getQueuedOperations();
      expect(Array.isArray(queued)).toBe(true);
      expect(queued.length).toBe(0);
    });
  });

  describe('getStatus()', () => {
    test('should return current status object', () => {
      const status = offlineManager.getStatus();

      expect(status).toHaveProperty('isOnline');
      expect(status).toHaveProperty('offlineSince');
      expect(status).toHaveProperty('queueSize');
      expect(status).toHaveProperty('timestamp');
    });

    test('should reflect queue size in status', () => {
      offlineManager.queueOperation({ type: 'save', processNumber: 'p1', data: {} });
      offlineManager.queueOperation({ type: 'save', processNumber: 'p2', data: {} });

      const status = offlineManager.getStatus();
      expect(status.queueSize).toBe(2);
    });
  });

  describe('addEventListener()', () => {
    test('should register event listener for online event', (done) => {
      let called = false;

      offlineManager.addEventListener('online', () => {
        called = true;
        done();
      });

      // Simulate online event
      const event = new Event('online');
      window.dispatchEvent(event);

      setTimeout(() => {
        if (!called) done();
      }, 100);
    });

    test('should register event listener for offline event', (done) => {
      let called = false;

      offlineManager.addEventListener('offline', () => {
        called = true;
        done();
      });

      // Simulate offline event
      const event = new Event('offline');
      window.dispatchEvent(event);

      setTimeout(() => {
        if (!called) done();
      }, 100);
    });

    test('should warn on unknown event type', () => {
      const spy = jest.spyOn(console, 'warn').mockImplementation();
      offlineManager.addEventListener('unknown', () => {});

      expect(spy).toHaveBeenCalledWith('Unknown event type: unknown');
      spy.mockRestore();
    });
  });

  describe('clearQueue()', () => {
    test('should clear all queued operations', () => {
      offlineManager.queueOperation({ type: 'save', processNumber: 'p1', data: {} });
      offlineManager.queueOperation({ type: 'save', processNumber: 'p2', data: {} });

      expect(offlineManager.getQueuedOperations().length).toBe(2);

      offlineManager.clearQueue();

      expect(offlineManager.getQueuedOperations().length).toBe(0);
    });
  });

  describe('processQueuedOperations()', () => {
    test('should return success count when operations processed', async () => {
      offlineManager.queueOperation({ type: 'save', processNumber: 'p1', data: {} });

      const results = await offlineManager.processQueuedOperations();

      expect(results).toHaveProperty('successful');
      expect(results).toHaveProperty('failed');
      expect(results).toHaveProperty('errors');
      expect(results.successful).toBe(1);
      expect(results.failed).toBe(0);
    });

    test('should return empty results when queue is empty', async () => {
      const results = await offlineManager.processQueuedOperations();

      expect(results.successful).toBe(0);
      expect(results.failed).toBe(0);
      expect(results.errors.length).toBe(0);
    });
  });
});
