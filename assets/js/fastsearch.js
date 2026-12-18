// PaperMod bundles Fuse and this file on the search page only.
const input = document.getElementById('searchInput');
const results = document.getElementById('searchResults');
const status = document.createElement('p');
status.setAttribute('role', 'status');
results.before(status);

async function startSearch() {
    try {
        const response = await fetch('../index.json');
        if (!response.ok) throw new Error('Search index unavailable');
        const index = new Fuse(await response.json(), {
            keys: ['title', 'summary', 'content'],
            ignoreLocation: true,
            threshold: 0.3,
        });

        function render() {
            const query = input.value.trim();
            const matches = query ? index.search(query) : [];
            results.replaceChildren();
            status.textContent = query && !matches.length ? 'No matches. Try another term.' : '';
            for (const { item } of matches) {
                const row = document.createElement('li');
                row.className = 'post-entry';
                const link = document.createElement('a');
                link.href = item.permalink;
                link.textContent = item.title;
                row.append(link);
                results.append(row);
            }
        }

        input.addEventListener('input', render);
        render();
    } catch {
        status.textContent = 'Search couldn’t load. Try reloading or browse Writing.';
    }
}

document.getElementById('searchbox').addEventListener('keydown', event => {
    const current = event.target.closest('li');
    if (event.key === 'Escape') {
        input.value = '';
        input.dispatchEvent(new Event('input'));
        input.focus();
    } else if (event.key === 'ArrowDown' && results.firstElementChild) {
        event.preventDefault();
        const next = current ? current.nextElementSibling : results.firstElementChild;
        next?.firstElementChild.focus();
    } else if (event.key === 'ArrowUp' && current) {
        event.preventDefault();
        (current.previousElementSibling?.firstElementChild || input).focus();
    }
});

startSearch();
