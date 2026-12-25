import ProductDetailsBase from '../../../theme/common/product-details-base';

describe('getTabRequests', () => {
    const ids = ['tab-description', 'tab-warranty', 'tab-size.chart', "tab-care's", 'tab-détails', 'tab-%zz'];

    const openTab = (hash) => {
        window.history.pushState({}, '', `/product/${hash}`);
        ProductDetailsBase.prototype.getTabRequests();
    };

    const activeTabs = () => $('.tab.is-active a').map((_, link) => link.getAttribute('href')).get();

    const activeContent = () => $('.tab-content.is-active').map((_, content) => content.id).get();

    beforeEach(() => {
        const links = ids.map((id) => `<li class="tab"><a class="tab-title" href="#${id}"></a></li>`);
        const contents = ids.map((id) => `<div class="tab-content" id="${id}"></div>`);

        document.body.innerHTML = `<ul class="tabs">${links.join('')}</ul><div>${contents.join('')}</div>`;
        $('.tab').first().addClass('is-active');
        $('.tab-content').first().addClass('is-active');
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it.each(ids)('should open the tab for #%s', (id) => {
        openTab(`#${id}`);

        expect(activeTabs()).toEqual([`#${id}`]);
        expect(activeContent()).toEqual([id]);
    });

    it('should never pass the hash to jQuery as a selector', () => {
        const jquery = window.$;
        const selectors = [];
        const find = jest.spyOn(jquery.fn, 'find');
        const has = jest.spyOn(jquery.fn, 'has');
        const spy = jest.fn((selector, context) => jquery(selector, context));
        Object.assign(spy, jquery);
        window.$ = spy;

        openTab('#tab-warranty');
        window.$ = jquery;

        [spy, find, has].forEach((mock) => mock.mock.calls.forEach(([selector]) => {
            if (typeof selector === 'string') selectors.push(selector);
        }));
        expect(selectors.length).toBeGreaterThan(0);
        expect(selectors.filter((selector) => selector.includes('tab-warranty'))).toEqual([]);
        expect(activeContent()).toEqual(['tab-warranty']);
    });

    it.each([
        '#tab-missing',
        '#tab-warranty,#tab-description',
        '#tab-[href]',
    ])('should leave the tabs alone for %s', (hash) => {
        openTab(hash);

        expect(activeTabs()).toEqual(['#tab-description']);
        expect(activeContent()).toEqual(['tab-description']);
    });
});
