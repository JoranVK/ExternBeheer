const state = {
    query: '',
    platform: '',
    genre: '',
};

const rows = [...document.querySelectorAll('.game-row')];
const searchInput = document.getElementById('searchInput');
const filterButton = document.getElementById('filterButton');
const filterMenu = document.getElementById('filterMenu');
const genreSelect = document.getElementById('genreSelect');
const consoleSelect = document.getElementById('consoleSelect');
const priceMinInput = document.getElementById('priceMinInput');
const priceMaxInput = document.getElementById('priceMaxInput');
const priceSortSelect = document.getElementById('priceSortSelect');
const featuredTitle = document.getElementById('featuredTitle');
const featuredCard = document.getElementById('featuredCard');
const cardTemplate = document.getElementById('cardTemplate');

const rowState = new Map();
let searchTimer = null;

const CARD_STEP = 222;

function getRowPageSize(track) {
    const visibleCards = Math.max(1, Math.ceil(track.clientWidth / CARD_STEP));
    return Math.max(6, visibleCards * 2);
}

function getRowLimit(track) {
    return getRowPageSize(track) * 3;
}

function buildQueryParams(extra = {}) {
    const params = new URLSearchParams({
        platforms: state.platform,
        genres: state.genre,
        ...extra,
    });

    if (state.query) {
        params.set('search', state.query);
    }

    return params;
}

function formatPrice(value) {
    return `€${Number(value).toFixed(2)}`;
}

function createTag(text) {
    const tag = document.createElement('span');
    tag.className = 'tag';
    tag.textContent = text;
    return tag;
}

function renderCard(game) {
    const node = cardTemplate.content.firstElementChild.cloneNode(true);
    const image = node.querySelector('.game-image');
    const badge = node.querySelector('.game-badge');
    const title = node.querySelector('.game-title');
    const tags = node.querySelector('.game-tags');
    const price = node.querySelector('.price');
    const oldPrice = node.querySelector('.old-price');
    const meta = node.querySelector('.game-meta');

    node.dataset.price = String(game.price || 0);
    node.dataset.originalPrice = String(game.oldPrice || game.price || 0);

    title.textContent = game.name;
    image.src = game.image || 'https://placehold.co/600x420?text=No+Image';
    image.alt = game.name;
    badge.textContent = game.discounted ? 'Sale' : 'Hot';

    tags.innerHTML = '';
    (game.tags || []).slice(0, 3).forEach(tag => tags.appendChild(createTag(tag)));

    price.textContent = formatPrice(game.price);
    if (game.discounted && game.oldPrice) {
        oldPrice.textContent = formatPrice(game.oldPrice);
        oldPrice.hidden = false;
        price.classList.add('sale-price');
    } else {
        oldPrice.hidden = true;
        price.classList.remove('sale-price');
    }

    meta.textContent = `${game.rating.toFixed(1)} ★ · ${game.added.toLocaleString('nl-NL')} players`;
    return node;
}

function getPriceLimits() {
    const minValue = Number.parseFloat(priceMinInput.value);
    const maxValue = Number.parseFloat(priceMaxInput.value);

    return {
        min: Number.isFinite(minValue) ? minValue : null,
        max: Number.isFinite(maxValue) ? maxValue : null,
    };
}

function applyLocalPriceFilters() {
    const { min, max } = getPriceLimits();
    const sortMode = priceSortSelect.value;

    rows.forEach(row => {
        const track = row.querySelector('.row-track');
        if (!track) {
            return;
        }

        const cards = [...track.querySelectorAll('.game-card')];
        const visibleCards = [];

        cards.forEach(card => {
            const cardPrice = Number.parseFloat(card.dataset.price || '0');
            const matchesMin = min === null || cardPrice >= min;
            const matchesMax = max === null || cardPrice <= max;
            const visible = matchesMin && matchesMax;
            card.style.display = visible ? '' : 'none';

            if (visible) {
                visibleCards.push(card);
            }
        });

        if (sortMode === 'low-high' || sortMode === 'high-low') {
            visibleCards.sort((leftCard, rightCard) => {
                const leftPrice = Number.parseFloat(leftCard.dataset.price || '0');
                const rightPrice = Number.parseFloat(rightCard.dataset.price || '0');
                return sortMode === 'high-low' ? rightPrice - leftPrice : leftPrice - rightPrice;
            });

            visibleCards.forEach(card => track.appendChild(card));
        }
    });
}

function setSkeleton(container, rowsCount = 3) {
    container.classList.add('skeleton-card');
    container.innerHTML = '';
    for (let i = 0; i < rowsCount; i += 1) {
        const bar = document.createElement('div');
        bar.className = 'skeleton-line';
        container.appendChild(bar);
    }
}

async function fetchJson(url) {
    const response = await fetch(url);
    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.error || 'Request failed');
    }
    return data;
}

