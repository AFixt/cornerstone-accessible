import fs from 'fs';
import path from 'path';

// A field that names itself from its wrapper takes the error message into its name. Radio buttons and
// checkboxes are left out: their `id` is looked up on the option, not on the wrapper.
const templates = [
    'components/common/forms/date.html',
    'components/common/forms/multiline.html',
    'components/common/forms/number.html',
    'components/common/forms/password.html',
    'components/common/forms/select.html',
    'components/common/forms/selectortext.html',
    'components/common/forms/text.html',
    'components/account/edit-account.html',
    'components/account/messages-form.html',
];

// The markup without Handlebars: enough to see which element names each control
const load = (template) => {
    const source = fs.readFileSync(path.join(process.cwd(), 'templates', template), 'utf8');

    document.body.innerHTML = source
        .replace(/\{\{id\}\}/g, 'field')
        .replace(/\{\{[#/>!][^}]*\}\}/g, '')
        .replace(/\{\{\{?[^}]*\}\}\}?/g, 'x');
};

describe.each(templates)('%s', (template) => {
    it('should name each control from a label alone', () => {
        load(template);

        const controls = Array.from(document.querySelectorAll('input:not([type="submit"]):not([type="reset"]), textarea, select[aria-required], select[data-input]'))
            .filter(control => !control.closest('noscript'));

        expect(controls.length).toBeGreaterThan(0);

        controls.forEach(control => {
            const labelledBy = control.getAttribute('aria-labelledby');
            const names = labelledBy
                ? labelledBy.split(' ').map(id => document.getElementById(id))
                : Array.from(control.labels);

            expect(names.map(element => element && element.tagName)).toEqual(['LABEL']);
        });
    });
});
