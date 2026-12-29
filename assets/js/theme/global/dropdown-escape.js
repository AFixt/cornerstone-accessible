const ESCAPE = 27;
const TRIGGERS = '.navUser-action--currencySelector, .navUser-action--languageSelector';

/**
 * Close the currency and language dropdowns with Escape. Foundation's dropdown has no keyboard way
 * to close other than activating its trigger again.
 */
export default function () {
    $(document).on('keyup', (event) => {
        if (event.which !== ESCAPE) return;

        $(TRIGGERS).filter('[aria-expanded="true"]').each((_, trigger) => {
            // Move focus out of the list before it is hidden
            if ($.contains(trigger.parentNode, document.activeElement)) trigger.focus();

            $(trigger).trigger('click');
        });
    });
}
