const fc = require('fast-check');
const ProcessListComponent = require('../js/components/ProcessListComponent');

/**
 * Test suite for ProcessListComponent search and filter functionality
 * Tests focus on:
 * - Search performance (<50ms for 1000 processes)
 * - Filter accuracy with AND logic
 * - Combined search+filter operations
 * - Sorting stability and correctness
 * - Autocomplete suggestions
 * - Debounce mechanism
 */

// Mock ProcessManager for testing
class MockProcessManager {
  constructor(processes = []) {
    this.processes = processes;
    this.listeners = {};
  }

  readAll() {
    return [...this.processes];
  }

  getProcessByNumber(processNumber) {
    return this.processes.find(p => p.number === processNumber || p.processNumber === processNumber);
  }

  delete(processNumber) {
    this.processes = this.processes.filter(p => (p.number || p.processNumber) !== processNumber);
    return true;
  }

  updateStatus(processNumber, newStatus) {
    const process = this.getProcessByNumber(processNumber);
    if (process) {
      process.status = newStatus;
    }
    return { success: true };
  }

  on(eventName, listener) {
    if (!this.listeners[eventName]) {
      this.listeners[eventName] = [];
    }
    this.listeners[eventName].push(listener);
  }

  off(eventName, listener) {
    if (this.listeners[eventName]) {
      this.listeners[eventName] = this.listeners[eventName].filter(l => l !== listener);
    }
  }

  emit(eventName, data) {
    if (this.listeners[eventName]) {
      this.listeners[eventName].forEach(listener => listener(data));
    }
  }
}

// Test data generators
const generateProcess = (overrides = {}) => {
  return {
    number: `${Math.floor(Math.random() * 9000000000000) + 1000000000000}`,
    processNumber: `${Math.floor(Math.random() * 9000000000000) + 1000000000000}`,
    claimant: 'Reclamante Exemplo',
    defendant: 'Reclamado Exemplo',
    judge: 'Juiz Exemplo',
    status: 'active',
    trtNumber: '15',
    hearingDate: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    ...overrides
  };
};

const generateProcesses = (count, baseOverrides = {}) => {
  const processes = [];
  for (let i = 0; i < count; i++) {
    processes.push(generateProcess({
      claimant: `Reclamante ${i}`,
      defendant: `Reclamado ${i}`,
      judge: `Juiz ${i}`,
      status: ['active', 'pending', 'concluded'][i % 3],
      ...baseOverrides
    }));
  }
  return processes;
};

