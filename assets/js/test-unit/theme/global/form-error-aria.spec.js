import nod from '../../../theme/common/nod';
import formErrorAria from '../../../theme/global/form-error-aria';

// Lets the MutationObserver run
const tick = () => new Promise(resolve => { setTimeout(resolve, 0); });

const get = (selector) => document.querySelector(selector);

describe('form error attributes', () => {
    let observer;

    beforeEach(() => {
        document.body.innerHTML = '';
        observer = formErrorAria();
    });

    afterEach(() => observer.disconnect());

    it('should mark a field and link its message while validation reports an error', async () => {
        document.body.innerHTML = '<form><div class="form-field"><input id="name" aria-describedby="hint"></div></form>';
        const validator = nod({ delay: 1 });
        validator.add({ selector: '#name', validate: 'presence', errorMessage: 'Enter your name' });
        const input = get('#name');
        const check = async (value) => {
            input.value = value;
            validator.performCheck();
            await new Promise(resolve => { setTimeout(resolve, 20); });
        };

        await check('');

        const message = get('.form-inlineMessage');
        expect(message.textContent).toEqual('Enter your name');
        expect(input.getAttribute('aria-invalid')).toEqual('true');
        expect(input.getAttribute('aria-describedby')).toEqual(`hint ${message.id}`);

        await check('Sam');

        expect(input.hasAttribute('aria-invalid')).toBe(false);
        expect(input.getAttribute('aria-describedby')).toEqual('hint');
    });

    it('should mark only the empty field when a message is shared', async () => {
        document.body.innerHTML = `<fieldset><input id="min" value="1" required><input id="max" required>
            <div class="form-inlineMessage"></div></fieldset>`;
        get('fieldset').classList.add('form-field--error');
        await tick();

        expect(get('#min').hasAttribute('aria-invalid')).toBe(false);
        expect(get('#max').getAttribute('aria-invalid')).toEqual('true');
        expect(get('#max').getAttribute('aria-describedby')).toEqual(get('.form-inlineMessage').id);

        get('#max').value = '0';
        get('.form-inlineMessage').textContent = 'Max must be greater than min';
        await tick();

        expect(get('#min').getAttribute('aria-invalid')).toEqual('true');
        expect(get('#max').getAttribute('aria-invalid')).toEqual('true');
    });

    it('should not say which field a shared message is about when several are empty', async () => {
        document.body.innerHTML = `<fieldset><input id="min" required aria-describedby="min-hint">
            <input id="max" required><div class="form-inlineMessage">Max. price is required.</div></fieldset>`;
        get('fieldset').classList.add('form-field--error');
        await tick();

        expect(get('#min').getAttribute('aria-invalid')).toEqual('true');
        expect(get('#max').getAttribute('aria-invalid')).toEqual('true');
        expect(get('#min').getAttribute('aria-describedby')).toEqual('min-hint');
        expect(get('#max').hasAttribute('aria-describedby')).toBe(false);
    });

    it('should link the message of one field with several empty controls', async () => {
        document.body.innerHTML = `<div class="form-field"><select id="month" required><option value=""></option></select>
            <select id="day" required><option value=""></option></select>
            <span class="form-inlineMessage">Choose a date</span></div>`;
        get('.form-field').classList.add('form-field--error');
        await tick();

        expect(get('#month').getAttribute('aria-describedby')).toEqual(get('.form-inlineMessage').id);
        expect(get('#day').getAttribute('aria-describedby')).toEqual(get('.form-inlineMessage').id);
    });

    it('should mark the radio group rather than each radio button', async () => {
        document.body.innerHTML = `<div class="form-field" role="radiogroup">
            <input type="radio" name="size" id="small"><input type="radio" name="size" id="large">
            <span class="form-inlineMessage">Pick a size</span></div>`;
        const field = get('.form-field');
        field.classList.add('form-field--error');
        await tick();

        expect(field.getAttribute('aria-invalid')).toEqual('true');
        expect(get('#small').hasAttribute('aria-invalid')).toBe(false);
        expect(get('#small').getAttribute('aria-describedby')).toEqual(get('.form-inlineMessage').id);

        field.classList.remove('form-field--error');
        await tick();

        expect(field.hasAttribute('aria-invalid')).toBe(false);
        expect(get('#small').hasAttribute('aria-describedby')).toBe(false);
    });

    it('should leave a field it never marked alone', async () => {
        document.body.innerHTML = '<div class="form-field"><input id="own" aria-invalid="true" aria-describedby="x"></div>';
        get('.form-field').classList.add('form-field--success');
        get('.form-field').classList.add('form-field--error');
        get('.form-field').classList.remove('form-field--error');
        await tick();
        document.body.innerHTML = '<div class="form-field"><input id="own" aria-invalid="true"></div>';
        get('.form-field').classList.add('other');
        await tick();

        expect(get('#own').getAttribute('aria-invalid')).toEqual('true');
    });
});
