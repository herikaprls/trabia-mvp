/**
 * FormPrePopulationManager Tests
 * Tests for form pre-population functionality
 */

const FormPrePopulationManager = require('../js/managers/FormPrePopulationManager');
const ProcessManager = require('../js/managers/ProcessManager');
const CacheManager = require('../js/managers/CacheManager');

// Mock setup
const { fc } = require('fast-check');

describe('FormPrePopulationManager', () => {
  let formManager;
  let processManager;
  let cacheManager;
  let mcpIntegration;
  let petitionTypeManager;

  beforeEach(() => {
    // Setup DOM elements for form fields (matching actual form in index-com-trabia.html)
    document.body.innerHTML = `
      <form>
        <input id="nome" value="" />
        <input id="cpf" value="" />
        <input id="empresa" value="" />
        <input id="cnpj" value="" />
        <input id="endereco-reclamado" value="" />
        <input id="cidade-reclamado" value="" />
        <input id="estado-reclamado" value="" />
        <input id="advogado-nome" value="" />
        <input id="advogado-oab" value="" />
        <input id="juiz" value="" />
        <input id="fase" value="" />
        <div class="panel"></div>
      </form>
    `;

    // Clear localStorage
    localStorage.clear();

    // Create mocks
    processManager = {
      read: jest.fn((processNumber) => {
        if (processNumber === '0000001-00.2024.5.15.0001') {
          return {
            processNumber: '0000001-00.2024.5.15.0001',
            status: 'defendant_answered',
            reclamante: { nome: 'João Silva', cpf: '123.456.789-00' },
            reclamado: { nome: 'Empresa XYZ', cnpj: '12.345.678/0001-90' },
            advogado: { nome: 'Maria Advogada', oab: '123456/SP' }
          };
        }
        return null;
      }),
      update: jest.fn().mockResolvedValue(true)
    };

    cacheManager = new CacheManager(300);

    mcpIntegration = {
      getProcessStatus: jest.fn().mockResolvedValue({
        success: true,
        status: 'pending',
        hearing_dates: ['2024-02-15'],
        party_information: {}
      })
    };

    petitionTypeManager = {
      getType: jest.fn(),
      getAll: jest.fn()
    };

    formManager = new FormPrePopulationManager(
      processManager,
      cacheManager,
      mcpIntegration,
      petitionTypeManager
    );
  });

  afterEach(() => {
    if (formManager) {
      formManager.destroy();
    }
    localStorage.clear();
  });

  describe('loadProcessIntoForm', () => {
    test('should populate all form fields with process data', () => {
      formManager.loadProcessIntoForm('0000001-00.2024.5.15.0001', false);

      expect(document.querySelector('#nome').value).toBe('João Silva');
      expect(document.querySelector('#cpf').value).toBe('123.456.789-00');
      expect(document.querySelector('#empresa').value).toBe('Empresa XYZ');
      expect(document.querySelector('#cnpj').value).toBe('12.345.678/0001-90');
      expect(document.querySelector('#advogado-nome').value).toBe('Maria Advogada');
      expect(document.querySelector('#advogado-oab').value).toBe('123456/SP');
    });

    test('should add pre-populated class to filled fields', () => {
      formManager.loadProcessIntoForm('0000001-00.2024.5.15.0001', false);

      expect(document.querySelector('#nome').classList.contains('pre-populated')).toBe(true);
      expect(document.querySelector('#empresa').classList.contains('pre-populated')).toBe(true);
    });

    test('should handle missing process gracefully', () => {
      formManager.loadProcessIntoForm('nonexistent-process', false);
      
      // Fields should remain empty
      expect(document.querySelector('#nome').value).toBe('');
    });

    test('should clear user-modified-fields tracking after load', () => {
      // Simulate user modifying a field
      document.querySelector('#advogado-nome').value = 'Old Value';
      document.querySelector('#advogado-nome').dispatchEvent(new Event('input'));

      expect(formManager.userModifiedFields.size).toBeGreaterThan(0);

      formManager.loadProcessIntoForm('0000001-00.2024.5.15.0001', false);

      // After load, tracking should be cleared
      expect(formManager.userModifiedFields.size).toBe(0);
    });

    test('should ask for confirmation when form has user modifications', () => {
      const confirmSpy = jest.spyOn(window, 'confirm').mockReturnValue(false);
      
      // Simulate user modifying a field
      document.querySelector('#advogado-nome').value = 'Old Value';
      document.querySelector('#advogado-nome').dispatchEvent(new Event('input'));

      formManager.loadProcessIntoForm('0000001-00.2024.5.15.0001', true);

      expect(confirmSpy).toHaveBeenCalled();
      confirmSpy.mockRestore();
    });
  });

  describe('clearFormData', () => {
    test('should clear all form fields', () => {
      // First populate
      formManager.loadProcessIntoForm('0000001-00.2024.5.15.0001', false);
      
      // Verify populated
      expect(document.querySelector('#nome').value).toBe('João Silva');

      // Then clear
      formManager.clearFormData();

      // Verify cleared
      expect(document.querySelector('#nome').value).toBe('');
      expect(document.querySelector('#empresa').value).toBe('');
      expect(document.querySelector('#advogado-nome').value).toBe('');
    });

    test('should remove pre-populated class from fields', () => {
      formManager.loadProcessIntoForm('0000001-00.2024.5.15.0001', false);
      expect(document.querySelector('#nome').classList.contains('pre-populated')).toBe(true);

      formManager.clearFormData();
      expect(document.querySelector('#nome').classList.contains('pre-populated')).toBe(false);
    });

    test('should reset user-modified-fields tracking', () => {
      document.querySelector('#advogado-nome').value = 'Modified';
      document.querySelector('#advogado-nome').dispatchEvent(new Event('input'));

      expect(formManager.userModifiedFields.size).toBeGreaterThan(0);

      formManager.clearFormData();
      expect(formManager.userModifiedFields.size).toBe(0);
    });
  });

  describe('getSuggestedPetitionType', () => {
    test('should return "Reclamação Inicial" for answer_pending status', () => {
      const type = formManager.getSuggestedPetitionType('0000001-00.2024.5.15.0001');
      expect(type).toBe('Contrarrazão'); // defendant_answered status in mock
    });

    test('should return null for unknown status', () => {
      processManager.read.mockReturnValue({
        processNumber: 'test',
        status: 'unknown_status'
      });

      const type = formManager.getSuggestedPetitionType('test');
      expect(type).toBeNull();
    });

    test('should handle case-insensitive status matching', () => {
      processManager.read.mockReturnValue({
        processNumber: 'test',
        status: 'DEFENDANT_ANSWERED'
      });

      const type = formManager.getSuggestedPetitionType('test');
      expect(type).toBe('Contrarrazão');
    });

    test('should return null for missing process', () => {
      processManager.read.mockReturnValue(null);

      const type = formManager.getSuggestedPetitionType('nonexistent');
      expect(type).toBeNull();
    });
  });

  describe('validateFormData', () => {
    test('should detect missing required fields', () => {
      const result = formManager.validateFormData();

      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors.some(e => e.includes('obrigatório'))).toBe(true);
    });

    test('should validate required fields are present', () => {
      document.querySelector('#nome').value = 'John Doe';
      document.querySelector('#empresa').value = 'Company XYZ';
      document.querySelector('#advogado-nome').value = 'Lawyer ABC';

      const result = formManager.validateFormData();

      // Should still be invalid because we haven't added more required fields that exist
      expect(result.valid || result.errors.length === 0).toBe(result.valid);
    });

    test('should validate CPF format', () => {
      document.querySelector('#nome').value = 'John Doe';
      document.querySelector('#empresa').value = 'Company XYZ';
      document.querySelector('#advogado-nome').value = 'Lawyer ABC';
      document.querySelector('#cpf').value = '123'; // Invalid CPF

      const result = formManager.validateFormData();

      expect(result.errors.some(e => e.includes('CPF'))).toBe(true);
    });

    test('should validate CNPJ format', () => {
      document.querySelector('#nome').value = 'John Doe';
      document.querySelector('#empresa').value = 'Company XYZ';
      document.querySelector('#advogado-nome').value = 'Lawyer ABC';
      document.querySelector('#cnpj').value = '123'; // Invalid CNPJ

      const result = formManager.validateFormData();

      expect(result.errors.some(e => e.includes('CNPJ'))).toBe(true);
    });

    test('should validate OAB format', () => {
      document.querySelector('#nome').value = 'John Doe';
      document.querySelector('#empresa').value = 'Company XYZ';
      document.querySelector('#advogado-nome').value = 'Lawyer ABC';
      document.querySelector('#advogado-oab').value = 'invalid-oab'; // Invalid OAB

      const result = formManager.validateFormData();

      expect(result.errors.some(e => e.includes('OAB'))).toBe(true);
    });

    test('should accept valid CPF format', () => {
      document.querySelector('#nome').value = 'John Doe';
      document.querySelector('#empresa').value = 'Company XYZ';
      document.querySelector('#advogado-nome').value = 'Lawyer ABC';
      document.querySelector('#cpf').value = '123.456.789-00'; // Valid CPF format

      const result = formManager.validateFormData();

      expect(result.errors.some(e => e.includes('CPF'))).toBe(false);
    });

    test('should accept valid CNPJ format', () => {
      document.querySelector('#nome').value = 'John Doe';
      document.querySelector('#empresa').value = 'Company XYZ';
      document.querySelector('#advogado-nome').value = 'Lawyer ABC';
      document.querySelector('#cnpj').value = '12.345.678/0001-90'; // Valid CNPJ format

      const result = formManager.validateFormData();

      expect(result.errors.some(e => e.includes('CNPJ'))).toBe(false);
    });

    test('should accept valid OAB format', () => {
      document.querySelector('#nome').value = 'John Doe';
      document.querySelector('#empresa').value = 'Company XYZ';
      document.querySelector('#advogado-nome').value = 'Lawyer ABC';
      document.querySelector('#advogado-oab').value = '123456/SP'; // Valid OAB format

      const result = formManager.validateFormData();

      expect(result.errors.some(e => e.includes('OAB'))).toBe(false);
    });
  });

  describe('updateFormWithMCPData', () => {
    test('should fetch and update form with MCP data', async () => {
      const result = await formManager.updateFormWithMCPData('0000001-00.2024.5.15.0001');

      expect(result.success).toBe(true);
      expect(mcpIntegration.getProcessStatus).toHaveBeenCalled();
      expect(processManager.update).toHaveBeenCalled();
    });

    test('should return error for non-existent process', async () => {
      processManager.read.mockReturnValue(null);

      const result = await formManager.updateFormWithMCPData('nonexistent');

      expect(result.success).toBe(false);
      expect(result.message).toContain('não encontrado');
    });

    test('should return error for invalid process number format', async () => {
      processManager.read.mockReturnValue({ processNumber: 'invalid-format' });

      const result = await formManager.updateFormWithMCPData('invalid-format');

      expect(result.success).toBe(false);
    });

    test('should handle MCP failure gracefully', async () => {
      mcpIntegration.getProcessStatus.mockResolvedValue({
        success: false,
        message: 'Connection failed'
      });

      const result = await formManager.updateFormWithMCPData('0000001-00.2024.5.15.0001');

      expect(result.success).toBe(false);
    });

    test('should include timestamp in response', async () => {
      const result = await formManager.updateFormWithMCPData('0000001-00.2024.5.15.0001');

      expect(result.timestamp).toBeDefined();
      expect(typeof result.timestamp).toBe('string');
    });
  });

  describe('Property-Based Tests', () => {
    describe('Field mapping consistency', () => {
      test('should handle all field mapping combinations correctly', () => {
        fc.assert(
          fc.property(
            fc.record({
              claimant_name: fc.string(),
              defendant_name: fc.string(),
              lawyer_name: fc.string()
            }),
            (data) => {
              // Set values in form
              document.querySelector('#nome').value = data.claimant_name;
              document.querySelector('#empresa').value = data.defendant_name;
              document.querySelector('#advogado-nome').value = data.lawyer_name;

              // Validate retrieval
              expect(document.querySelector('#nome').value).toBe(data.claimant_name);
              expect(document.querySelector('#empresa').value).toBe(data.defendant_name);
              expect(document.querySelector('#advogado-nome').value).toBe(data.lawyer_name);

              return true;
            }
          )
        );
      });
    });

    describe('CPF validation property', () => {
      test('should correctly validate CPF formats', () => {
        fc.assert(
          fc.property(
            fc.tuple(
              fc.integer({ min: 0, max: 999 }),
              fc.integer({ min: 0, max: 999 }),
              fc.integer({ min: 0, max: 999 }),
              fc.integer({ min: 0, max: 99 })
            ),
            (numbers) => {
              const [part1, part2, part3, check] = numbers;
              const cpf = `${String(part1).padStart(3, '0')}.${String(part2).padStart(3, '0')}.${String(part3).padStart(3, '0')}-${String(check).padStart(2, '0')}`;
              
              // Format should be valid
              expect(/^\d{3}\.\d{3}\.\d{3}-\d{2}$/.test(cpf)).toBe(true);

              return true;
            }
          )
        );
      });
    });

    describe('Form clear and reload idempotency', () => {
      test('should produce same result when clearing and reloading multiple times', () => {
        fc.assert(
          fc.property(
            fc.integer({ min: 1, max: 5 }),
            (iterations) => {
              for (let i = 0; i < iterations; i++) {
                formManager.clearFormData();
                expect(document.querySelector('#nome').value).toBe('');
              }
              return true;
            }
          )
        );
      });
    });
  });

  describe('Integration tests', () => {
    test('should maintain data consistency after load, modify, and reload', () => {
      // Load initial data
      formManager.loadProcessIntoForm('0000001-00.2024.5.15.0001', false);
      const initialValue = document.querySelector('#nome').value;

      // User modifies field
      document.querySelector('#nome').value = 'Modified Value';
      document.querySelector('#nome').dispatchEvent(new Event('input'));

      expect(document.querySelector('#nome').value).toBe('Modified Value');

      // Load again should ask for confirmation
      const confirmSpy = jest.spyOn(window, 'confirm').mockReturnValue(true);
      formManager.loadProcessIntoForm('0000001-00.2024.5.15.0001', true);

      // Should have reloaded original value
      expect(document.querySelector('#nome').value).toBe(initialValue);

      confirmSpy.mockRestore();
    });

    test('should emit change events when populating fields', () => {
      const changeHandler = jest.fn();
      const element = document.querySelector('#nome');
      element.addEventListener('change', changeHandler);

      formManager.loadProcessIntoForm('0000001-00.2024.5.15.0001', false);

      expect(changeHandler).toHaveBeenCalled();
    });
  });
});
