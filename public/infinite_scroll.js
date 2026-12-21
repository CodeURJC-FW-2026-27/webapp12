console.log('app.js cargado', document.getElementById('load-more'));
const sentinel = document.getElementById('load-more');
let loading = false;

async function loadMore() {

    if (loading) return;      // avoid requesting the same page twice
    loading = true;

    const container = document.getElementById('games-container');
    const params = new URLSearchParams(window.location.search);
    const nextPage = Number(sentinel.dataset.page) + 1;
    params.set('page', nextPage);

    try {
        const response = await fetch('/games?' + params);
        const data = await response.json();

        container.insertAdjacentHTML('beforeend', data.html);
        sentinel.dataset.page = nextPage;

        if (!data.hasMore) {
            observer.disconnect();
            sentinel.remove();   // there are no games left
        }
    } finally {
        loading = false;
    }
}

// If there is no sentinel (no games remaining from the start), we do nothinglet observer;
if (sentinel) {
    observer = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) loadMore();
    }, { rootMargin: '300px' });   // starts loading 300px before reaching the end

    observer.observe(sentinel);
}