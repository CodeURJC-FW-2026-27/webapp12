console.log('app.js cargado', document.getElementById('load-more'));
const sentinel = document.getElementById('load-more');
let loading = false;

async function loadMore() {

    if (loading) return;      // evita pedir dos veces la misma página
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
            sentinel.remove();   // ya no quedan juegos
        }
    } finally {
        loading = false;
    }
}

// Si no hay centinela (no quedan más juegos desde el principio), no hacemos nada
let observer;
if (sentinel) {
    observer = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) loadMore();
    }, { rootMargin: '300px' });   // empieza a cargar 300px antes de llegar al final

    observer.observe(sentinel);
}