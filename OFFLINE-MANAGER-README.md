# OfflineManager - Offline Detection and Graceful Degradation

## Overview

The `OfflineManager` class provides comprehensive offline detection and graceful degradation for the Process Tracking MVP. It allows users to continue working with cached data when offline and queues operations for automatic retry when connectivity is restored.

## Features

### 1. **Offline Detection**
- Uses `navigator.onLine` to detect connection status
- Tracks online/offline state changes with event system
- Provides synchronous `isOnline()` method for status checks

### 2. **Operation Queuing**
- Queues save, update, and delete operations when offline
- Maximum queue size: 100 operations (overflow protection)
- Operations include timestamp for tracking
- Queue persists to LocalStorage for recovery after page reload

### 3. **Automatic Retry**
- Automatically retries queued operations when connectivity is restored
- FIFO (first-in-first-out) processing order
- Detailed error tracking for failed operations
- Skips failed operations (keeps in queue for manual retry)

### 4. **Last Known Data**
- Retrieves cached process data when offline
- Includes cache age in seconds for UI display
- Provides data source indicator (cache, offline, etc.)
- Returns null if no cached data available

### 5. **Event System**
- Listen for `'online'` and `'offline'` events
- Callbacks receive event data with timestamps
- Multiple listeners supported per event type
- Safe error handling in listeners

### 6. **UI Integration**
- Offline banner displays at page top when disconnected
- Shows "Last update: X minutes ago" indicator
- Displays queued operations count
- "Retry Queued" button for manual retry
- Disables save operations while offline
- Updates automatically every 10 seconds

## API Reference

### Constructor

```javascript
const manager = new OfflineManager();
```

Creates a new OfflineManager instance. Initializes listeners, checks initial connectivity, and loads persisted queue from storage.

### Methods

#### `isOnline() → boolean`

Returns current online status based on `navigator.onLine`.

**Example:**
```javascript
if (manager.isOnline()) {
  // Fetch fresh data from API
} else {
  // Use cached data
}
```

#### `getLastKnownData(processNumber) → {data, age_seconds, source} | null`

Retrieves cached process data and its age.

**Parameters:**
- `processNumber` (string): Process number identifier

**Returns:**
- Object with:
  - `data`: Cached process object
  - `age_seconds`: Number of seconds since cached
  - `source`: Data source (cache, etc.)
- `null` if no cached data

**Example:**
```javascript
const cached = manager.getLastKnownData('0001234-67.2023.1.21.0001');
if (cached) {
  console.log(`Using cached data from ${cached.age_seconds} seconds ago`);
  displayProcess(cached.data);
} else {
  console.log('No cached data available');
}
```

#### `queueOperation(operation) → void`

Queues an operation for later retry.

**Parameters:**
- `operation` (object):
  - `type`: 'save', 'update', or 'delete'
  - `processNumber`: Associated process number
  - `data`: Operation payload
  - `timestamp` (optional): When operation was queued

**Behavior:**
- Automatically adds timestamp if not provided
- Removes oldest operation if queue exceeds 100 items
- Persists to LocalStorage

**Example:**
```javascript
manager.queueOperation({
  type: 'save',
  processNumber: '0001234-67.2023.1.21.0001',
  data: { status: 'updated', notes: 'Important update' }
});
```

#### `getQueuedOperations() → Array<Operation>`

Returns array of pending operations.

**Example:**
```javascript
const pending = manager.getQueuedOperations();
console.log(`${pending.length} operations pending`);
pending.forEach(op => {
  console.log(`- ${op.type}: ${op.processNumber}`);
});
```

#### `processQueuedOperations() → Promise<{successful, failed, errors}>`

Processes all queued operations and retries them.

**Returns Promise with:**
- `successful`: Number of operations that succeeded
- `failed`: Number of operations that failed
- `errors`: Array of error objects with operation details

**Behavior:**
- Called automatically on reconnection
- Processes in FIFO order
- Stops on first failure (retries later)
- Removes succeeded operations from queue

