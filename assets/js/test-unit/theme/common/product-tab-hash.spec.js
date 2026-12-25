import ProductDetailsBase from '../../../theme/common/product-details-base';

describe('getTabRequests', () => {
    const ids = ['tab-description', 'tab-warranty', 'tab-size.chart', "tab-care's"];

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

    it.each(ids)('should open the tab for #%s', (id) => {
        openTab(`#${id}`);

        expect(activeTabs()).toEqual([`#${id}`]);
        expect(activeContent()).toEqual([id]);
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
