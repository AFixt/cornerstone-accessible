import Url from 'url';

// Brackets stay literal in names such as `brand[]`
const encodeKey = (key) => encodeURIComponent(key).replace(/%5B/g, '[').replace(/%5D/g, ']');
const decodeFormValue = (value) => decodeURIComponent(value.replace(/\+/g, ' '));
const canDecode = (value) => {
    try {
        decodeFormValue(value);
        return true;
    } catch (e) {
        return false;
    }
};
// Splits a query string into its pairs as written, each with its name
const splitQuery = (search) => search.slice(1).split('&').filter(Boolean).map((pair) => {
    const [name, ...rest] = pair.split('=');

    return { pair, name: canDecode(name) ? decodeFormValue(name) : name, value: rest.join('=') };
});

const urlUtils = {
    getUrl: () => `${window.location.origin}${window.location.pathname}${window.location.search}`,

    goToUrl: (url) => {
        window.history.pushState({}, document.title, url);
        $(window).trigger('statechange');
    },

    replaceParams: (url, params) => {
        const parsed = Url.parse(url, true);
        let param;

        // Let the formatter use the query object to build the new url
        parsed.search = null;

        for (param in params) {
            if (params.hasOwnProperty(param)) {
                parsed.query[param] = params[param];
            }
        }

        return Url.format(parsed);
    },

    buildQueryString: (queryData) => {
        let out = '';
        let key;
        for (key in queryData) {
            if (queryData.hasOwnProperty(key)) {
                if (Array.isArray(queryData[key])) {
                    let ndx;

                    for (ndx in queryData[key]) {
                        if (queryData[key].hasOwnProperty(ndx)) {
                            out += `&${encodeKey(key)}=${encodeURIComponent(queryData[key][ndx])}`;
                        }
                    }
                } else {
                    out += `&${encodeKey(key)}=${encodeURIComponent(queryData[key])}`;
                }
            }
        }

        return out.substring(1);
    },

    // Sets `params` in a query string and leaves every other pair as written, except `page`
    replaceQueryParams: (search, params) => {
        const kept = splitQuery(search)
            .filter(({ name }) => name !== 'page' && !Object.prototype.hasOwnProperty.call(params, name))
            .map(({ pair }) => pair);

        return kept.concat(urlUtils.buildQueryString(params) || []).join('&');
    },

    hasUndecodableParam: (search, key) => splitQuery(search)
        .some(({ name, value }) => name === key && !canDecode(value)),

    // Takes the `name=value` pairs of a serialized form and returns them decoded
    parseQueryParams: (queryData) => {
        const params = {};

        for (let i = 0; i < queryData.length; i++) {
            const temp = queryData[i].split('=').map(decodeFormValue);

            if (temp[0] in params) {
                if (Array.isArray(params[temp[0]])) {
                    params[temp[0]].push(temp[1]);
                } else {
                    params[temp[0]] = [params[temp[0]], temp[1]];
                }
            } else {
                params[temp[0]] = temp[1];
            }
        }

        return params;
    },
};

export default urlUtils;
