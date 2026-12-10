# TabManager - Quick Usage Guide

## Overview
TabManager is a centralized manager for tab switching and active process selection in the MVP. It maintains application state and coordinates UI updates across components.

## Initialization

### Basic Setup
```javascript
// Create dependencies
const storageManager = new LocalStorageManager();
const appSettings = new AppSettings();
const processManager = new ProcessManager(storageManager);

// Create TabManager
const tabManager = new TabManager(processManager, appSettings);
```

### Integration with Components
```javascript
// Pass to ProcessListComponent
const listComponent = new ProcessListComponent(
  'process-list-id',
  processManager,
  { tabManager: tabManager }
);

// Pass to ProcessDetailsComponent
const detailsComponent = new ProcessDetailsComponent(
  'details-id',
  currentProcess,
  processManager,
  { tabManager: tabManager }
);
```

## Common Usage Patterns

### 1. Setting Active Process (from list click)
```javascript
// When user clicks a process in the list
function onProcessCardClick(processNumber) {
  try {
    tabManager.setActiveProcess(processNumber);
    // Event listeners will update UI automatically
  } catch (error) {
    console.error('Failed to select process:', error);
    showErrorMessage('Process not found');
  }
}
```

### 2. Getting Current Process
```javascript
// Get full process data
const activeProcess = tabManager.getActiveProcess();
if (activeProcess) {
  console.log('Current process:', activeProcess.process_number);
  console.log('Status:', activeProcess.status);
} else {
  console.log('No process selected');
}

// Get minimal data for quick checks
const selection = tabManager.getSelectedProcess();
if (selection) {
  console.log('Selected process:', selection.processNumber);
}
```

### 3. Listening for Changes
```javascript
// Listen for active process changes
tabManager.addEventListener('activeProcessChanged', (data) => {
  if (data.processNumber) {
    console.log('Selected process:', data.processNumber);
    // Update form fields
    populateFormWithProcess(data.process);
  } else {
    console.log('Process deselected');
    // Clear form
    clearForm();
  }
});

// Listen for tab changes
tabManager.addEventListener('tabChanged', (data) => {
  console.log('Switched to tab:', data.tab);
});

// Remove listener when done
tabManager.removeEventListener('activeProcessChanged', callback);
```

### 4. Clearing Selection
```javascript
// Clear the active process
tabManager.clearActiveProcess();
// Event will fire with processNumber: null
```

### 5. Tab Switching
```javascript
// Switch to different tabs
tabManager.switchTab('dados-peticao');      // Form entry
tabManager.switchTab('meus-processos');     // Process list
tabManager.switchTab('trabia-chat');        // Chat interface

// Get current tab
const currentTab = tabManager.getCurrentTab();
console.log('Current tab:', currentTab);

// Valid tabs
// - 'dados-peticao': Document/petition form
// - 'meus-processos': Process management
// - 'trabia-chat': AI chat assistant
```

### 6. Load Process into Form
```javascript
// Convenience method to load process and switch tab
const process = tabManager.loadProcessIntoForm(processNumber, {
  switchTab: true,  // Switch to dados-peticao tab
  onFormFilled: () => {
    console.log('Form is now populated');
  }
});

if (process) {
  console.log('Process loaded:', process.process_number);
} else {
  console.log('Process not found');
}
```

### 7. Check Process Active Status
```javascript
// Check if specific process is selected
if (tabManager.isProcessActive('0010123-67.2024.5.02.0000')) {
  console.log('This process is currently selected');
}
```

### 8. Debug Information
```javascript
// Get debug info about current state
const info = tabManager.getDebugInfo();
console.log(info);
// Output:
// {
//   currentTab: 'meus-processos',
//   activeProcessNumber: '0010123-67.2024.5.02.0000',
//   activeProcess: { number: '...', status: '...', ... },
//   layoutMode: 'desktop',
//   eventListeners: { activeProcessChanged: 2, tabChanged: 1, ... }
// }
```

## Event Reference

### activeProcessChanged Event
Fired whenever the active process changes.

**Event Data:**
```javascript
{
  processNumber: "0010123-67.2024.5.02.0000" | null,
  process: { /* full process object */ } | null,
  timestamp: "2025-01-15T14:30:00.000Z",
  action: "selected" | "cleared",
  previousProcess: "0010123-67.2024.5.02.0000" | null  // when cleared
}
```

**Example:**
```javascript
tabManager.addEventListener('activeProcessChanged', (data) => {
  switch (data.action) {
    case 'selected':
      console.log('Process selected:', data.processNumber);
      break;
    case 'cleared':
      console.log('Process was:', data.previousProcess);
      break;
  }
});
```

### tabChanged Event
Fired when switching between tabs.

**Event Data:**
```javascript
{
  tab: "dados-peticao" | "meus-processos" | "trabia-chat",
  timestamp: "2025-01-15T14:30:00.000Z"
}
```

## Persistence

### How Selection is Saved
```javascript
// Automatically saved to:
// 1. localStorage: key = 'hprls_active_process'
//    Value: { processNumber: "...", timestamp: "..." }
// 2. AppSettings: key = 'lastActiveProcess'
//    Value: processNumber string
```

### How Selection is Restored
```javascript
// On TabManager initialization:
// 1. Try to load from localStorage
// 2. Fall back to AppSettings if not found
// 3. Verify process still exists in ProcessManager
// 4. If valid, restore selection (no event fired)
```

