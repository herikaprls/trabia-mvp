/**
 * ModalValidation.js
 * Form validation for "Save New Process" modal
 * Integrates with ProcessValidator for CNJ format validation
 * Provides real-time validation feedback with 300ms debounce
 */

class ModalValidation {
  static {
    this.CNJ_FORMAT = /^(\d{7})-(\d{2})\.(\d{4})\.(\d)\.(\d{2})\.(\d{4})$/;
    this.debounceTimer = null;
    this.debounceDelay = 300;
  }

  /**
   * Validate a process number using CNJ format and verification digit
   * @param {string} value - The process number to validate
   * @returns {object} - {valid: boolean, error: string|null, type: string|null}
   */
  static validateProcessNumber(value) {
    if (!value) {
      return {
        valid: false,
        error: 'Process number is required',
        type: 'empty'
      };
    }

    const clean = value.trim().toUpperCase();

    // Check format
    const match = clean.match(this.CNJ_FORMAT);
    if (!match) {
      // Check for non-numeric characters (except format chars)
      if (!/^[\d\-.]*$/.test(clean)) {
        return {
          valid: false,
          error: 'Process number contains invalid characters',
          type: 'non_numeric'
        };
      }

      return {
        valid: false,
        error: 'Invalid format. Expected: NNNNNNN-DD.AAAA.J.TT.OOOO',
        type: 'format_error'
      };
    }

    const [, sequential, digit, year, segment, tribunal, origin] = match;

    // Validate segment (1 = trabalhista)
    if (segment !== '1') {
      return {
        valid: false,
        error: 'Invalid format. Expected: NNNNNNN-DD.AAAA.J.TT.OOOO',
        type: 'format_error'
      };
    }

    // Validate tribunal (00=TST, 01-27=TRTs)
    const tribunalNum = parseInt(tribunal);
    if (tribunalNum < 0 || tribunalNum > 27) {
      return {
        valid: false,
        error: 'Invalid format. Expected: NNNNNNN-DD.AAAA.J.TT.OOOO',
        type: 'format_error'
      };
    }

    // Validate verification digit
    if (!this._validateVerificationDigit(sequential, year, segment, tribunal, origin, digit)) {
      return {
        valid: false,
        error: 'Invalid checksum. The check digits are incorrect.',
        type: 'checksum_error'
      };
    }

    return {
      valid: true,
      error: null,
      type: 'valid'
    };
  }

  /**
   * Validate the verification digit using modulo 97 algorithm
   * @private
   */
  static _validateVerificationDigit(sequential, year, segment, tribunal, origin, digit) {
    const baseNumber = sequential + year + segment + tribunal + origin;
    const remainder = parseInt(baseNumber) % 97;
    const expectedDigit = (98 - remainder).toString().padStart(2, '0');
    return digit === expectedDigit;
  }

  /**
   * Setup form validation event listeners
   */
  static setupFormValidation() {
    const input = document.getElementById('modal-process-number');
    const saveButton = document.querySelector('.modal-btn-save');

    if (!input || !saveButton) {
      console.warn('ModalValidation: Required elements not found');
      return;
    }

    // Real-time validation on input
    input.addEventListener('input', (e) => {
      this._handleInput(e);
    });

    // Enter key to save
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const result = this.validateProcessNumber(input.value);
        if (result.valid && !saveButton.disabled) {
          this._triggerSave();
        }
      }
    });

    // Escape key to close modal
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this._closeModal();
      }
    });

    // Update button state on mount
    this._updateButtonState(false);
  }

  /**
   * Handle input change with debounce
   * @private
   */
  static _handleInput(event) {
    const value = event.target.value;

    // Clear previous timer
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }

    // Set new timer
    this.debounceTimer = setTimeout(() => {
      const result = this.validateProcessNumber(value);
      this._updateValidationUI(result.valid, result.error, result.type);
      this._updateButtonState(result.valid);
    }, this.debounceDelay);
  }

  /**
   * Update validation UI (error message, border color, icons)
   * @private
   */
  static _updateValidationUI(isValid, error, type) {
    const input = document.getElementById('modal-process-number');
    const errorMsg = document.getElementById('modal-validation-msg');

    // Update input border and shadow
    if (isValid) {
      input.classList.remove('invalid');
      input.classList.add('valid');
      input.style.borderColor = '#28a745';
      input.style.boxShadow = '0 0 0 3px rgba(40,167,69,0.1)';
      input.style.transition = 'all 200ms ease';

      // Show success message
      errorMsg.classList.add('show', 'success');
      errorMsg.classList.remove('error');
      errorMsg.innerHTML = '✓ Valid process number format';
    } else if (error) {
      input.classList.remove('valid');
      input.classList.add('invalid');
      input.style.borderColor = '#dc3545';
      input.style.boxShadow = '0 0 0 3px rgba(220,53,69,0.1)';
      input.style.transition = 'all 200ms ease';

      // Show error message
      errorMsg.classList.add('show', 'error');
      errorMsg.classList.remove('success');
      errorMsg.innerHTML = `⚠️ ${error}`;
    } else {
      // Empty state - no error
      input.classList.remove('valid', 'invalid');
      input.style.borderColor = '#ddd';
      input.style.boxShadow = 'none';
      errorMsg.classList.remove('show');
    }
  }

  /**
   * Update save button state (enabled/disabled)
   * @private
   */
  static _updateButtonState(isValid) {
    const input = document.getElementById('modal-process-number');
    const saveButton = document.querySelector('.modal-btn-save');

    if (!saveButton) return;

    const isEmpty = !input.value.trim();

    if (isEmpty || !isValid) {
      saveButton.disabled = true;
      saveButton.classList.add('disabled');
      saveButton.style.background = '#ccc';
      saveButton.style.cursor = 'not-allowed';
      saveButton.style.opacity = '0.6';
      saveButton.setAttribute('disabled', 'disabled');
    } else {
      saveButton.disabled = false;
      saveButton.classList.remove('disabled');
      saveButton.style.background = '#10b981';
      saveButton.style.cursor = 'pointer';
      saveButton.style.opacity = '1';
      saveButton.removeAttribute('disabled');
    }
  }

  /**
   * Trigger the save action
   * @private
   */
  static _triggerSave() {
    const saveButton = document.querySelector('.modal-btn-save');
    if (saveButton && !saveButton.disabled) {
      saveButton.click();
    }
  }

  /**
   * Close the modal
   * @private
   */
  static _closeModal() {
    const modal = document.getElementById('save-process-modal');
    if (modal) {
      modal.classList.remove('active');
    }
  }

  /**
   * Reset form to initial state
   */
  static resetForm() {
    const input = document.getElementById('modal-process-number');
    const errorMsg = document.getElementById('modal-validation-msg');
    const trtSelect = document.getElementById('modal-process-trt');

    if (input) {
      input.value = '';
      input.classList.remove('valid', 'invalid');
      input.style.borderColor = '#ddd';
      input.style.boxShadow = 'none';
    }

    if (errorMsg) {
      errorMsg.classList.remove('show', 'success', 'error');
    }

    if (trtSelect) {
      trtSelect.value = '';
    }

    this._updateButtonState(false);
  }
}

// Initialize validation on DOM ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    ModalValidation.setupFormValidation();
  });
} else {
  ModalValidation.setupFormValidation();
}



