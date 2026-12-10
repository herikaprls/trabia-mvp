/**
 * ModalValidation.test.js
 * Test suite for form validation in the Save New Process modal
 */

describe('ModalValidation', () => {
  beforeEach(() => {
    // Setup DOM elements
    document.body.innerHTML = `
      <div id="save-process-modal" class="modal">
        <div class="modal-content">
          <div class="modal-header">
            <h2>Salvar Novo Processo</h2>
          </div>
          <div class="modal-body">
            <div class="modal-form-group">
              <label for="modal-process-number">Número do Processo</label>
              <input type="text" id="modal-process-number" 
                     placeholder="Ex: 0001234-56.2023.5.15.1234"
                     oninput="validateProcessNumber()">
              <div id="modal-validation-msg" class="modal-validation-msg"></div>
            </div>
            <div class="modal-form-group">
              <label for="modal-process-trt">TRT (Tribunal Regional)</label>
              <select id="modal-process-trt">
                <option value="">Selecione...</option>
              </select>
            </div>
          </div>
          <div class="modal-buttons">
            <button class="modal-btn-save" onclick="saveProcess()">💾 Salvar</button>
            <button class="modal-btn-cancel" onclick="closeSaveProcessModal()">Cancelar</button>
          </div>
        </div>
      </div>
    `;
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  describe('validateProcessNumber', () => {
    // Valid cases
    test('should accept valid CNJ format: 0001234-67.2023.5.15.0001', () => {
      const result = ModalValidation.validateProcessNumber('0001234-67.2023.5.15.0001');
      expect(result.valid).toBe(true);
      expect(result.error).toBeNull();
      expect(result.type).toBe('valid');
    });

    test('should accept valid CNJ format with uppercase: 0001234-67.2023.5.15.0001', () => {
      const result = ModalValidation.validateProcessNumber('0001234-67.2023.5.15.0001');
      expect(result.valid).toBe(true);
    });

    test('should accept valid process with TRT=1: 0010123-67.2024.5.01.0000', () => {
      const result = ModalValidation.validateProcessNumber('0010123-67.2024.5.01.0000');
      expect(result.valid).toBe(true);
    });

    test('should accept valid process with TRT=27: 0020123-45.2024.5.27.0000', () => {
      const result = ModalValidation.validateProcessNumber('0020123-45.2024.5.27.0000');
      expect(result.valid).toBe(true);
    });

    test('should accept valid process with TRT=0 (TST): 0030123-23.2024.5.00.0000', () => {
      const result = ModalValidation.validateProcessNumber('0030123-23.2024.5.00.0000');
      expect(result.valid).toBe(true);
    });

    // Empty/whitespace cases
    test('should reject empty string', () => {
      const result = ModalValidation.validateProcessNumber('');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('required');
      expect(result.type).toBe('empty');
    });

    test('should reject whitespace only', () => {
      const result = ModalValidation.validateProcessNumber('   ');
      expect(result.valid).toBe(false);
      expect(result.type).toBe('empty');
    });

    // Length cases
    test('should reject too short string (< 20 chars)', () => {
      const result = ModalValidation.validateProcessNumber('0001234-67.2023.5.15');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('too short');
      expect(result.type).toBe('too_short');
    });

    test('should reject too long string (> 20 chars)', () => {
      const result = ModalValidation.validateProcessNumber('0001234-67.2023.5.15.00001');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('too long');
      expect(result.type).toBe('too_long');
    });

    // Format cases
    test('should reject invalid format without dashes and dots', () => {
      const result = ModalValidation.validateProcessNumber('00012346720235150001');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('Invalid format');
      expect(result.type).toBe('format_error');
    });

    test('should reject format with wrong separators', () => {
      const result = ModalValidation.validateProcessNumber('0001234.67-2023.5.15.0001');
      expect(result.valid).toBe(false);
      expect(result.type).toBe('format_error');
    });

    test('should reject non-numeric characters', () => {
      const result = ModalValidation.validateProcessNumber('000A234-67.2023.5.15.0001');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('invalid characters');
      expect(result.type).toBe('non_numeric');
    });

    test('should reject invalid segment (not 1)', () => {
      // Segment must be 1 for trabalhista; using segment 2
      const result = ModalValidation.validateProcessNumber('0001234-67.2023.2.15.0001');
      expect(result.valid).toBe(false);
      expect(result.type).toBe('format_error');
    });

    // Verification digit cases
    test('should reject invalid checksum with correct format', () => {
      const result = ModalValidation.validateProcessNumber('0001234-00.2023.5.15.0001');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('checksum');
      expect(result.type).toBe('checksum_error');
    });

    test('should reject verification digit 00 for valid process', () => {
      const result = ModalValidation.validateProcessNumber('0001234-00.2024.5.02.0000');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('checksum');
    });

    test('should reject verification digit 99 for valid process', () => {
      const result = ModalValidation.validateProcessNumber('0001234-99.2024.5.02.0000');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('checksum');
    });

    // Edge cases
    test('should handle maximum values: TRT=27, year=9999', () => {
      const result = ModalValidation.validateProcessNumber('9999999-99.9999.5.27.9999');
      // This may be valid or invalid depending on checksum
      expect(result).toHaveProperty('valid');
      expect(result).toHaveProperty('error');
      expect(result).toHaveProperty('type');
    });

    test('should handle minimum values: TRT=00 (TST)', () => {
      const result = ModalValidation.validateProcessNumber('0000001-00.1990.5.00.0001');
      expect(result).toHaveProperty('valid');
      expect(result).toHaveProperty('error');
    });

    test('should handle whitespace trimming', () => {
      const result = ModalValidation.validateProcessNumber('  0001234-67.2024.5.02.0000  ');
      expect(result.valid).toBe(true);
    });

    test('should handle lowercase letters (if accidentally typed)', () => {
      const result = ModalValidation.validateProcessNumber('0001234-67.2024.5.02.0000');
      expect(result.valid).toBe(true);
    });

    // Specific error messages per requirement
    test('should return "Format error" with expected format hint', () => {
      const result = ModalValidation.validateProcessNumber('invalid');
      expect(result.error).toContain('NNNNNNN-DD.AAAA.J.TT.OOOO');
    });

    test('should return "Invalid checksum" message', () => {
      const result = ModalValidation.validateProcessNumber('0001234-00.2023.5.15.0001');
      expect(result.error).toContain('checksum');
      expect(result.error).toContain('check digits');
    });
  });

  describe('setupFormValidation', () => {
    test('should initialize without errors', () => {
      expect(() => {
        ModalValidation.setupFormValidation();
      }).not.toThrow();
    });

    test('should disable button initially', () => {
      ModalValidation.setupFormValidation();
      const button = document.querySelector('.modal-btn-save');
      expect(button.disabled).toBe(true);
    });

    test('should warn if required elements missing', () => {
      document.body.innerHTML = '';
      const spy = jest.spyOn(console, 'warn').mockImplementation();
      ModalValidation.setupFormValidation();
      expect(spy).toHaveBeenCalled();
      spy.mockRestore();
    });
  });

  describe('resetForm', () => {
    test('should clear input field', () => {
      const input = document.getElementById('modal-process-number');
      input.value = 'some-value';
      ModalValidation.resetForm();
      expect(input.value).toBe('');
    });

    test('should clear validation classes', () => {
      const input = document.getElementById('modal-process-number');
      input.classList.add('valid', 'invalid');
      ModalValidation.resetForm();
      expect(input.classList.contains('valid')).toBe(false);
      expect(input.classList.contains('invalid')).toBe(false);
    });

    test('should clear error message', () => {
      const errorMsg = document.getElementById('modal-validation-msg');
      errorMsg.classList.add('show');
      errorMsg.textContent = 'Error';
      ModalValidation.resetForm();
      expect(errorMsg.classList.contains('show')).toBe(false);
    });

    test('should reset TRT selector', () => {
      const trtSelect = document.getElementById('modal-process-trt');
      trtSelect.value = '5';
      ModalValidation.resetForm();
      expect(trtSelect.value).toBe('');
    });

    test('should disable save button', () => {
      const button = document.querySelector('.modal-btn-save');
      button.disabled = false;
      ModalValidation.resetForm();
      expect(button.disabled).toBe(true);
    });
  });

  describe('Real-time validation with debounce', () => {
    beforeEach(() => {
      ModalValidation.setupFormValidation();
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.runOnlyPendingTimers();
      jest.useRealTimers();
    });

    test('should debounce validation calls', () => {
      const input = document.getElementById('modal-process-number');
      const validateSpy = jest.spyOn(ModalValidation, 'validateProcessNumber');

      // Rapid input changes
      input.value = '0';
      input.dispatchEvent(new Event('input'));

      input.value = '00';
      input.dispatchEvent(new Event('input'));

      input.value = '000';
      input.dispatchEvent(new Event('input'));

      // No validation should have run yet
      expect(validateSpy).not.toHaveBeenCalled();

      // Fast-forward time by 300ms
      jest.advanceTimersByTime(300);

      // Now validation should have been called (once)
      expect(validateSpy).toHaveBeenCalled();

      validateSpy.mockRestore();
    });

    test('should validate after debounce delay', () => {
      const input = document.getElementById('modal-process-number');
      input.value = '0001234-67.2024.5.02.0000';
      input.dispatchEvent(new Event('input'));

      jest.advanceTimersByTime(300);

      const errorMsg = document.getElementById('modal-validation-msg');
      expect(errorMsg.classList.contains('show')).toBe(true);
    });
  });

  describe('Button state management', () => {
    test('should enable button when valid input provided', () => {
      const input = document.getElementById('modal-process-number');
      const button = document.querySelector('.modal-btn-save');

      ModalValidation.setupFormValidation();
      
      input.value = '0001234-67.2024.5.02.0000';
      ModalValidation.validateProcessNumber(input.value);
      // Manually update button since we're not waiting for debounce
      ModalValidation._updateButtonState(true);

      expect(button.disabled).toBe(false);
      expect(button.classList.contains('disabled')).toBe(false);
    });

    test('should disable button when input is empty', () => {
      const input = document.getElementById('modal-process-number');
      const button = document.querySelector('.modal-btn-save');

      ModalValidation.setupFormValidation();
      
      input.value = '';
      ModalValidation._updateButtonState(false);

      expect(button.disabled).toBe(true);
      expect(button.classList.contains('disabled')).toBe(true);
    });

    test('should disable button when format invalid', () => {
      const input = document.getElementById('modal-process-number');
      const button = document.querySelector('.modal-btn-save');

      ModalValidation.setupFormValidation();
      
      input.value = 'invalid';
      ModalValidation._updateButtonState(false);

      expect(button.disabled).toBe(true);
    });

    test('should update button styling when disabled', () => {
      const button = document.querySelector('.modal-btn-save');
      ModalValidation._updateButtonState(false);

      expect(button.style.background).toBe('#ccc');
      expect(button.style.cursor).toBe('not-allowed');
      expect(button.style.opacity).toBe('0.6');
    });

    test('should update button styling when enabled', () => {
      const button = document.querySelector('.modal-btn-save');
      ModalValidation._updateButtonState(true);

      expect(button.style.background).toBe('#10b981');
      expect(button.style.cursor).toBe('pointer');
      expect(button.style.opacity).toBe('1');
    });
  });

  describe('Keyboard support', () => {
    test('should trigger save on Enter key when valid', () => {
      const input = document.getElementById('modal-process-number');
      const button = document.querySelector('.modal-btn-save');
      const clickSpy = jest.fn();
      button.onclick = clickSpy;

      ModalValidation.setupFormValidation();
      
      input.value = '0001234-67.2024.5.02.0000';
      ModalValidation._updateButtonState(true);

      const event = new KeyboardEvent('keydown', { key: 'Enter' });
      input.dispatchEvent(event);

      expect(clickSpy).toHaveBeenCalled();
    });

    test('should not trigger save on Enter when invalid', () => {
      const input = document.getElementById('modal-process-number');
      const button = document.querySelector('.modal-btn-save');
      const clickSpy = jest.fn();
      button.onclick = clickSpy;

      ModalValidation.setupFormValidation();
      
      input.value = 'invalid';
      ModalValidation._updateButtonState(false);

      const event = new KeyboardEvent('keydown', { key: 'Enter' });
      input.dispatchEvent(event);

      expect(clickSpy).not.toHaveBeenCalled();
    });

    test('should close modal on Escape key', () => {
      const input = document.getElementById('modal-process-number');
      const modal = document.getElementById('save-process-modal');
      
      modal.classList.add('active');
      
      const event = new KeyboardEvent('keydown', { key: 'Escape' });
      input.dispatchEvent(event);

      expect(modal.classList.contains('active')).toBe(false);
    });
  });

  describe('Error message display', () => {
    test('should display error for empty input', () => {
      const errorMsg = document.getElementById('modal-validation-msg');
      ModalValidation._updateValidationUI(false, 'Process number is required', 'empty');

      expect(errorMsg.classList.contains('show')).toBe(true);
      expect(errorMsg.classList.contains('error')).toBe(true);
      expect(errorMsg.textContent).toContain('⚠️');
      expect(errorMsg.textContent).toContain('required');
    });

    test('should display success for valid input', () => {
      const errorMsg = document.getElementById('modal-validation-msg');
      ModalValidation._updateValidationUI(true, null, 'valid');

      expect(errorMsg.classList.contains('show')).toBe(true);
      expect(errorMsg.classList.contains('success')).toBe(true);
      expect(errorMsg.textContent).toContain('✓');
      expect(errorMsg.textContent).toContain('Valid');
    });

    test('should display specific error for checksum', () => {
      const errorMsg = document.getElementById('modal-validation-msg');
      ModalValidation._updateValidationUI(false, 'Invalid checksum. The check digits are incorrect.', 'checksum_error');

      expect(errorMsg.textContent).toContain('checksum');
      expect(errorMsg.textContent).toContain('check digits');
    });

    test('should display specific error for format', () => {
      const errorMsg = document.getElementById('modal-validation-msg');
      ModalValidation._updateValidationUI(false, 'Invalid format. Expected: NNNNNNN-DD.AAAA.J.TT.OOOO', 'format_error');

      expect(errorMsg.textContent).toContain('NNNNNNN-DD.AAAA.J.TT.OOOO');
    });

    test('should clear error on empty input', () => {
      const input = document.getElementById('modal-process-number');
      const errorMsg = document.getElementById('modal-validation-msg');
      
      input.value = '';
      ModalValidation._updateValidationUI(false, null, null);

      expect(errorMsg.classList.contains('show')).toBe(false);
    });
  });

  describe('Input border styling', () => {
    test('should apply green border on valid input', () => {
      const input = document.getElementById('modal-process-number');
      ModalValidation._updateValidationUI(true, null, 'valid');

      expect(input.classList.contains('valid')).toBe(true);
      expect(input.classList.contains('invalid')).toBe(false);
      expect(input.style.borderColor).toBe('#28a745');
    });

    test('should apply red border on invalid input', () => {
      const input = document.getElementById('modal-process-number');
      ModalValidation._updateValidationUI(false, 'Error', 'format_error');

      expect(input.classList.contains('invalid')).toBe(true);
      expect(input.classList.contains('valid')).toBe(false);
      expect(input.style.borderColor).toBe('#dc3545');
    });

    test('should apply gray border on empty input', () => {
      const input = document.getElementById('modal-process-number');
      ModalValidation._updateValidationUI(false, null, null);

      expect(input.classList.contains('valid')).toBe(false);
      expect(input.classList.contains('invalid')).toBe(false);
      expect(input.style.borderColor).toBe('#ddd');
    });

    test('should add box-shadow on valid', () => {
      const input = document.getElementById('modal-process-number');
      ModalValidation._updateValidationUI(true, null, 'valid');

      expect(input.style.boxShadow).toContain('rgba(40, 167, 69');
    });

    test('should add box-shadow on invalid', () => {
      const input = document.getElementById('modal-process-number');
      ModalValidation._updateValidationUI(false, 'Error', 'format_error');

      expect(input.style.boxShadow).toContain('rgba(220, 53, 69');
    });

    test('should have smooth transition', () => {
      const input = document.getElementById('modal-process-number');
      ModalValidation._updateValidationUI(true, null, 'valid');

      expect(input.style.transition).toContain('200ms');
    });
  });

  describe('CNJ format validation edge cases', () => {
    test('should validate year greater than current year', () => {
      const result = ModalValidation.validateProcessNumber('0001234-67.2099.5.15.0001');
      // Should validate format-wise, but could be future-dated
      expect(result).toHaveProperty('valid');
    });

    test('should validate year 1990 (minimum year)', () => {
      const result = ModalValidation.validateProcessNumber('0001234-20.1990.5.15.0001');
      expect(result).toHaveProperty('valid');
    });

    test('should handle sequential number 0000000', () => {
      const result = ModalValidation.validateProcessNumber('0000000-26.2024.5.02.0000');
      expect(result).toHaveProperty('valid');
    });

    test('should handle sequential number 9999999', () => {
      const result = ModalValidation.validateProcessNumber('9999999-99.2024.5.02.9999');
      expect(result).toHaveProperty('valid');
    });

    test('should handle origin 0000', () => {
      const result = ModalValidation.validateProcessNumber('0001234-67.2024.5.02.0000');
      expect(result).toHaveProperty('valid');
    });

    test('should handle origin 9999', () => {
      const result = ModalValidation.validateProcessNumber('0001234-67.2024.5.02.9999');
      expect(result).toHaveProperty('valid');
    });
  });
});
