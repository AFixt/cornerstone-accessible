import dropdownEscape from '../../../theme/global/dropdown-escape';
import tabsKeyboard from '../../../theme/global/tabs-keyboard';
import quickSearch from '../../../theme/global/quick-search';
import { Modal, releaseFocusOnClose } from '../../../theme/global/modal';

const escape = () => $(document.activeElement).trigger($.Event('keyup', { which: 27 }));

const get = (selector) => document.querySelector(selector);

describe('keyboard and focus', () => {
    describe('currency and language dropdowns', () => {
        beforeAll(() => dropdownEscape());

        beforeEach(() => {
            document.body.innerHTML = `
                <ul><li>
                    <a class="navUser-action--languageSelector" href="#" aria-expanded="true">Language</a>
                    <ul><li><a id="option" href="#fr">fr</a></li></ul>
                </li></ul>
                <button id="elsewhere">Elsewhere</button>`;
            $('.navUser-action--languageSelector').on('click', event => {
                event.preventDefault();
                $(event.currentTarget).attr('aria-expanded', 'false');
            });
        });

        it('should close on Escape and return focus to the trigger', () => {
            get('#option').focus();
            escape();

            expect(get('.navUser-action--languageSelector').getAttribute('aria-expanded')).toEqual('false');
            expect(document.activeElement).toBe(get('.navUser-action--languageSelector'));
        });

        it('should close without moving focus that is elsewhere', () => {
            get('#elsewhere').focus();
            escape();

            expect(get('.navUser-action--languageSelector').getAttribute('aria-expanded')).toEqual('false');
            expect(document.activeElement).toBe(get('#elsewhere'));
        });

        it('should leave a closed dropdown closed', () => {
            const trigger = get('.navUser-action--languageSelector');
            const clicked = jest.fn();
            trigger.setAttribute('aria-expanded', 'false');
            $(trigger).on('click', clicked);
            escape();

            expect(clicked).not.toHaveBeenCalled();
        });
    });

    describe('tabs', () => {
        const press = (key, modifiers = {}) => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', {
            key, bubbles: true, cancelable: true, ...modifiers,
        }));
        const clicked = jest.fn();

        beforeAll(() => tabsKeyboard());

        beforeEach(() => {
            document.body.innerHTML = `<ul data-tab role="tablist">
                <li><a id="one" role="tab" href="#a">One</a></li>
                <li><a id="two" role="tab" href="#b">Two</a></li>
            </ul>`;
            $('[role="tab"]').on('click', event => clicked(event.currentTarget.id));
        });

        it.each([
            ['one', 'ArrowRight', 'two'],
            ['two', 'ArrowRight', 'one'],
            ['one', 'ArrowLeft', 'two'],
            ['two', 'ArrowLeft', 'one'],
        ])('should move from %s with %s and select %s', (from, key, to) => {
            get(`#${from}`).focus();
            press(key);

            expect(document.activeElement.id).toEqual(to);
            expect(clicked).toHaveBeenCalledWith(to);
        });

        it.each(['ArrowRight', 'Tab'])('should not run a handler bound to the tab itself for %s', (key) => {
            const handler = jest.fn();
            $('#one').on('keydown', handler);
            get('#one').focus();
            press(key);

            expect(handler).not.toHaveBeenCalled();
        });

        it.each(['altKey', 'ctrlKey', 'metaKey'])('should ignore an arrow pressed with %s', (modifier) => {
            get('#one').focus();

            expect(press('ArrowLeft', { [modifier]: true })).toBe(true);
            expect(document.activeElement.id).toEqual('one');
        });

        it('should not run a handler bound to a tab link without a role, or take its arrows', () => {
            document.body.innerHTML = `<ul data-tab>
                <li><a id="description" href="#a">Description</a></li>
                <li><a id="warranty" href="#b">Warranty</a></li>
            </ul>`;
            const handler = jest.fn();
            $('#warranty').on('keydown', handler);
            get('#warranty').focus();

            expect(press('ArrowLeft')).toBe(true);
            press('Tab');

            expect(handler).not.toHaveBeenCalled();
            expect(document.activeElement.id).toEqual('warranty');
        });
    });

    describe('quick search', () => {
        beforeEach(() => {
            document.body.innerHTML = `
                <button id="quick-search-expand" data-search="quickSearch">Search</button>
                <div id="quickSearch"><form data-quick-search-form><input data-search-quick></form></div>
                <a id="elsewhere" href="#x">Elsewhere</a>`;
            quickSearch();
            get('#quick-search-expand').focus();
            $('#quick-search-expand').trigger('click');
        });

        afterEach(() => $('body').off());

        it('should return focus to the button that opened it on Escape', () => {
            expect(document.activeElement).toBe(get('[data-search-quick]'));

            escape();

            expect(document.activeElement).toBe(get('#quick-search-expand'));
        });

        it('should not move focus that is outside the panel', () => {
            get('#elsewhere').focus();
            escape();

            expect(document.activeElement).toBe(get('#elsewhere'));
        });
    });

    describe('closing a dialog', () => {
        let modal;
        let focusedAtClose;
        const reveal = {
            close: () => {
                focusedAtClose = document.activeElement.id;
                return 'closed';
            },
        };

        beforeAll(() => releaseFocusOnClose(reveal));

        beforeEach(() => {
            document.body.innerHTML = `
                <button id="opener">Open</button>
                <div id="dialog" data-reveal><button id="close">Close</button></div>`;
            modal = new Modal($('#dialog'));
            $('#dialog').data('modalInstance', modal);
            get('#opener').focus();
        });

        it('should move focus to the opener before Foundation hides the dialog', () => {
            modal.onModalOpen();
            get('#close').focus();

            expect(reveal.close()).toEqual('closed');
            expect(focusedAtClose).toEqual('opener');
        });

        it('should not leave focus in the dialog when the opener is gone', () => {
            modal.onModalOpen();
            get('#opener').remove();
            get('#close').focus();
            reveal.close();

            expect(get('#dialog').contains(document.activeElement)).toBe(false);
        });

        it('should return to the page when a dialog is opened from a dialog', () => {
            document.body.insertAdjacentHTML('beforeend', '<div id="alert" data-reveal><button>OK</button></div>');
            const alert = new Modal($('#alert'));
            modal.onModalOpen();
            get('#close').focus();
            // The button that opens the second dialog is disabled by then, so focus is on the body
            get('#close').blur();
            alert.onModalOpen();
            modal.onModalClosed();
            alert.setupFocusTrap();
            get('#alert button').focus();
            alert.releaseFocus();

            expect(document.activeElement.id).toEqual('opener');
        });

        it('should not remember a control in another dialog as the opener', () => {
            document.body.insertAdjacentHTML('beforeend', '<div id="alert" data-reveal></div>');
            const alert = new Modal($('#alert'));
            get('#close').focus();
            alert.onModalOpen();

            expect(alert.$preModalFocusedEl).toBeNull();
        });

        it.each([
            ['before the dialog is hidden', () => { get('#close').focus(); reveal.close(); }],
            ['after a click on the background', () => { document.activeElement.blur(); modal.onModalClosed(); }],
        ])('should focus a nearby control when the opener is disabled, %s', (_, closeDialog) => {
            get('#opener').insertAdjacentHTML('beforebegin', '<div><span></span></div>');
            get('span').append(get('#opener'));
            get('span').insertAdjacentHTML('afterend', '<button id="nearby">Nearby</button>');
            get('#opener').focus();
            modal.onModalOpen();
            get('#opener').blur();
            get('#opener').disabled = true;
            closeDialog();

            expect(document.activeElement.id).toEqual('nearby');
        });
    });
});