### Manual Persistence Check
```javascript
// Check what's stored
const stored = localStorage.getItem('hprls_active_process');
if (stored) {
  const data = JSON.parse(stored);
  console.log('Last selected:', data.processNumber);
}

// Clear storage manually (usually not needed)
localStorage.removeItem('hprls_active_process');
```

## Error Handling

### Invalid Process Number
```javascript
try {
  tabManager.setActiveProcess('invalid-number');
} catch (error) {
  console.error(error.message); // "Process not found: invalid-number"
  // Handle error - show user message
}
```

### Invalid Tab Name
```javascript
try {
  tabManager.switchTab('invalid-tab');
} catch (error) {
  console.error(error.message);
  // "Invalid tab name: invalid-tab. Available tabs: ..."
}
```

### Missing Dependencies
```javascript
try {
  // Will throw error if ProcessManager or AppSettings not provided
  const tabManager = new TabManager(null, appSettings);
} catch (error) {
  console.error(error.message); // "ProcessManager is required"
}
```

## Responsive Behavior

### Get Current Layout
```javascript
const mode = tabManager.getLayoutMode();

switch (mode) {
  case 'desktop':    // > 1200px - side by side layout
    break;
  case 'tablet':     // 768-1200px - stacked with tabs
    break;
  case 'mobile':     // < 768px - full width with modals
    break;
}
```

## Best Practices

### 1. Always Check Process Exists
```javascript
// ✅ Good
const process = tabManager.getActiveProcess();
if (process) {
  // Use process safely
}

// ❌ Avoid
const process = tabManager.getActiveProcess();
console.log(process.status); // May be null
```

### 2. Use Try-Catch for setActiveProcess
```javascript
// ✅ Good
try {
  tabManager.setActiveProcess(userSelectedNumber);
} catch (error) {
  showErrorDialog('Process not found');
}

// ❌ Avoid
tabManager.setActiveProcess(userSelectedNumber); // Uncaught error
```

### 3. Verify Tab Name
```javascript
// ✅ Good
const validTab = 'dados-peticao';
if (TabManager.AVAILABLE_TABS.includes(validTab)) {
  tabManager.switchTab(validTab);
}

// ❌ Avoid
tabManager.switchTab(userInput); // May throw
```

### 4. Remove Listeners When Done
```javascript
// ✅ Good
const handler = (data) => { /* ... */ };
tabManager.addEventListener('activeProcessChanged', handler);
// Later...
tabManager.removeEventListener('activeProcessChanged', handler);

// ❌ Avoid
tabManager.addEventListener('activeProcessChanged', (data) => {
  // Handler reference lost, cannot remove later
});
```

### 5. Use Minimal Data When Possible
```javascript
// ✅ Good - for quick checks
const selection = tabManager.getSelectedProcess();
if (selection && selection.processNumber === targetNumber) {
  // Match found, don't need full data yet
}

// Get full data only when needed
const fullProcess = tabManager.getActiveProcess();

// ❌ Avoid - unnecessary full data loads
for (let i = 0; i < 100; i++) {
  const p = tabManager.getActiveProcess(); // Fetches every time
}
```

## Cleanup

### Destroy Components Properly
```javascript
// When removing components from DOM
listComponent.destroy();
detailsComponent.destroy();

// This removes all listeners and clears references
```

## Troubleshooting

### Process Not Persisting
```javascript
// Check localStorage
const stored = localStorage.getItem('hprls_active_process');
console.log('localStorage:', stored);

// Check AppSettings
console.log('AppSettings:', appSettings.getSetting('lastActiveProcess'));

// Check ProcessManager has the process
const process = processManager.read('0010123-67.2024.5.02.0000');
console.log('In ProcessManager:', !!process);
```

### Events Not Firing
```javascript
// Verify listener is attached
console.log('Listeners:', tabManager.listenerCount('activeProcessChanged'));

// Verify right event name
// Valid events: 'activeProcessChanged', 'tabChanged', 'processLoadedForForm'

// Check event emitter
console.log('Debug:', tabManager.getDebugInfo());
```

### Selection Lost After Navigation
```javascript
// Selection should auto-restore if:
// 1. ProcessManager has the process
// 2. localStorage not cleared
// 3. AppSettings hasn't been reset

// Manual restore if needed
const lastProcess = appSettings.getSetting('lastActiveProcess');
if (lastProcess) {
  tabManager.setActiveProcess(lastProcess);
}
```

## API Reference

| Method | Returns | Throws | Notes |
|--------|---------|--------|-------|
| `setActiveProcess(processNumber)` | void | Error | Validates process exists |
| `getActiveProcess()` | Process \| null | - | Fetches from ProcessManager |
| `getSelectedProcess()` | Object \| null | - | Minimal data only |
| `clearActiveProcess()` | void | - | Fires event with null |
| `switchTab(tabName)` | boolean | Error | Validates tab name |
| `getCurrentTab()` | string | - | Returns active tab |
| `addEventListener(event, callback)` | void | - | Extends EventEmitter |
| `removeEventListener(event, callback)` | void | - | Extends EventEmitter |
| `isProcessActive(processNumber)` | boolean | - | Quick check |
| `getLayoutMode()` | string | - | Returns viewport size mode |
| `loadProcessIntoForm(number, options)` | Process \| null | - | Convenience method |
| `getDebugInfo()` | Object | - | Development only |

---

**Version:** 1.0  
**Last Updated:** January 2025  
**Requirements Addressed:** 7, 12  
