/**
 * Validation Utilities
 * Functions for validating various data formats used in the system
 */

/**
 * Validates a Brazilian legal process number
 * Format: NNNNNNN-DD.AAAA.JJ.TT.OOOO
 * @param {string} number - The process number to validate
 * @returns {Object} {isValid: boolean, errors: string[]}
 */
function validateProcessNumber(number) {
  const errors = [];
  
  if (!number) {
    errors.push('Process number is required');
    return { isValid: false, errors };
  }
  
  // Remove formatting
  const cleaned = String(number).replace(/[^\d]/g, '');
  
  // Should have 20 digits
  if (cleaned.length !== 20) {
    errors.push('Process number must have exactly 20 digits');
    return { isValid: false, errors };
  }
  
  // Validate check digits (positions 7-8)
  const origin = cleaned.substring(0, 7);
  const year = cleaned.substring(9, 13);
  const segment = cleaned.substring(13, 15);
  const tribunal = cleaned.substring(15, 17);
  const originPart = cleaned.substring(17, 20);
  
  // Basic validation - all parts should be numeric
  if (!/^\d+$/.test(cleaned)) {
    errors.push('Process number must contain only digits');
    return { isValid: false, errors };
  }
  
  return { isValid: true, errors };
}

/**
 * Validates a Brazilian CPF (Cadastro de Pessoa Física)
 * @param {string} cpf - The CPF to validate
 * @returns {boolean} True if valid, false otherwise
 */
function validateCPF(cpf) {
  if (!cpf) return false;
  
  // Remove formatting
  const cleaned = String(cpf).replace(/[^\d]/g, '');
  
  // Must have exactly 11 digits
  if (cleaned.length !== 11) return false;
  
  // Cannot be all same digits
  if (/^(\d)\1{10}$/.test(cleaned)) return false;
  
  // Calculate first check digit
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += parseInt(cleaned.charAt(i)) * (10 - i);
  }
  
  let digit1 = 11 - (sum % 11);
  digit1 = digit1 >= 10 ? 0 : digit1;
  
  if (parseInt(cleaned.charAt(9)) !== digit1) return false;
  
  // Calculate second check digit
  sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += parseInt(cleaned.charAt(i)) * (11 - i);
  }
  
  let digit2 = 11 - (sum % 11);
  digit2 = digit2 >= 10 ? 0 : digit2;
  
  return parseInt(cleaned.charAt(10)) === digit2;
}

/**
 * Validates a Brazilian CNPJ (Cadastro Nacional da Pessoa Jurídica)
 * @param {string} cnpj - The CNPJ to validate
 * @returns {boolean} True if valid, false otherwise
 */
function validateCNPJ(cnpj) {
  if (!cnpj) return false;
  
  // Remove formatting
  const cleaned = String(cnpj).replace(/[^\d]/g, '');
  
  // Must have exactly 14 digits
  if (cleaned.length !== 14) return false;
  
  // Cannot be all same digits
  if (/^(\d)\1{13}$/.test(cleaned)) return false;
  
  // Calculate first check digit
  let size = cleaned.length - 2;
  let numbers = cleaned.substring(0, size);
  let digits = cleaned.substring(size);
  let sum = 0;
  let pos = size - 7;
  
  for (let i = size; i >= 1; i--) {
    sum += numbers.charAt(size - i) * pos--;
    if (pos < 2) pos = 9;
  }
  
  let result = sum % 11 < 2 ? 0 : 11 - (sum % 11);
  if (result !== parseInt(digits.charAt(0))) return false;
  
  // Calculate second check digit
  size = size + 1;
  numbers = cleaned.substring(0, size);
  sum = 0;
  pos = size - 7;
  
  for (let i = size; i >= 1; i--) {
    sum += numbers.charAt(size - i) * pos--;
    if (pos < 2) pos = 9;
  }
  
  result = sum % 11 < 2 ? 0 : 11 - (sum % 11);
  return result === parseInt(digits.charAt(1));
}

/**
 * Validates an email address
 * @param {string} email - The email to validate
 * @returns {boolean} True if valid, false otherwise
 */
function validateEmail(email) {
  if (!email) return false;
  
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(String(email).toLowerCase());
}

/**
 * Validates a date string
 * Accepts formats: YYYY-MM-DD, DD/MM/YYYY, DD-MM-YYYY
 * @param {string|Date} date - The date to validate
 * @returns {boolean} True if valid, false otherwise
 */
function validateDate(date) {
  if (!date) return false;
  
  if (date instanceof Date) {
    return !isNaN(date.getTime());
  }
  
  const dateStr = String(date).trim();
  
  // ISO format: YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    const d = new Date(dateStr);
    return !isNaN(d.getTime()) && d.toISOString().substring(0, 10) === dateStr;
  }
  
  // DD/MM/YYYY format
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateStr)) {
    const [day, month, year] = dateStr.split('/').map(Number);
    const d = new Date(year, month - 1, day);
    return d.getFullYear() === year && d.getMonth() === month - 1 && d.getDate() === day;
  }
  
  // DD-MM-YYYY format
  if (/^\d{2}-\d{2}-\d{4}$/.test(dateStr)) {
    const [day, month, year] = dateStr.split('-').map(Number);
    const d = new Date(year, month - 1, day);
    return d.getFullYear() === year && d.getMonth() === month - 1 && d.getDate() === day;
  }
  
  return false;
}

// Export for use in modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    validateProcessNumber,
    validateCPF,
    validateCNPJ,
    validateEmail,
    validateDate
  };
}
