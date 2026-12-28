import Url from 'url';
import urlUtils from '../../../theme/common/utils/url-utils';
import FacetedSearch from '../../../theme/common/faceted-search';
import CatalogPage from '../../../theme/catalog';

// Jest resolves `url` to Node's built-in module. The bundled theme uses the
// `url` package, which decodes a query differently, so test against that one.
jest.mock('url', () => jest.requireActual('url/'));

const queries = [
    'soap & x',
    '100% cotton',
    '50%25 off',
    '1+1',
    '#1 and #2',
    'two  spaces',
    'crème brûlée 日本',
    'a=b?c',
];

const parse = (url) => Url.parse(url, true).query;

const visit = (query) => window.history.pushState({}, '', `/search.php?search_query=${encodeURIComponent(query)}&page=3`);

const form = (html) => {
    const element = document.createElement('form');
    element.innerHTML = html;
    return element;
};

const sortForm = () => form('<select name="sort"><option value="priceasc" selected></option></select>');

const event = { preventDefault: () => {} };

describe('search query encoding', () => {
    let goToUrl;

    beforeEach(() => {
        goToUrl = jest.spyOn(urlUtils, 'goToUrl').mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    describe('buildQueryString', () => {
        it.each(queries)('should keep the value %p', (query) => {
            const out = urlUtils.buildQueryString({ search_query: query, page: '2' });

            expect(parse(`/?${out}`)).toEqual({ search_query: query, page: '2' });
        });

        it('should encode each of several values and repeated keys once', () => {
            const out = urlUtils.buildQueryString({ 'brand[]': ['38', '39'], color: ['Black & White', '%26'] });

            expect(out).toEqual('brand[]=38&brand[]=39&color=Black%20%26%20White&color=%2526');
        });

        it('should encode filter names', () => {
            const out = urlUtils.buildQueryString({ 'Black & White': '1', 'Size #2[]': ['S', 'M'] });

            expect(out).toEqual('Black%20%26%20White=1&Size%20%232[]=S&Size%20%232[]=M');
        });
    });

    describe('parseQueryParams', () => {
        it('should decode form-encoded keys and values', () => {
            expect(urlUtils.parseQueryParams(['brand%5B%5D=a+%26+b', 'brand%5B%5D=1%2B1']))
                .toEqual({ 'brand[]': ['a & b', '1+1'] });
        });
    });

    describe('sorting with faceted search', () => {
        it.each(queries)('should keep the query %p', (query) => {
            visit(query);

            FacetedSearch.prototype.onSortBySubmit(event, sortForm());

            expect(parse(goToUrl.mock.calls[0][0])).toEqual({ search_query: query, sort: 'priceasc' });
        });
    });

    describe('sorting without faceted search', () => {
        it.each(queries)('should keep the query %p', (query) => {
            const format = jest.spyOn(Url, 'format');
            // jsdom does not implement the navigation that follows
            jest.spyOn(console, 'error').mockImplementation(() => {});
            visit(query);

            CatalogPage.prototype.onSortBySubmit(event, sortForm());

            expect(parse(format.mock.results[0].value)).toEqual({ search_query: query, sort: 'priceasc' });
        });
    });

    describe('filtering by price', () => {
        it.each(queries)('should keep the query %p', (query) => {
            visit(query);
            const rangeForm = form('<input type="hidden" name="search_query"><input name="min_price" value="10">');
            rangeForm.elements.search_query.value = query;
            const facetedSearch = { priceRangeValidator: { areAll: () => true } };

            FacetedSearch.prototype.onRangeSubmit.call(facetedSearch, event, rangeForm);

            expect(parse(goToUrl.mock.calls[0][0])).toMatchObject({ search_query: query, min_price: '10' });
        });
    });

    describe('keeping the rest of the address', () => {
        const manyValues = Array.from({ length: 25 }, (_, i) => `brand[]=${i}`).join('&');
        const filters = [manyValues, 'attr[x]=1', 'search_query=50%%20off', 'search_query=caf%E9'];

        const sent = () => goToUrl.mock.calls[0][0].split('?')[1].split('&');

        const filterByPrice = () => {
            // the theme echoes the search query in a hidden field
            const rangeForm = form('<input type="hidden" name="search_query" value="echo"><input name="min_price" value="10">');
            const facetedSearch = { priceRangeValidator: { areAll: () => true } };

            FacetedSearch.prototype.onRangeSubmit.call(facetedSearch, event, rangeForm);
        };

        it.each(filters)('should keep %p after a sort', (filter) => {
            window.history.pushState({}, '', `/search.php?${filter}&page=3`);

            FacetedSearch.prototype.onSortBySubmit(event, sortForm());

            expect(sent()).toEqual([...filter.split('&'), 'sort=priceasc']);
        });

        it.each(filters)('should keep %p after a sort without faceted search', (filter) => {
            const format = jest.spyOn(Url, 'format');
            // jsdom does not implement the navigation that follows
            jest.spyOn(console, 'error').mockImplementation(() => {});
            window.history.pushState({}, '', `/search.php?${filter}&page=3`);

            CatalogPage.prototype.onSortBySubmit(event, sortForm());

            expect(format.mock.results[0].value).toEqual(`/search.php?${filter}&sort=priceasc`);
        });

        it.each(filters)('should keep %p and go to page 1 after a price filter', (filter) => {
            window.history.pushState({}, '', `/search.php?${filter}&page=3`);

            filterByPrice();

            const expected = filter.startsWith('search_query=')
                ? [filter, 'min_price=10']
                : [...filter.split('&'), 'search_query=echo', 'min_price=10'];
            expect(sent()).toEqual(expected);
        });

        it('should replace a price whose name is percent-encoded in the address', () => {
            window.history.pushState({}, '', '/search.php?min%5Fprice=1&color=red');

            filterByPrice();

            expect(sent()).toEqual(['color=red', 'search_query=echo', 'min_price=10']);
        });

        it('should set the search query when only another value cannot be decoded', () => {
            window.history.pushState({}, '', '/search.php?brand=caf%E9');

            filterByPrice();

            expect(sent()).toEqual(['brand=caf%E9', 'search_query=echo', 'min_price=10']);
        });
    });
});
