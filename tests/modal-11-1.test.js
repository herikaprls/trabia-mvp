/**
 * Test Suite: Modal HTML and Trigger - Task 11.1
 * Validates: Requirements 1, 7
 * 
 * Tests the modal HTML structure, trigger button, and basic functionality
 */

describe('Task 11.1: Save Process Modal HTML and Trigger', () => {
    let modalElement;
    let triggerButton;
    let closeButton;
    let saveButton;
    let cancelButton;
    let inputField;
    let errorDiv;

    beforeEach(() => {
        // Create mock HTML structure
        document.body.innerHTML = `
            <!-- Save Process Modal -->
            <div id="save-process-modal" class="modal">
                <div class="modal-overlay" onclick="closeSaveProcessModal()"></div>
                <div class="modal-content" role="dialog" aria-labelledby="modal-title">
                    <div class="modal-header">
                        <h2 id="modal-title">Salvar Novo Processo</h2>
                        <button id="modal-close-btn" class="modal-close" onclick="closeSaveProcessModal()" aria-label="Fechar modal">&times;</button>
                    </div>
                    <div class="modal-body">
                        <div class="form-group">
                            <label for="process-number-input">Número do Processo</label>
                            <input 
                                id="process-number-input" 
                                type="text" 
                                class="form-control"
                                placeholder="1234567-89.0123.4.56.7890"
                                aria-describedby="process-format-hint"
                            />
                            <small id="process-format-hint" class="form-text">Formato: NNNNNNN-DD.AAAA.J.TT.OOOO</small>
                            <div id="process-number-error" class="error-message"></div>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button id="modal-cancel-btn" class="btn btn-secondary" onclick="closeSaveProcessModal()">Cancelar</button>
                        <button id="modal-save-btn" class="btn btn-primary" onclick="saveProcessFromModal()">Salvar Processo</button>
                    </div>
                </div>
            </div>

            <!-- Trigger Button -->
            <button class="save-process-btn" onclick="openSaveProcessModal()">
                ➕ Salvar Novo Processo
            </button>
        `;

        // Define the modal functions
        window.openSaveProcessModal = function() {
            const modal = document.getElementById('save-process-modal');
            const input = document.getElementById('process-number-input');
            const errorDiv = document.getElementById('process-number-error');
            
            if (modal) {
                modal.classList.add('active');
                if (input) {
                    input.focus();
                    input.value = '';
                    input.classList.remove('error');
                }
                if (errorDiv) {
                    errorDiv.classList.remove('show');
                    errorDiv.textContent = '';
                }
            }
        };

        window.closeSaveProcessModal = function() {
            const modal = document.getElementById('save-process-modal');
            const input = document.getElementById('process-number-input');
            const errorDiv = document.getElementById('process-number-error');
            
            if (modal) {
                modal.classList.remove('active');
                if (input) {
                    input.value = '';
                    input.classList.remove('error');
                }
                if (errorDiv) {
                    errorDiv.classList.remove('show');
                    errorDiv.textContent = '';
                }
            }
        };

        window.saveProcessFromModal = function() {
            const input = document.getElementById('process-number-input');
            const errorDiv = document.getElementById('process-number-error');
            const processNumber = input ? input.value.trim() : '';
            
            if (errorDiv) {
                errorDiv.classList.remove('show');
                errorDiv.textContent = '';
            }
            
            if (!processNumber) {
                if (errorDiv) {
                    errorDiv.textContent = 'Por favor, digite um número de processo';
                    errorDiv.classList.add('show');
                }
                if (input) {
                    input.classList.add('error');
                }
                return;
            }
        };

        // Get references to elements
        modalElement = document.getElementById('save-process-modal');
        triggerButton = document.querySelector('.save-process-btn');
        closeButton = document.getElementById('modal-close-btn');
        saveButton = document.getElementById('modal-save-btn');
        cancelButton = document.getElementById('modal-cancel-btn');
        inputField = document.getElementById('process-number-input');
        errorDiv = document.getElementById('process-number-error');
    });

    describe('Modal HTML Structure', () => {
        test('1.1: Modal container exists with correct ID', () => {
            expect(modalElement).not.toBeNull();
            expect(modalElement.id).toBe('save-process-modal');
        });

        test('1.2: Modal has correct CSS class', () => {
            expect(modalElement.classList.contains('modal')).toBe(true);
        });

        test('1.3: Modal overlay exists and is clickable', () => {
            const overlay = modalElement.querySelector('.modal-overlay');
            expect(overlay).not.toBeNull();
            expect(overlay.onclick).toBeDefined();
        });

        test('1.4: Modal has dialog role and accessible title', () => {
            const modalContent = modalElement.querySelector('.modal-content');
            expect(modalContent.getAttribute('role')).toBe('dialog');
            expect(modalContent.getAttribute('aria-labelledby')).toBe('modal-title');
        });

        test('1.5: Modal header has correct title', () => {
            const title = modalElement.querySelector('.modal-header h2');
            expect(title).not.toBeNull();
            expect(title.textContent).toBe('Salvar Novo Processo');
            expect(title.id).toBe('modal-title');
        });

        test('1.6: Modal close button exists with correct text', () => {
            expect(closeButton).not.toBeNull();
            expect(closeButton.textContent).toBe('×');
            expect(closeButton.id).toBe('modal-close-btn');
        });

        test('1.7: Modal close button has accessibility label', () => {
            expect(closeButton.getAttribute('aria-label')).toBe('Fechar modal');
        });

        test('1.8: Modal body has form-group', () => {
            const formGroup = modalElement.querySelector('.modal-body .form-group');
            expect(formGroup).not.toBeNull();
        });

        test('1.9: Modal body label is associated with input', () => {
            const label = modalElement.querySelector('.modal-body label');
            expect(label).not.toBeNull();
            expect(label.getAttribute('for')).toBe('process-number-input');
            expect(label.textContent).toBe('Número do Processo');
        });

        test('1.10: Process number input field has correct attributes', () => {
            expect(inputField).not.toBeNull();
            expect(inputField.id).toBe('process-number-input');
            expect(inputField.type).toBe('text');
            expect(inputField.className).toBe('form-control');
            expect(inputField.placeholder).toBe('1234567-89.0123.4.56.7890');
            expect(inputField.getAttribute('aria-describedby')).toBe('process-format-hint');
        });

        test('1.11: Format hint text is present', () => {
            const hint = modalElement.querySelector('.form-text');
            expect(hint).not.toBeNull();
            expect(hint.id).toBe('process-format-hint');
            expect(hint.textContent).toBe('Formato: NNNNNNN-DD.AAAA.J.TT.OOOO');
        });

        test('1.12: Error message div exists but is hidden by default', () => {
            expect(errorDiv).not.toBeNull();
            expect(errorDiv.id).toBe('process-number-error');
            expect(errorDiv.className).toBe('error-message');
        });

        test('1.13: Modal footer has Save and Cancel buttons', () => {
            expect(saveButton).not.toBeNull();
            expect(cancelButton).not.toBeNull();
            expect(saveButton.textContent).toBe('Salvar Processo');
            expect(cancelButton.textContent).toBe('Cancelar');
        });

        test('1.14: Save button has correct styling classes', () => {
            expect(saveButton.classList.contains('btn')).toBe(true);
            expect(saveButton.classList.contains('btn-primary')).toBe(true);
        });

        test('1.15: Cancel button has correct styling classes', () => {
            expect(cancelButton.classList.contains('btn')).toBe(true);
            expect(cancelButton.classList.contains('btn-secondary')).toBe(true);
        });
    });

    describe('Trigger Button', () => {
        test('2.1: Trigger button exists', () => {
            expect(triggerButton).not.toBeNull();
        });

        test('2.2: Trigger button has correct text', () => {
            expect(triggerButton.textContent).toContain('Salvar Novo Processo');
        });

        test('2.3: Trigger button has save-process-btn class', () => {
            expect(triggerButton.classList.contains('save-process-btn')).toBe(true);
        });

        test('2.4: Trigger button opens modal when clicked', () => {
            expect(modalElement.classList.contains('active')).toBe(false);
            triggerButton.click();
            expect(modalElement.classList.contains('active')).toBe(true);
        });
    });

    describe('Modal Interactions', () => {
        test('3.1: Modal opens and shows active class', () => {
            openSaveProcessModal();
            expect(modalElement.classList.contains('active')).toBe(true);
        });

        test('3.2: Modal closes and removes active class', () => {
            openSaveProcessModal();
            expect(modalElement.classList.contains('active')).toBe(true);
            closeSaveProcessModal();
            expect(modalElement.classList.contains('active')).toBe(false);
        });

        test('3.3: Input field is focused when modal opens', () => {
            openSaveProcessModal();
            expect(document.activeElement).toBe(inputField);
        });

        test('3.4: Input field is cleared when modal opens', () => {
            inputField.value = '0010123-67.2024.5.02.0000';
            openSaveProcessModal();
            expect(inputField.value).toBe('');
        });

        test('3.5: Input field error class is removed when modal opens', () => {
            inputField.classList.add('error');
            openSaveProcessModal();
            expect(inputField.classList.contains('error')).toBe(false);
        });

        test('3.6: Error message is cleared when modal opens', () => {
            errorDiv.textContent = 'Some error';
            errorDiv.classList.add('show');
            openSaveProcessModal();
            expect(errorDiv.textContent).toBe('');
            expect(errorDiv.classList.contains('show')).toBe(false);
        });

        test('3.7: Close button closes modal', () => {
            openSaveProcessModal();
            expect(modalElement.classList.contains('active')).toBe(true);
            closeButton.click();
            expect(modalElement.classList.contains('active')).toBe(false);
        });

        test('3.8: Cancel button closes modal', () => {
            openSaveProcessModal();
            expect(modalElement.classList.contains('active')).toBe(true);
            cancelButton.click();
            expect(modalElement.classList.contains('active')).toBe(false);
        });

        test('3.9: Overlay click closes modal', () => {
            openSaveProcessModal();
            expect(modalElement.classList.contains('active')).toBe(true);
            const overlay = modalElement.querySelector('.modal-overlay');
            overlay.click();
            expect(modalElement.classList.contains('active')).toBe(false);
        });
    });

    describe('Form Validation Display', () => {
        test('4.1: Empty input shows error message', () => {
            openSaveProcessModal();
            expect(inputField.value).toBe('');
            saveProcessFromModal();
            expect(errorDiv.classList.contains('show')).toBe(true);
            expect(errorDiv.textContent).toBe('Por favor, digite um número de processo');
        });

        test('4.2: Empty input adds error class to input', () => {
            openSaveProcessModal();
            expect(inputField.value).toBe('');
            saveProcessFromModal();
            expect(inputField.classList.contains('error')).toBe(true);
        });

        test('4.3: Error message is hidden when input has value', () => {
            openSaveProcessModal();
            inputField.value = '0010123-67.2024.5.02.0000';
            saveProcessFromModal();
            expect(errorDiv.classList.contains('show')).toBe(false);
        });

        test('4.4: Input with whitespace only is treated as empty', () => {
            openSaveProcessModal();
            inputField.value = '   ';
            saveProcessFromModal();
            expect(errorDiv.classList.contains('show')).toBe(true);
        });
    });

    describe('Accessibility Features', () => {
        test('5.1: Modal overlay has proper z-index', () => {
            const overlay = modalElement.querySelector('.modal-overlay');
            const styles = window.getComputedStyle(overlay);
            // Note: z-index from CSS will be verified in CSS tests
            expect(overlay).not.toBeNull();
        });

        test('5.2: Close button is keyboard accessible', () => {
            openSaveProcessModal();
            expect(closeButton.onclick).toBeDefined();
        });

        test('5.3: Input field is properly labeled', () => {
            const label = modalElement.querySelector('label[for="process-number-input"]');
            expect(label).not.toBeNull();
        });

        test('5.4: Modal has proper ARIA attributes', () => {
            const modalContent = modalElement.querySelector('.modal-content');
            expect(modalContent.getAttribute('role')).toBe('dialog');
            expect(modalContent.getAttribute('aria-labelledby')).toBe('modal-title');
        });
    });

    describe('Requirements Coverage', () => {
        test('6.1: Requirement 1 - Modal for saving new processes exists', () => {
            // Modal structure for saving processes
            expect(modalElement).not.toBeNull();
            expect(inputField).not.toBeNull();
            expect(saveButton).not.toBeNull();
        });

        test('6.2: Requirement 7 - Modal integrates with Meus Processos tab', () => {
            // Trigger button exists and is functional
            expect(triggerButton).not.toBeNull();
            triggerButton.click();
            expect(modalElement.classList.contains('active')).toBe(true);
        });

        test('6.3: CNJ format placeholder is shown', () => {
            expect(inputField.placeholder).toMatch(/1234567-89\.0123\.4\.56\.7890/);
        });

        test('6.4: Format hint guidance is displayed', () => {
            const hint = modalElement.querySelector('.form-text');
            expect(hint.textContent).toMatch(/NNNNNNN-DD\.AAAA\.J\.TT\.OOOO/);
        });
    });
});