describe('ProcessListComponent - Search and Filter', () => {
  let component;
  let processManager;
  let container;

  beforeEach(() => {
    // Create mock container
    container = document.createElement('div');
    container.id = 'test-process-list';
    document.body.appendChild(container);
  });

  afterEach(() => {
    if (component) {
      component.destroy();
    }
    if (container && document.body.contains(container)) {
      document.body.removeChild(container);
    }
  });

  describe('Unit Tests - Search Method', () => {
    test('search() should return all processes for empty query', () => {
      const processes = generateProcesses(10);
      processManager = new MockProcessManager(processes);
      component = new ProcessListComponent('test-process-list', processManager);

      const results = component.search('');
      expect(results.length).toBe(10);
    });

    test('search() should find process by partial process number', () => {
      const processes = [
        generateProcess({ processNumber: '0001234567890' }),
        generateProcess({ processNumber: '0009876543210' }),
        generateProcess({ processNumber: '0005555555555' })
      ];
      processManager = new MockProcessManager(processes);
      component = new ProcessListComponent('test-process-list', processManager);

      const results = component.search('123');
      expect(results.length).toBeGreaterThanOrEqual(1);
    });

    test('search() should find by defendant name (case-insensitive)', () => {
      const processes = [
        generateProcess({ defendant: 'EMPRESA XYZ LTDA' }),
        generateProcess({ defendant: 'Empresa ABC SA' }),
        generateProcess({ defendant: 'Governo Federal' })
      ];
      processManager = new MockProcessManager(processes);
      component = new ProcessListComponent('test-process-list', processManager);

      const results = component.search('empresa');
      expect(results.length).toBeGreaterThanOrEqual(2);
    });

    test('search() should find by claimant name (case-insensitive)', () => {
      const processes = [
        generateProcess({ claimant: 'JOÃO SILVA' }),
        generateProcess({ claimant: 'Maria Santos' }),
        generateProcess({ claimant: 'Pedro Costa' })
      ];
      processManager = new MockProcessManager(processes);
      component = new ProcessListComponent('test-process-list', processManager);

      const results = component.search('joão');
      expect(results.length).toBeGreaterThanOrEqual(1);
    });

    test('search() should find by judge name', () => {
      const processes = [
        generateProcess({ judge: 'Juiz Carlos Alberto' }),
        generateProcess({ judge: 'Juiza Rosa Martins' }),
        generateProcess({ judge: 'Juiz Fernando Pereira' })
      ];
      processManager = new MockProcessManager(processes);
      component = new ProcessListComponent('test-process-list', processManager);

      const results = component.search('carlos');
      expect(results.length).toBeGreaterThanOrEqual(1);
    });

    test('search() performance should be < 50ms for 1000 processes', () => {
      const processes = generateProcesses(1000);
      processManager = new MockProcessManager(processes);
      component = new ProcessListComponent('test-process-list', processManager);

      const startTime = performance.now();
      const results = component.search('reclamado 500');
      const elapsed = performance.now() - startTime;

      expect(elapsed).toBeLessThan(50);
      expect(results.length).toBeGreaterThanOrEqual(0);
    });

    test('search() should return empty array for no matches', () => {
      const processes = generateProcesses(5);
      processManager = new MockProcessManager(processes);
      component = new ProcessListComponent('test-process-list', processManager);

      const results = component.search('NONEXISTENTTERM12345');
      expect(results.length).toBe(0);
    });
  });

  describe('Unit Tests - Filter Method', () => {
    test('filter() should return all processes for empty criteria', () => {
      const processes = generateProcesses(10);
      processManager = new MockProcessManager(processes);
      component = new ProcessListComponent('test-process-list', processManager);

      const results = component.filter({});
      expect(results.length).toBe(10);
    });

    test('filter() should filter by status', () => {
      const processes = [
        generateProcess({ status: 'active' }),
        generateProcess({ status: 'active' }),
        generateProcess({ status: 'pending' }),
        generateProcess({ status: 'concluded' })
      ];
      processManager = new MockProcessManager(processes);
      component = new ProcessListComponent('test-process-list', processManager);

      const results = component.filter({ status: 'active' });
      expect(results.length).toBe(2);
      expect(results.every(p => p.status === 'active')).toBe(true);
    });

    test('filter() should filter by defendant name', () => {
      const processes = [
        generateProcess({ defendant: 'EMPRESA A' }),
        generateProcess({ defendant: 'EMPRESA B' }),
        generateProcess({ defendant: 'Governo' })
      ];
      processManager = new MockProcessManager(processes);
      component = new ProcessListComponent('test-process-list', processManager);

      const results = component.filter({ defendant: 'EMPRESA' });
      expect(results.length).toBe(2);
    });

    test('filter() should filter by claimant name', () => {
      const processes = [
        generateProcess({ claimant: 'JOÃO' }),
        generateProcess({ claimant: 'MARIA' }),
        generateProcess({ claimant: 'JOÃO' })
      ];
      processManager = new MockProcessManager(processes);
      component = new ProcessListComponent('test-process-list', processManager);

      const results = component.filter({ claimant: 'JOÃO' });
      expect(results.length).toBe(2);
    });

    test('filter() with multiple criteria should use AND logic', () => {
      const processes = [
        generateProcess({ status: 'active', defendant: 'EMPRESA X' }),
        generateProcess({ status: 'active', defendant: 'EMPRESA Y' }),
        generateProcess({ status: 'pending', defendant: 'EMPRESA X' })
      ];
      processManager = new MockProcessManager(processes);
      component = new ProcessListComponent('test-process-list', processManager);

      const results = component.filter({ status: 'active', defendant: 'EMPRESA X' });
      expect(results.length).toBe(1);
      expect(results[0].status).toBe('active');
      expect(results[0].defendant).toBe('EMPRESA X');
    });

    test('filter() should filter by TRT number', () => {
      const processes = [
        generateProcess({ trtNumber: '15' }),
        generateProcess({ trtNumber: '15' }),
        generateProcess({ trtNumber: '12' })
      ];
      processManager = new MockProcessManager(processes);
      component = new ProcessListComponent('test-process-list', processManager);

      const results = component.filter({ trNumber: '15' });
      expect(results.length).toBe(2);
    });

    test('filter() performance should be < 20ms', () => {
      const processes = generateProcesses(1000);
      processManager = new MockProcessManager(processes);
      component = new ProcessListComponent('test-process-list', processManager);

      const startTime = performance.now();
      const results = component.filter({ status: 'active' });
      const elapsed = performance.now() - startTime;

      expect(elapsed).toBeLessThan(20);
    });
  });

  describe('Unit Tests - Search And Filter Combined', () => {
    test('searchAndFilter() should apply search first, then filter', () => {
      const processes = [
        generateProcess({ processNumber: '1111', defendant: 'EMPRESA X', status: 'active' }),
        generateProcess({ processNumber: '1111', defendant: 'EMPRESA Y', status: 'pending' }),
        generateProcess({ processNumber: '2222', defendant: 'EMPRESA X', status: 'active' })
      ];
      processManager = new MockProcessManager(processes);
      component = new ProcessListComponent('test-process-list', processManager);

      const results = component.searchAndFilter('1111', { status: 'active' });
      expect(results.length).toBe(1);
      expect(results[0].processNumber).toBe('1111');
      expect(results[0].status).toBe('active');
    });

    test('searchAndFilter() should return empty when no results after filter', () => {
      const processes = [
        generateProcess({ processNumber: '1111', status: 'pending' })
      ];
      processManager = new MockProcessManager(processes);
      component = new ProcessListComponent('test-process-list', processManager);

      const results = component.searchAndFilter('1111', { status: 'active' });
      expect(results.length).toBe(0);
    });

    test('searchAndFilter() performance should be < 50ms', () => {
      const processes = generateProcesses(1000);
      processManager = new MockProcessManager(processes);
      component = new ProcessListComponent('test-process-list', processManager);

      const startTime = performance.now();
      const results = component.searchAndFilter('reclamado', { status: 'active' });
      const elapsed = performance.now() - startTime;

      expect(elapsed).toBeLessThan(50);
    });
  });

  describe('Unit Tests - Sorting', () => {
    test('getSortedProcesses() should sort by hearing date ascending (default)', () => {
      const date1 = new Date('2024-01-01').toISOString();
      const date2 = new Date('2024-02-01').toISOString();
      const date3 = new Date('2024-03-01').toISOString();

      const processes = [
        generateProcess({ hearingDate: date3 }),
        generateProcess({ hearingDate: date1 }),
        generateProcess({ hearingDate: date2 })
      ];
      processManager = new MockProcessManager(processes);
      component = new ProcessListComponent('test-process-list', processManager);

      const sorted = component.getSortedProcesses();
      expect(new Date(sorted[0].hearingDate).getTime()).toBeLessThanOrEqual(
        new Date(sorted[1].hearingDate).getTime()
      );
    });

    test('getSortedProcesses() should sort by save date descending', () => {
      const date1 = new Date('2024-01-01').toISOString();
      const date2 = new Date('2024-02-01').toISOString();
      const date3 = new Date('2024-03-01').toISOString();

      const processes = [
        generateProcess({ createdAt: date1 }),
        generateProcess({ createdAt: date3 }),
        generateProcess({ createdAt: date2 })
      ];
      processManager = new MockProcessManager(processes);
      component = new ProcessListComponent('test-process-list', processManager);

      const sorted = component.getSortedProcesses(null, 'save_date');
      expect(new Date(sorted[0].createdAt).getTime()).toBeGreaterThanOrEqual(
        new Date(sorted[1].createdAt).getTime()
      );
    });

    test('getSortedProcesses() should sort by status', () => {
      const processes = [
        generateProcess({ status: 'concluded' }),
        generateProcess({ status: 'pending' }),
        generateProcess({ status: 'active' })
      ];
      processManager = new MockProcessManager(processes);
      component = new ProcessListComponent('test-process-list', processManager);

      const sorted = component.getSortedProcesses(null, 'status');
      expect(sorted[0].status).toBe('pending');
      expect(sorted[1].status).toBe('active');
      expect(sorted[2].status).toBe('concluded');
    });

    test('getSortedProcesses() should sort by defendant name', () => {
      const processes = [
        generateProcess({ defendant: 'Zebra Corp' }),
        generateProcess({ defendant: 'Apple Inc' }),
        generateProcess({ defendant: 'Mango Ltd' })
      ];
      processManager = new MockProcessManager(processes);
      component = new ProcessListComponent('test-process-list', processManager);

      const sorted = component.getSortedProcesses(null, 'defendant');
      expect(sorted[0].defendant).toBe('Apple Inc');
      expect(sorted[1].defendant).toBe('Mango Ltd');
      expect(sorted[2].defendant).toBe('Zebra Corp');
    });

    test('getSortedProcesses() should handle processes with missing dates', () => {
      const processes = [
        generateProcess({ hearingDate: null }),
        generateProcess({ hearingDate: '2024-01-01' }),
        generateProcess({ hearingDate: null })
      ];
      processManager = new MockProcessManager(processes);
      component = new ProcessListComponent('test-process-list', processManager);

      const sorted = component.getSortedProcesses(null, 'hearing_date');
      // Processes with dates should come before those without
      expect(sorted[0].hearingDate).toBe('2024-01-01');
    });
  });

  describe('Unit Tests - Search Suggestions', () => {
    test('getSearchSuggestions() should return defendant suggestions', () => {
      const processes = [
        generateProcess({ defendant: 'EMPRESA ALPHA' }),
        generateProcess({ defendant: 'EMPRESA BETA' }),
        generateProcess({ defendant: 'Governo' })
      ];
      processManager = new MockProcessManager(processes);
      component = new ProcessListComponent('test-process-list', processManager);

      const suggestions = component.getSearchSuggestions('EMPRESA');
      expect(suggestions.length).toBeGreaterThan(0);
      expect(suggestions.some(s => s.includes('EMPRESA'))).toBe(true);
    });

    test('getSearchSuggestions() should return claimant suggestions', () => {
      const processes = [
        generateProcess({ claimant: 'JOÃO SILVA' }),
        generateProcess({ claimant: 'JOÃO COSTA' }),
        generateProcess({ claimant: 'MARIA SANTOS' })
      ];
      processManager = new MockProcessManager(processes);
      component = new ProcessListComponent('test-process-list', processManager);

      const suggestions = component.getSearchSuggestions('JOÃO');
      expect(suggestions.length).toBeGreaterThan(0);
    });

    test('getSearchSuggestions() should return max 10 suggestions', () => {
      const processes = [];
      for (let i = 0; i < 20; i++) {
        processes.push(generateProcess({ defendant: `EMPRESA ${i}` }));
      }
      processManager = new MockProcessManager(processes);
      component = new ProcessListComponent('test-process-list', processManager);

      const suggestions = component.getSearchSuggestions('EMPRESA');
      expect(suggestions.length).toBeLessThanOrEqual(10);
    });

    test('getSearchSuggestions() should return empty for empty query', () => {
      const processes = generateProcesses(5);
      processManager = new MockProcessManager(processes);
      component = new ProcessListComponent('test-process-list', processManager);

      const suggestions = component.getSearchSuggestions('');
      expect(suggestions.length).toBe(0);
    });
  });

  describe('Unit Tests - Debounce', () => {
    jest.useFakeTimers();

    test('debounceSearch() should delay callback execution', (done) => {
      processManager = new MockProcessManager(generateProcesses(5));
      component = new ProcessListComponent('test-process-list', processManager);

      const callback = jest.fn();
      component.debounceSearch('test', callback, 100);

      // Should not call immediately
      expect(callback).not.toHaveBeenCalled();

      // Should call after debounce delay
      jest.advanceTimersByTime(100);
      expect(callback).toHaveBeenCalledWith('test');
      expect(callback).toHaveBeenCalledTimes(1);

      jest.useRealTimers();
      done();
    });

    test('debounceSearch() should cancel previous timer on new call', (done) => {
      processManager = new MockProcessManager(generateProcesses(5));
      component = new ProcessListComponent('test-process-list', processManager);

      const callback = jest.fn();

      // First debounce
      component.debounceSearch('test1', callback, 100);
      jest.advanceTimersByTime(50);

      // Second debounce (should cancel first)
      component.debounceSearch('test2', callback, 100);
      jest.advanceTimersByTime(50);

      // Should still not have called (total 100ms, but reset at 50ms)
      expect(callback).not.toHaveBeenCalled();

      // Now advance enough for second timeout
      jest.advanceTimersByTime(100);
      expect(callback).toHaveBeenCalledTimes(1);
      expect(callback).toHaveBeenCalledWith('test2');

      jest.useRealTimers();
      done();
    });

    afterEach(() => {
      jest.useRealTimers();
    });
  });

  describe('Property-Based Tests', () => {
    test('**Validates: Requirements 2, 10** - search() should always return matching processes', () => {
      fc.assert(
        fc.property(
          fc.array(fc.record({
            processNumber: fc.string().filter(s => s.length > 0),
            defendant: fc.string(),
            claimant: fc.string(),
            judge: fc.string(),
            status: fc.constantFrom('active', 'pending', 'concluded'),
            trtNumber: fc.string(),
            hearingDate: fc.option(fc.iso8601()),
            createdAt: fc.iso8601()
          }), { minLength: 1, maxLength: 100 }),
          fc.string()
        ),
        (testProcesses, searchQuery) => {
          processManager = new MockProcessManager(testProcesses);
          component = new ProcessListComponent('test-process-list', processManager);

          const results = component.search(searchQuery);

          // Results should be a subset of all processes
          expect(results.length).toBeLessThanOrEqual(testProcesses.length);

          // All results should come from original processes
          results.forEach(result => {
            expect(testProcesses).toContainEqual(result);
          });

          component.destroy();
        }
      );
    });

    test('**Validates: Requirements 2, 10** - filter() should use AND logic for all criteria', () => {
      fc.assert(
        fc.property(
          fc.array(fc.record({
            processNumber: fc.string().filter(s => s.length > 0),
            defendant: fc.string(),
            claimant: fc.string(),
            status: fc.constantFrom('active', 'pending', 'concluded'),
            trtNumber: fc.string(),
            hearingDate: fc.option(fc.iso8601()),
            createdAt: fc.iso8601()
          }), { minLength: 1, maxLength: 100 }),
          fc.option(fc.constantFrom('active', 'pending', 'concluded')),
          fc.option(fc.string()),
          fc.option(fc.string())
        ),
        (testProcesses, status, defendant, claimant) => {
          processManager = new MockProcessManager(testProcesses);
          component = new ProcessListComponent('test-process-list', processManager);

          const criteria = {};
          if (status) criteria.status = status;
          if (defendant) criteria.defendant = defendant;
          if (claimant) criteria.claimant = claimant;

          const results = component.filter(criteria);

          // All results must match ALL criteria
          results.forEach(process => {
            if (status) {
              expect(process.status).toBe(status);
            }
            if (defendant) {
              expect((process.defendant || '').toUpperCase()).toContain(defendant.toUpperCase());
            }
            if (claimant) {
              expect((process.claimant || '').toUpperCase()).toContain(claimant.toUpperCase());
            }
          });

          component.destroy();
        }
      );
    });

    test('**Validates: Requirements 2, 10** - getSortedProcesses() should preserve all processes', () => {
      fc.assert(
        fc.property(
          fc.array(fc.record({
            processNumber: fc.string().filter(s => s.length > 0),
            defendant: fc.string(),
            claimant: fc.string(),
            status: fc.constantFrom('active', 'pending', 'concluded'),
            trtNumber: fc.string(),
            hearingDate: fc.option(fc.iso8601()),
            createdAt: fc.iso8601()
          }), { minLength: 1, maxLength: 100 }),
          fc.constantFrom('hearing_date', 'save_date', 'status', 'defendant')
        ),
        (testProcesses, sortBy) => {
          processManager = new MockProcessManager(testProcesses);
          component = new ProcessListComponent('test-process-list', processManager);

          const sorted = component.getSortedProcesses(null, sortBy);

          // Should have same number of processes
          expect(sorted.length).toBe(testProcesses.length);

          // Should contain all original processes
          testProcesses.forEach(process => {
            expect(sorted).toContainEqual(process);
          });

          component.destroy();
        }
      );
    });
  });

  describe('Edge Cases', () => {
    test('search() should handle special characters in query', () => {
      const processes = [
        generateProcess({ processNumber: '0000000-00.0000.0.00.0000' })
      ];
      processManager = new MockProcessManager(processes);
      component = new ProcessListComponent('test-process-list', processManager);

      const results = component.search('0000-00');
      expect(results.length).toBeGreaterThanOrEqual(0);
    });

    test('search() should be case-insensitive', () => {
      const processes = [
        generateProcess({ defendant: 'EMPRESA ABC' })
      ];
      processManager = new MockProcessManager(processes);
      component = new ProcessListComponent('test-process-list', processManager);

      const results1 = component.search('empresa');
      const results2 = component.search('EMPRESA');
      const results3 = component.search('EmPrEsA');

      expect(results1.length).toBe(results2.length);
      expect(results2.length).toBe(results3.length);
    });

    test('filter() should handle empty defendant criteria gracefully', () => {
      const processes = generateProcesses(5);
      processManager = new MockProcessManager(processes);
      component = new ProcessListComponent('test-process-list', processManager);

      const results = component.filter({ defendant: '' });
      // Empty defendant should not filter
      expect(results.length).toBeGreaterThan(0);
    });

    test('getSortedProcesses() should be stable (maintain order for equal values)', () => {
      const date = '2024-01-01';
      const processes = [
        generateProcess({ hearingDate: date, processNumber: 'AAA' }),
        generateProcess({ hearingDate: date, processNumber: 'BBB' }),
        generateProcess({ hearingDate: date, processNumber: 'CCC' })
      ];
      processManager = new MockProcessManager(processes);
      component = new ProcessListComponent('test-process-list', processManager);

      const sorted = component.getSortedProcesses(null, 'hearing_date');
      // All have same hearing date, so order should be preserved
      expect(sorted[0].processNumber).toBe('AAA');
      expect(sorted[1].processNumber).toBe('BBB');
      expect(sorted[2].processNumber).toBe('CCC');
    });
  });

  describe('Integration Tests', () => {
    test('Multiple search operations should use consistent index', () => {
      const processes = generateProcesses(20);
      processManager = new MockProcessManager(processes);
      component = new ProcessListComponent('test-process-list', processManager);

      const results1 = component.search('reclamado');
      const results2 = component.search('reclamado');

      expect(results1.length).toBe(results2.length);
      expect(results1).toEqual(results2);
    });

    test('Complex search + filter + sort should work together', () => {
      const processes = [
        generateProcess({ processNumber: '1111', defendant: 'EMPRESA X', status: 'active', hearingDate: '2024-03-01' }),
        generateProcess({ processNumber: '1111', defendant: 'EMPRESA X', status: 'active', hearingDate: '2024-01-01' }),
        generateProcess({ processNumber: '2222', defendant: 'EMPRESA X', status: 'active', hearingDate: '2024-02-01' })
      ];
      processManager = new MockProcessManager(processes);
      component = new ProcessListComponent('test-process-list', processManager);

      const searchResults = component.searchAndFilter('1111', { status: 'active' });
      const sorted = component.getSortedProcesses(searchResults, 'hearing_date');

      expect(sorted.length).toBe(2);
      expect(sorted[0].hearingDate).toBe('2024-01-01');
      expect(sorted[1].hearingDate).toBe('2024-03-01');
    });
  });
});
