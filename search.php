<?php

declare(strict_types=1);

$query = htmlspecialchars($_GET['search'] ?? '', ENT_QUOTES, 'UTF-8');
$genre = htmlspecialchars($_GET['genres'] ?? $_GET['genre'] ?? '', ENT_QUOTES, 'UTF-8');
$platform = htmlspecialchars($_GET['platforms'] ?? $_GET['platform'] ?? '', ENT_QUOTES, 'UTF-8');
?>
<!doctype html>
<html lang="nl">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Zoek resultaten - Pear Webshop</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="assets/style.css">
</head>
<body data-page="search">
    <div class="page-shell">
        <header class="topbar">
            <div class="brand">
                <div class="brand-mark">P</div>
                <div>
                    <div class="brand-name">Pear Webshop</div>
                    <div class="brand-subtitle">RAWG search results</div>
                </div>
            </div>

            <div class="search-area">
                <label class="search-field" aria-label="Search games">
                    <span class="search-icon">⌕</span>
                    <input id="searchInput" type="search" placeholder="Zoek games, genres, tags..." value="<?= $query ?>">
                </label>

                <div class="filter-wrap">
                    <button id="filterButton" class="filter-button" type="button" aria-expanded="false">
                        ⌄ Filters
                    </button>
                    <div id="filterMenu" class="filter-menu" hidden>
                        <label class="filter-field">
                            <span>Genre</span>
                            <select id="genreSelect">
                                <option value="">All genres</option>
                                <option value="action">Action</option>
                                <option value="adventure">Adventure</option>
                                <option value="rpg">RPG</option>
                                <option value="shooter">Shooter</option>
                                <option value="strategy">Strategy</option>
                            </select>
                        </label>
                        <label class="filter-field">
                            <span>Console</span>
                            <select id="consoleSelect">
                                <option value="">All consoles</option>
                                <option value="4">PC</option>
                                <option value="18">PlayStation</option>
                                <option value="1">Xbox</option>
                                <option value="7">Nintendo</option>
                            </select>
                        </label>
                        <div class="price-grid">
                            <label class="filter-field">
                                <span>Min price</span>
                                <input id="priceMinInput" type="number" min="0" step="0.01" placeholder="0.00">
                            </label>
                            <label class="filter-field">
                                <span>Max price</span>
                                <input id="priceMaxInput" type="number" min="0" step="0.01" placeholder="99.99">
                            </label>
                        </div>
                        <label class="filter-field">
                            <span>Price order</span>
                            <select id="priceSortSelect">
                                <option value="">Default</option>
                                <option value="low-high">Low to high</option>
                                <option value="high-low">High to low</option>
                            </select>
                        </label>
                    </div>
                </div>
                <button id="cartToggle" class="cart-button" type="button" aria-label="Winkelwagen openen">
                    <span class="cart-icon">🛒</span>
                    <span id="cartCount" class="cart-count">0</span>
                </button>
            </div>
        </header>

        <main class="content">
            <section class="hero-section">
                <div class="section-head">
                    <div>
                        <p class="eyebrow">Zoekresultaten</p>
                        <h1 id="pageHeading">Zoekresultaten</h1>
                        <p class="page-description">Gebruik de zoekbalk of filters om je zoekopdracht te verfijnen.</p>
                    </div>
                    <a href="index.php" class="back-link">← Terug naar home</a>
                </div>
            </section>

            <section class="search-results" id="searchResults"></section>
        </main>

        <aside class="cart-drawer" id="cartDrawer" aria-label="Shopping cart">
            <div class="cart-header">
                <h2>Winkelwagen</h2>
            </div>
            <div class="cart-summary">
                <span class="cart-summary-label">Items</span>
                <strong class="cart-summary-value" id="cartTotalCount">0</strong>
                <span class="cart-summary-label">Totaal</span>
                <strong class="cart-summary-value" id="cartTotal">€0.00</strong>
            </div>
            <div class="cart-items" id="cartList">
                <div class="cart-empty">Klik op een game om toe te voegen.</div>
            </div>
        </aside>
    </div>

    <template id="cardTemplate">
        <article class="game-card">
            <div class="game-image-wrap">
                <img class="game-image" alt="">
                <span class="game-badge"></span>
            </div>
            <div class="game-body">
                <h3 class="game-title"></h3>
                <div class="game-tags"></div>
                <div class="game-footer">
                    <div class="price-stack">
                        <span class="old-price"></span>
                        <span class="price"></span>
                    </div>
                    <span class="game-meta"></span>
                </div>
            </div>
        </article>
    </template>

    <script src="assets/app.js" defer></script>
</body>
</html>