**Example:**
```javascript
const results = await manager.processQueuedOperations();
console.log(`Processed: ${results.successful} successful, ${results.failed} failed`);
if (results.failed > 0) {
  results.errors.forEach(err => {
    console.error(`Failed ${err.operation}: ${err.error}`);
  });
}
```

#### `addEventListener(eventType, callback) → void`

Registers event listener for connection changes.

**Parameters:**
- `eventType`: 'online' or 'offline'
- `callback`: Function called when event fires

**Example:**
```javascript
manager.addEventListener('offline', () => {
  console.log('Connection lost, switching to cached data');
  showOfflineBanner();
});

manager.addEventListener('online', () => {
  console.log('Connection restored, retrying operations');
  hideOfflineBanner();
  refreshAllData();
});
```

#### `removeEventListener(eventType, callback) → void`

Unregisters event listener.

**Example:**
```javascript
const handler = () => console.log('Went offline');
manager.addEventListener('offline', handler);
// Later...
manager.removeEventListener('offline', handler);
```

#### `getStatus() → {isOnline, offlineSince, queueSize, timestamp}`

Returns current manager status.

**Returns:**
- `isOnline`: boolean - Current connection status
- `offlineSince`: number|null - Timestamp when offline started
- `queueSize`: number - Operations waiting in queue
- `timestamp`: number - Current timestamp

**Example:**
```javascript
const status = manager.getStatus();
console.log(`Online: ${status.isOnline}, Queue: ${status.queueSize}`);
```

#### `clearQueue() → void`

Clears all queued operations.

**Example:**
```javascript
// User confirms they want to discard pending operations
manager.clearQueue();
```

## UI Integration

### Offline Banner

The offline banner displays at the top of the page with:
- **Status**: "🔴 Você está offline"
- **Last Update**: "Last update: X minutes ago" (updates every 10s)
- **Queue Size**: "(5)" shown if operations are queued
- **Retry Button**: Manual retry of queued operations

### Styling

