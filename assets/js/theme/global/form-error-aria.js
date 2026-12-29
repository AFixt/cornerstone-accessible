const ERROR_CLASS = 'form-field--error';
const MESSAGE_SELECTOR = '.form-inlineMessage';
const CONTROL_SELECTOR = 'input:not([type="hidden"]):not([type="submit"]):not([type="button"]), select, textarea';
let messageCount = 0;

/**
 * Make the state of a field, as the page shows it, available to assistive technology
 * @param {HTMLElement} field element that carries, or carried, the error class
 */
function syncField(field) {
    const hasError = field.classList.contains(ERROR_CLASS);
    const message = hasError && field.querySelector(MESSAGE_SELECTOR);
    const controls = Array.from(field.querySelectorAll(CONTROL_SELECTOR));
    // Fields that share a message, such as a price range: it is about the empty ones, if any
    const empty = controls.filter(control => control.required && !control.value);
    const invalid = hasError ? [].concat(empty.length ? empty : controls) : [];
    // A container that is not itself a form field groups separate fields under one message. With
    // several of them empty it holds the text for only one, and nothing says which.
    const unattributed = empty.length > 1 && !field.classList.contains('form-field');

    if (message && !message.id) {
        messageCount += 1;
        message.id = `form-error-${messageCount}`;
    }

    controls.forEach(control => {
        const { errorId } = control.dataset;
        const isInvalid = invalid.includes(control);

        // Leave alone a field that was never marked here
        if (!isInvalid && errorId === undefined) return;

        // Only the id added here is ever taken out again: what the theme set itself stays
        const ids = (control.getAttribute('aria-describedby') || '')
            .split(' ')
            .filter(id => id && id !== errorId);
        // A radio does not support aria-invalid: its radio group does
        const invalidTarget = control.type === 'radio' ? control.closest('[role="radiogroup"]') : control;

        if (isInvalid) {
            const messageId = message && !unattributed ? message.id : '';

            if (messageId) ids.push(messageId);
            control.setAttribute('data-error-id', messageId);
            if (invalidTarget) invalidTarget.setAttribute('aria-invalid', 'true');
        } else {
            control.removeAttribute('data-error-id');
            if (invalidTarget) invalidTarget.removeAttribute('aria-invalid');
        }

        if (ids.length) {
            control.setAttribute('aria-describedby', ids.join(' '));
        } else {
            control.removeAttribute('aria-describedby');
        }
    });
}

/**
 * Keep `aria-invalid` and `aria-describedby` in step with the error class and message that form
 * validation adds to and removes from a field.
 */
export default function () {
    const observer = new MutationObserver(mutations => {
        mutations.forEach(({ type, target, oldValue }) => {
            if (type === 'attributes') {
                if (target.classList.contains(ERROR_CLASS) || (oldValue || '').includes(ERROR_CLASS)) {
                    syncField(target);
                }
            } else if (target.matches(MESSAGE_SELECTOR)) {
                // The message text was set again
                const field = target.closest(`.${ERROR_CLASS}`);

                if (field) syncField(field);
            }
        });
    });

    observer.observe(document.body, {
        attributeFilter: ['class'],
        attributeOldValue: true,
        childList: true,
        subtree: true,
    });

    return observer;
}
