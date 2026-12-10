/**
 * DOM Helper Utilities
 * Functions for creating and manipulating DOM elements
 */

/**
 * Creates a new DOM element with optional class, innerHTML, and attributes
 * @param {string} tag - HTML tag name (e.g., 'div', 'p', 'button')
 * @param {string} [className] - CSS class name(s) to apply
 * @param {string} [innerHTML] - HTML content
 * @param {Object} [attributes] - Object of attributes to set (e.g., {id: 'my-id', data-value: '123'})
 * @returns {HTMLElement} The created element
 */
function createEl(tag, className = '', innerHTML = '', attributes = {}) {
  const el = document.createElement(tag);
  
  if (className) {
    el.className = className;
  }
  
  if (innerHTML) {
    el.innerHTML = innerHTML;
  }
  
  Object.entries(attributes).forEach(([key, value]) => {
    if (key === 'class') {
      el.classList.add(...value.split(' ').filter(Boolean));
    } else if (key === 'style') {
      Object.assign(el.style, value);
    } else {
      el.setAttribute(key, value);
    }
  });
  
  return el;
}

/**
 * Adds one or more CSS classes to an element
 * @param {HTMLElement} el - The element to modify
 * @param {string} className - Class name(s) to add (space-separated)
 * @returns {HTMLElement} The element (for chaining)
 */
function addClass(el, className) {
  if (!el) return el;
  el.classList.add(...className.split(' ').filter(Boolean));
  return el;
}

/**
 * Removes one or more CSS classes from an element
 * @param {HTMLElement} el - The element to modify
 * @param {string} className - Class name(s) to remove (space-separated)
 * @returns {HTMLElement} The element (for chaining)
 */
function removeClass(el, className) {
  if (!el) return el;
  el.classList.remove(...className.split(' ').filter(Boolean));
  return el;
}

/**
 * Toggles one or more CSS classes on an element
 * @param {HTMLElement} el - The element to modify
 * @param {string} className - Class name(s) to toggle (space-separated)
 * @param {boolean} [force] - Optional force add (true) or remove (false)
 * @returns {HTMLElement} The element (for chaining)
 */
function toggleClass(el, className, force) {
  if (!el) return el;
  className.split(' ').filter(Boolean).forEach(cls => {
    el.classList.toggle(cls, force);
  });
  return el;
}

/**
 * Shows an element by removing the 'hidden' class
 * @param {HTMLElement} el - The element to show
 * @returns {HTMLElement} The element (for chaining)
 */
function showEl(el) {
  if (!el) return el;
  el.classList.remove('hidden');
  el.style.display = '';
  return el;
}

/**
 * Hides an element by adding the 'hidden' class
 * @param {HTMLElement} el - The element to hide
 * @returns {HTMLElement} The element (for chaining)
 */
function hideEl(el) {
  if (!el) return el;
  el.classList.add('hidden');
  el.style.display = 'none';
  return el;
}

/**
 * Toggles visibility of an element
 * @param {HTMLElement} el - The element to toggle
 * @param {boolean} [force] - Optional force show (true) or hide (false)
 * @returns {HTMLElement} The element (for chaining)
 */
function toggleEl(el, force) {
  if (!el) return el;
  const isHidden = el.classList.contains('hidden') || el.style.display === 'none';
  if (force === undefined) {
    return isHidden ? showEl(el) : hideEl(el);
  }
  return force ? showEl(el) : hideEl(el);
}

/**
 * Gets an element by its ID
 * @param {string} id - The element's ID
 * @returns {HTMLElement|null} The element or null if not found
 */
function getElById(id) {
  return document.getElementById(id);
}

/**
 * Gets the first element with a specific class
 * @param {string} className - The class name
 * @returns {HTMLElement|null} The element or null if not found
 */
function getElByClass(className) {
  return document.querySelector(`.${className}`);
}

/**
 * Gets all elements matching a CSS selector
 * @param {string} selector - CSS selector
 * @returns {NodeList} Collection of matching elements
 */
function getEls(selector) {
  return document.querySelectorAll(selector);
}

// Export for use in modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    createEl,
    addClass,
    removeClass,
    toggleClass,
    showEl,
    hideEl,
    toggleEl,
    getElById,
    getElByClass,
    getEls
  };
}