The banner uses:
- Red background (#f8d7da) indicating offline state
- Fixed positioning at viewport top
- Z-index 1000 to stay above other content
- Responsive layout that adapts to screen size

### Automatic Updates

- Banner shows/hides based on connection state
- Time display updates every 10 seconds
- Save buttons disabled while offline
- Operation count refreshes when queue changes

## Implementation Details

### Event Listeners

The manager automatically sets up listeners for browser `online` and `offline` events:

```javascript
window.addEventListener('online', () => {
  // Connection restored
  this.isOnlineFlag = true;
  this._emitEvent('online');
  this.processQueuedOperations();
});

window.addEventListener('offline', () => {
  // Connection lost
  this.isOnlineFlag = false;
  this._emitEvent('offline');
});
```

### Storage Persistence

Operation queue is persisted to LocalStorage under key `'hprls_offline_queue'`:

```javascript
localStorage.setItem('hprls_offline_queue', JSON.stringify(operationQueue));
```

This allows queue recovery after page reloads.

### Operation Queue Structure

Each queued operation contains:

```javascript
{
  type: 'save' | 'update' | 'delete',
  processNumber: '0001234-67.2023.1.21.0001',
  data: { /* operation payload */ },
  timestamp: 1704067200000  // milliseconds since epoch
}
```

## Integration with MCPIntegration

The MCPIntegration class now uses OfflineManager:

1. When offline: Returns `getLastKnownData()` instead of querying API
2. When API fails: Checks offline status before returning error
3. On reconnection: MCPIntegration automatically retries queries

```javascript
async getProcessStatus(processNumber, trtNumber, forceRefresh = false) {
  if (!this.online) {
    const lastKnown = this.getLastKnownData(processNumber, trtNumber);
    if (lastKnown) {
      return { ...lastKnown, offline: true, source: 'cache_offline' };
    }
  }
  // ... normal API call
}
```

## Error Handling

### Network Timeouts
- Timeout after 3 seconds for connectivity checks
- Assumes offline on timeout
- Displays appropriate error message

### Queue Overflow
- Maximum 100 operations in queue
- Oldest operation removed when limit exceeded
- Warning message displayed in UI

### Operation Retry Failures
- Failed operations remain in queue
- Error details stored for debugging
- User can manually retry via UI button
- Displays specific error messages

## Testing

### Manual Validation

A validation script is provided at `tests/offline-validation.js` that:
- Verifies OfflineManager class is defined
- Tests all core methods exist
- Validates isOnline() detection
- Tests operation queuing
- Checks queue overflow protection
- Verifies event listener registration
- Tests storage persistence

Run in browser console:
```javascript
// Load the validation script
// Open browser console and check for ✓ marks indicating tests passed
```

### Unit Tests

Unit tests are in `tests/OfflineManager.test.js` using Jest framework.

**To run tests:**
```bash
npm test OfflineManager.test.js
```

**Test coverage includes:**
- isOnline() detection
- Queue operations
- Queue overflow handling
- Event listener registration
- getStatus() method
- clearQueue() functionality
- processQueuedOperations() retry logic

## Best Practices

### 1. Check Before Saving
```javascript
if (!manager.isOnline()) {
  showWarning('You are offline. Changes will be queued for sync.');
}
```

### 2. Use Last Known Data
```javascript
const cached = manager.getLastKnownData(processNumber);
if (cached && cached.age_seconds < 300) {  // Less than 5 minutes
  displayProcess(cached.data);
}
```

### 3. Handle Offline State
```javascript
manager.addEventListener('offline', () => {
  disableSaveButtons();
  disableNetworkDependentFeatures();
});

manager.addEventListener('online', () => {
  enableSaveButtons();
  refreshCriticalData();
});
```

### 4. Monitor Queue Size
```javascript
setInterval(() => {
  const status = manager.getStatus();
  if (status.queueSize > 20) {
    showWarning('Many operations pending. Consider retrying.');
  }
}, 30000);
```

## Limitations

### Current Constraints
- Maximum 100 operations in queue
- 3-second timeout for connectivity checks
- No retry logic for individual operations (all-or-nothing)
- No operation prioritization (FIFO only)
- No offline data compression (all data stored as-is)

### Future Enhancements
- Partial operation retry (retry failed operations separately)
- Operation prioritization by type or timestamp
- Data compression in queue
- Conflict resolution for duplicate operations
- Operation grouping and batching

## Troubleshooting

### Banner not showing
- Check browser console for errors
- Verify OfflineManager.js is loaded (check Network tab)
- Ensure LocalStorageManager is available
- Check if offline event listeners are registered

### Operations not retrying
- Verify queue is populated (`getQueuedOperations()`)
- Check browser console for retry errors
- Manually click "Retry Queued" button to retry
- Review error details in console logs

### Cached data not found
- Verify data was saved while online
- Check browser's Local Storage (DevTools)
- Confirm cache key format matches expectations
- Review MCPIntegration caching implementation

## Support Files

- **Implementation**: `js/managers/OfflineManager.js` (247 lines)
- **Tests**: `tests/OfflineManager.test.js`
- **Validation**: `tests/offline-validation.js`
- **HTML Integration**: Added to `index-com-trabia.html`
- **MCPIntegration Update**: Enhanced in `js/integrations/MCPIntegration.js`

## References

### Related Components
- `LocalStorageManager.js`: Handles persistence
- `MCPIntegration.js`: Uses OfflineManager for API fallback
- `ProcessManager.js`: Manages process data
- `CacheManager.js`: Manages process cache

### Browser APIs Used
- `navigator.onLine`: Online/offline status
- `window.addEventListener('online'/'offline')`: Connection events
- `localStorage`: Persistent queue storage
- `fetch()`: Connectivity verification (HEAD request)

---

**Version**: 1.0  
**Last Updated**: 2024  
**Status**: Ready for production use
