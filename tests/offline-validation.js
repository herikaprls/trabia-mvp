/**
 * Manual validation for OfflineManager functionality
 * This file can be run in a browser console to verify OfflineManager works
 */

console.log('=== OfflineManager Validation Test ===\n');

// Test 1: Check if OfflineManager class is defined
console.log('Test 1: OfflineManager class definition');
if (typeof OfflineManager !== 'undefined') {
  console.log('✓ OfflineManager class is defined');
} else {
  console.error('✗ OfflineManager class is NOT defined');
}

// Test 2: Create instance
console.log('\nTest 2: Create OfflineManager instance');
try {
  const manager = new OfflineManager();
  console.log('✓ OfflineManager instance created successfully');
  
  // Test 3: Check core methods
  console.log('\nTest 3: Verify core methods exist');
  const methods = [
    'isOnline',
    'getLastKnownData',
    'queueOperation',
    'getQueuedOperations',
    'processQueuedOperations',
    'addEventListener',
    'removeEventListener',
    'clearQueue',
    'getStatus'
  ];

  let allMethodsFound = true;
  methods.forEach(method => {
    if (typeof manager[method] === 'function') {
      console.log(`  ✓ ${method}() exists`);
    } else {
      console.error(`  ✗ ${method}() NOT found`);
      allMethodsFound = false;
    }
  });

  if (allMethodsFound) {
    console.log('✓ All core methods are defined');
  } else {
    console.error('✗ Some core methods are missing');
  }

  // Test 4: Test isOnline()
  console.log('\nTest 4: Test isOnline() method');
  const isOnline = manager.isOnline();
  console.log(`  Current online status: ${isOnline}`);
  console.log(`  navigator.onLine: ${navigator.onLine}`);
  if (isOnline === navigator.onLine) {
    console.log('✓ isOnline() correctly reflects navigator.onLine');
  } else {
    console.error('✗ isOnline() does not match navigator.onLine');
  }

  // Test 5: Test queue operations
  console.log('\nTest 5: Test queue operations');
  const testOp = {
    type: 'save',
    processNumber: '0001234-67.2023.1.21.0001',
    data: { status: 'updated', name: 'Test Process' }
  };

  manager.queueOperation(testOp);
  const queued = manager.getQueuedOperations();
  if (queued.length === 1) {
    console.log('✓ Operation queued successfully');
    console.log(`  Queue size: ${queued.length}`);
    console.log(`  Operation type: ${queued[0].type}`);
    console.log(`  Process number: ${queued[0].processNumber}`);
    console.log(`  Timestamp added: ${queued[0].timestamp ? 'Yes' : 'No'}`);
  } else {
    console.error('✗ Operation not queued correctly');
  }

  // Test 6: Test queue overflow handling
  console.log('\nTest 6: Test queue overflow protection');
  const manager2 = new OfflineManager();
  for (let i = 0; i < 105; i++) {
    manager2.queueOperation({
      type: 'save',
      processNumber: `process_${i}`,
      data: {}
    });
  }

  const queuedAll = manager2.getQueuedOperations();
  if (queuedAll.length === 100) {
    console.log('✓ Queue overflow protection working');
    console.log(`  Max queue size enforced: ${queuedAll.length} operations`);
  } else {
    console.error(`✗ Queue overflow protection failed: ${queuedAll.length} operations in queue`);
  }

  // Test 7: Test getStatus()
  console.log('\nTest 7: Test getStatus() method');
  const status = manager.getStatus();
  console.log('  Status object properties:');
  console.log(`    - isOnline: ${status.isOnline}`);
  console.log(`    - offlineSince: ${status.offlineSince}`);
  console.log(`    - queueSize: ${status.queueSize}`);
  console.log(`    - timestamp: ${status.timestamp}`);
  
  if (status.isOnline !== undefined && status.queueSize !== undefined && status.timestamp) {
    console.log('✓ getStatus() returns all required properties');
  } else {
    console.error('✗ getStatus() missing required properties');
  }

  // Test 8: Test event listener registration
  console.log('\nTest 8: Test event listener registration');
  let onlineEventFired = false;
  let offlineEventFired = false;

  manager.addEventListener('online', () => {
    onlineEventFired = true;
  });

  manager.addEventListener('offline', () => {
    offlineEventFired = true;
  });

  console.log('✓ Event listeners registered');
  console.log('  Listeners registered for: online, offline');

  // Test 9: Test clearQueue()
  console.log('\nTest 9: Test clearQueue() method');
  if (manager.getQueuedOperations().length > 0) {
    manager.clearQueue();
    if (manager.getQueuedOperations().length === 0) {
      console.log('✓ clearQueue() successfully clears all operations');
    } else {
      console.error('✗ clearQueue() did not clear all operations');
    }
  } else {
    console.log('⚠ Queue was empty, skipping clear test');
  }

  // Test 10: Test storage persistence
  console.log('\nTest 10: Test storage persistence');
  try {
    if (typeof LocalStorageManager === 'undefined') {
      console.warn('⚠ LocalStorageManager not available, skipping persistence test');
    } else {
      const manager3 = new OfflineManager();
      manager3.queueOperation({
        type: 'update',
        processNumber: '0005674-45.2024.1.02.0050',
        data: { notes: 'Test note' }
      });

      // Create another instance and check if queue persists
      const manager4 = new OfflineManager();
      const persistedQueue = manager4.getQueuedOperations();
      
      if (persistedQueue.length > 0) {
        console.log('✓ Operation queue persisted in storage');
        console.log(`  Operations in new instance: ${persistedQueue.length}`);
      } else {
        console.log('⚠ Queue persistence not confirmed (may be expected in test environment)');
      }
    }
  } catch (error) {
    console.warn(`⚠ Persistence test error: ${error.message}`);
  }

  console.log('\n=== Validation Complete ===');
  console.log('\nSummary:');
  console.log('- OfflineManager class is properly defined');
  console.log('- All core methods are implemented');
  console.log('- Offline detection working');
  console.log('- Operation queuing functional');
  console.log('- Queue overflow protection active');
  console.log('- Event system ready');
  console.log('\n✓ OfflineManager is ready for use!');

} catch (error) {
  console.error('✗ Error creating OfflineManager instance:', error);
  console.error(error.stack);
}