async function loadFeatured() {
    try {
        const data = await fetchJson(`api.php?endpoint=featured&${buildQueryParams().toString()}`);
        const game = data.game;
        featuredTitle.textContent = game.name;
        featuredCard.classList.remove('skeleton-card');
        featuredCard.innerHTML = '';
        featuredCard.appendChild(renderFeatured(game));
    } catch (error) {
        featuredTitle.textContent = 'RAWG niet bereikbaar';
        featuredCard.classList.remove('skeleton-card');
        featuredCard.innerHTML = `<div class="error-card">${error.message}</div>`;
    }
}

function createCardFromGame(game) {
    const card = renderCard(game);
    return card;
}

function appendCards(track, games) {
    games.forEach(game => {
        track.appendChild(createCardFromGame(game));
    });
}

function prependCards(track, games) {
    const fragment = document.createDocumentFragment();
    games.forEach(game => {
        fragment.appendChild(createCardFromGame(game));
    });
    track.prepend(fragment);
}

function trimWindowFromStart(track, count) {
    let removedWidth = 0;
    for (let i = 0; i < count; i += 1) {
        const firstCard = track.querySelector('.game-card');
        if (!firstCard) {
            break;
        }
        removedWidth += firstCard.getBoundingClientRect().width + 12;
        firstCard.remove();
    }

    if (removedWidth > 0) {
        track.scrollLeft = Math.max(0, track.scrollLeft - removedWidth);
    }
}

function trimWindowFromEnd(track, count) {
    for (let i = 0; i < count; i += 1) {
        const cards = track.querySelectorAll('.game-card');
        const lastCard = cards[cards.length - 1];
        if (!lastCard) {
            break;
        }
        lastCard.remove();
    }
}

function renderFeatured(game) {
    const card = document.createElement('article');
    card.className = 'featured-game';
    const tags = Array.isArray(game.tags) && game.tags.length > 0 ? game.tags.slice(0, 3).join(' · ') : 'Geen tags';
    card.innerHTML = `
        <div class="featured-copy">
            <span class="eyebrow">Featured game</span>
            <h2>${game.name}</h2>
            <p>Up and coming pick with ${tags}</p>
            <div class="featured-meta">
                <span>${game.rating.toFixed(1)} rating</span>
                <span>${game.metacritic || 'N/A'} metacritic</span>
                <span>${game.added.toLocaleString('nl-NL')} players</span>
            </div>
            <div class="featured-price">
                ${game.discounted ? `<span class="old-price">${formatPrice(game.oldPrice)}</span>` : ''}
                <strong class="price ${game.discounted ? 'sale-price' : ''}">${formatPrice(game.price)}</strong>
            </div>
        </div>
        <div class="featured-art">
            <img src="${game.image || 'https://placehold.co/1200x760?text=Pear+Webshop'}" alt="${game.name}">
        </div>
    `;
    return card;
}

async function loadRow(row, reset = false) {
    const section = row.dataset.section;
    const title = row.dataset.title;
    let stateItem = rowState.get(section);

    if (!stateItem) {
        stateItem = {
            page: 1,
            firstPage: 1,
            lastPage: 0,
            loading: false,
            doneForward: false,
            doneBackward: true,
            pageSize: 0,
            maxCards: 0,
            cards: [],
        };
        rowState.set(section, stateItem);
    }

    if (stateItem.loading || stateItem.done) {
        return;
    }

    stateItem.loading = true;

    if (reset) {
        row.classList.add('skeleton-card');
        row.innerHTML = '';
        stateItem.page = 1;
        stateItem.firstPage = 1;
        stateItem.lastPage = 0;
        stateItem.doneForward = false;
        stateItem.doneBackward = true;
        stateItem.pageSize = 0;
        stateItem.maxCards = 0;
        stateItem.cards = [];
    }

    if (!row.querySelector('.row-track')) {
        row.innerHTML = `
            <div class="row-head">
                <div>
                    <p class="eyebrow">Collection</p>
                    <h2>${title}</h2>
                </div>
                <div class="row-controls">
                    <button type="button" class="row-btn row-btn-left" aria-label="Scroll left">←</button>
                    <button type="button" class="row-btn row-btn-right" aria-label="Scroll right">→</button>
                </div>
            </div>
            <div class="row-viewport">
                <div class="row-track"></div>
            </div>
        `;
        wireRowControls(row, section);
    }

    const track = row.querySelector('.row-track');
    const pageSize = getRowPageSize(track);
    stateItem.pageSize = pageSize;
    stateItem.maxCards = getRowLimit(track);

    const params = buildQueryParams({
        section,
        page: String(stateItem.page),
        page_size: String(pageSize),
    });

    try {
        const data = await fetchJson(`api.php?endpoint=section&${params.toString()}`);
        const games = data.results || [];
        if (games.length === 0) {
            stateItem.done = true;
        }
        appendCards(track, games);
        stateItem.cards.push(...games);
        applyLocalPriceFilters();
        stateItem.lastPage = stateItem.page;
        stateItem.page = data.nextPage || stateItem.page + 1;
        stateItem.doneForward = !data.nextPage;

        while (track.querySelectorAll('.game-card').length > stateItem.maxCards) {
            trimWindowFromStart(track, pageSize);
            stateItem.firstPage += 1;
        }

        row.classList.remove('skeleton-card');
    } catch (error) {
        track.innerHTML = `<div class="error-card">${error.message}</div>`;
        stateItem.doneForward = true;
        row.classList.remove('skeleton-card');
    } finally {
        stateItem.loading = false;
    }
}

