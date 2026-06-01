<?php

declare(strict_types=1);

final class GameService
{
    public function __construct(private RawgClient $client)
    {
    }

    public function featuredGame(array $filters = []): array
    {
        $query = $this->baseQuery(array_merge($filters, [
            'ordering' => '-added',
            'page_size' => 1,
            'page' => 1,
        ]));

        if (!empty($filters['search'])) {
            $query['search'] = $filters['search'];
        }

        $data = $this->client->get('games', $query);

        $game = $data['results'][0] ?? null;
        if (!is_array($game)) {
            throw new RuntimeException('Geen featured game gevonden.');
        }

        return $this->normalizeGame($game, true);
    }

    public function sectionGames(string $section, int $page, int $pageSize, array $filters = []): array
    {
        $query = $this->baseQuery($filters);
        $query['page'] = max(1, $page);
        $query['page_size'] = min(40, max(1, $pageSize));

        if (!empty($filters['search'])) {
            $query['search'] = $filters['search'];
        }

        if ($section === 'bestselling') {
            $query['ordering'] = '-rating';
        } elseif ($section === 'upcoming') {
            $query['ordering'] = '-released';
        } elseif ($section === 'players' || $section === 'player-count') {
            $query['ordering'] = '-added';
        } else {
            $query['ordering'] = '-rating';
        }

        if ($section === 'discounted') {
            $query['ordering'] = '-rating';
        }

        $data = $this->client->get('games', $query);
        $games = [];

        foreach ($data['results'] ?? [] as $index => $item) {
            if (!is_array($item)) {
                continue;
            }

            $normalized = $this->normalizeGame($item, $section === 'discounted' || $index % 3 === 0);
            if ($section === 'discounted' && !$normalized['discounted']) {
                continue;
            }

            $games[] = $normalized;
        }

        if ($section === 'discounted' && count($games) < $pageSize) {
            foreach ($data['results'] ?? [] as $item) {
                if (!is_array($item)) {
                    continue;
                }

                $candidate = $this->normalizeGame($item, true);
                $games[] = $candidate;
                if (count($games) >= $pageSize) {
                    break;
                }
            }
        }

        return [
            'results' => array_slice($games, 0, $pageSize),
            'nextPage' => !empty($data['next']) ? $page + 1 : null,
        ];
    }

    public function searchGames(string $term, array $filters = []): array
    {
        $query = $this->baseQuery($filters);
        $query['search'] = $term;
        $query['page_size'] = 30;
        $query['ordering'] = '-rating';

        $data = $this->client->get('games', $query);
        $games = [];
        foreach ($data['results'] ?? [] as $index => $item) {
            if (is_array($item)) {
                $games[] = $this->normalizeGame($item, $index % 4 === 0);
            }
        }

        return ['results' => $games];
    }

    private function baseQuery(array $filters = []): array
    {
        $query = array_filter([
            'platforms' => $filters['platforms'] ?? null,
            'genres' => $filters['genres'] ?? null,
            'tags' => $filters['tags'] ?? null,
        ], static fn ($value) => $value !== null && $value !== '');

        return $query;
    }

    private function normalizeGame(array $game, bool $forceDiscount = false): array
    {
        $rating = (float) ($game['rating'] ?? 0);
        $metacritic = (int) ($game['metacritic'] ?? 0);
        $added = (int) ($game['added'] ?? 0);
        $tagList = $this->collectTags($game);

        $basePrice = $this->buildBasePrice($rating, $metacritic, $added);
        $discounted = $forceDiscount || $rating >= 4.2 || $metacritic >= 85;
        $salePrice = $discounted ? max(4.99, round($basePrice * 0.72, 2)) : $basePrice;
        $oldPrice = $discounted ? $basePrice : null;

        return [
            'id' => $game['id'] ?? null,
            'slug' => $game['slug'] ?? '',
            'name' => $game['name'] ?? 'Untitled',
            'released' => $game['released'] ?? null,
            'image' => $game['background_image'] ?? null,
            'rating' => $rating,
            'metacritic' => $metacritic,
            'added' => $added,
            'description' => $game['background_image'] ? 'RAWG game data' : 'RAWG game data',
            'tags' => array_slice($tagList, 0, 4),
            'price' => $salePrice,
            'oldPrice' => $oldPrice,
            'discounted' => $discounted,
        ];
    }

    private function collectTags(array $game): array
    {
        $tags = [];

        foreach (['genres', 'tags', 'platforms'] as $key) {
            foreach ($game[$key] ?? [] as $item) {
                if (!is_array($item)) {
                    continue;
                }

                $name = $item['name'] ?? $item['platform']['name'] ?? null;
                if (!is_string($name) || $name === '') {
                    continue;
                }

                if (!in_array($name, $tags, true)) {
                    $tags[] = $name;
                }
            }
        }

        if ($tags === []) {
            $tags[] = 'RAWG';
        }

        return $tags;
    }

    private function buildBasePrice(float $rating, int $metacritic, int $added): float
    {
        $score = 18 + ($rating * 4.5) + ($metacritic / 10) + min(6, $added / 50000);
        $rounded = round($score, 0);

        return max(9.99, (float) $rounded - 0.01);
    }
}
