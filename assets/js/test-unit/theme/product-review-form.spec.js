import Product from '../../theme/product';
import formErrorAria from '../../theme/global/form-error-aria';

jest.mock('../../theme/common/product-details', () => jest.fn(() => ({ setProductVariant: jest.fn() })));
jest.mock('../../theme/product/video-gallery', () => jest.fn());
jest.mock('../../theme/common/collapsible', () => ({ __esModule: true, default: jest.fn(), CollapsibleEvents: {} }));
jest.mock('../../theme/global/modal', () => jest.fn(() => []));

const wait = () => new Promise(resolve => { setTimeout(resolve, 900); });

const get = (selector) => document.querySelector(selector);

describe('product review form errors', () => {
    let observer;

    beforeEach(() => {
        window.BCData = {};
        document.body.innerHTML = `
            <a href="#" data-reveal-id="modal-review-form">Write a review</a>
            <form class="writeReview-form">
                <div class="form-field"><label for="title">Title</label>
                    <input type="text" name="revtitle" id="title" data-input></div>
                <input type="submit">
            </form>`;
        observer = formErrorAria();
        new Product({ reviewSubject: 'Enter a title' }).onReady();
    });

    afterEach(() => observer.disconnect());

    it('should describe a field with its message only while the field is in error', async () => {
        const input = get('#title');
        const check = async (value) => {
            input.value = value;
            ['change', 'keyup'].forEach(type => input.dispatchEvent(new Event(type, { bubbles: true })));
            await wait();
        };

        $('[data-reveal-id="modal-review-form"]').trigger('click');
        await wait();
        expect(input.hasAttribute('aria-describedby')).toBe(false);

        get('[type="submit"]').click();
        await wait();
        expect(input.getAttribute('aria-describedby')).toEqual(get('.form-inlineMessage').id);

        await check('Good');
        expect(input.hasAttribute('aria-describedby')).toBe(false);
    });
});