async function loadMoreForward(row) {
    const section = row.dataset.section;
    const stateItem = rowState.get(section);
    if (!stateItem || stateItem.loading || stateItem.doneForward) {
        return;
    }

    const track = row.querySelector('.row-track');
    if (!track) {
        return;
    }

    stateItem.loading = true;
    try {
        const params = buildQueryParams({
            section,
            page: String(stateItem.page),
            page_size: String(stateItem.pageSize || getRowPageSize(track)),
        });
        const data = await fetchJson(`api.php?endpoint=section&${params.toString()}`);
        const games = data.results || [];
        if (games.length === 0) {
            stateItem.doneForward = true;
            return;
        }

        appendCards(track, games);
        stateItem.cards.push(...games);
        stateItem.lastPage = stateItem.page;
        stateItem.page = data.nextPage || stateItem.page + 1;
        stateItem.doneForward = !data.nextPage;

        const limit = stateItem.maxCards || getRowLimit(track);
        const pageSize = stateItem.pageSize || getRowPageSize(track);
        while (track.querySelectorAll('.game-card').length > limit) {
            trimWindowFromStart(track, pageSize);
            stateItem.firstPage += 1;
        }

        applyLocalPriceFilters();
    } finally {
        stateItem.loading = false;
    }
}

async function loadMoreBackward(row) {
    const section = row.dataset.section;
    const stateItem = rowState.get(section);
    if (!stateItem || stateItem.loading || stateItem.firstPage <= 1) {
        return;
    }

    const track = row.querySelector('.row-track');
    if (!track) {
        return;
    }

    const previousPage = Math.max(1, stateItem.firstPage - 1);
    stateItem.loading = true;
    try {
        const params = buildQueryParams({
            section,
            page: String(previousPage),
            page_size: String(stateItem.pageSize || getRowPageSize(track)),
        });
        const data = await fetchJson(`api.php?endpoint=section&${params.toString()}`);
        const games = data.results || [];
        if (games.length === 0) {
            return;
        }

        const currentWidth = track.scrollWidth;
        prependCards(track, games);
        stateItem.cards.unshift(...games);
        stateItem.firstPage = previousPage;

        const limit = stateItem.maxCards || getRowLimit(track);
        const pageSize = stateItem.pageSize || getRowPageSize(track);
        while (track.querySelectorAll('.game-card').length > limit) {
            trimWindowFromEnd(track, pageSize);
        }

        const addedWidth = track.scrollWidth - currentWidth;
        if (addedWidth > 0) {
            track.scrollLeft += addedWidth;
        }

        applyLocalPriceFilters();
    } finally {
        stateItem.loading = false;
    }
}

function wireRowControls(row, section) {
    const track = row.querySelector('.row-track');
    const left = row.querySelector('.row-btn-left');
    const right = row.querySelector('.row-btn-right');

    const onScroll = () => {
        const edgeSize = CARD_STEP * 2;
        if (track.scrollLeft + track.clientWidth >= track.scrollWidth - edgeSize) {
            loadMoreForward(row);
        }

        if (track.scrollLeft <= edgeSize) {
            loadMoreBackward(row);
        }
    };

    left.addEventListener('click', () => {
        track.scrollBy({ left: -track.clientWidth * 0.8, behavior: 'smooth' });
        onScroll();
    });

    right.addEventListener('click', () => {
        track.scrollBy({ left: track.clientWidth * 0.8, behavior: 'smooth' });
        onScroll();
    });

    track.addEventListener('scroll', onScroll, { passive: true });
}

async function refreshAll() {
    await loadFeatured();
    await Promise.all(rows.map(row => loadRow(row, true)));
    applyLocalPriceFilters();
}

searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
        state.query = searchInput.value.trim();
        refreshAll();
    }, 300);
});

function applyFilters() {
    state.genre = genreSelect.value;
    state.platform = consoleSelect.value;
    refreshAll();
}

filterButton.addEventListener('click', () => {
    const isOpen = !filterMenu.hidden;
    filterMenu.hidden = isOpen;
    filterButton.setAttribute('aria-expanded', String(!isOpen));
});

document.addEventListener('click', event => {
    if (!filterMenu.contains(event.target) && !filterButton.contains(event.target)) {
        filterMenu.hidden = true;
        filterButton.setAttribute('aria-expanded', 'false');
    }
});

genreSelect.addEventListener('change', applyFilters);
consoleSelect.addEventListener('change', applyFilters);
priceMinInput.addEventListener('input', applyLocalPriceFilters);
priceMaxInput.addEventListener('input', applyLocalPriceFilters);
priceSortSelect.addEventListener('change', applyLocalPriceFilters);

rows.forEach(row => setSkeleton(row));
refreshAll();
