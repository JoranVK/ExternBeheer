<?php

declare(strict_types=1);

require __DIR__ . '/config.php';
require __DIR__ . '/src/RawgClient.php';
require __DIR__ . '/src/GameService.php';

header('Content-Type: application/json; charset=utf-8');

try {
    if (RAWG_API_KEY === 'PASTE_YOUR_RAWG_KEY_HERE') {
        throw new RuntimeException('Vul eerst je RAWG API-key in in config.php.');
    }

    $client = new RawgClient(RAWG_API_KEY);
    $service = new GameService($client);

    $endpoint = $_GET['endpoint'] ?? 'section';
    $platforms = trim((string) ($_GET['platforms'] ?? ''));
    $genres = trim((string) ($_GET['genres'] ?? ($_GET['genre'] ?? '')));
    $search = trim((string) ($_GET['search'] ?? ''));
    $filters = array_filter([
        'platforms' => $platforms !== '' ? $platforms : null,
        'genres' => $genres !== '' ? $genres : null,
        'search' => $search !== '' ? $search : null,
    ], static fn ($value) => $value !== null);

    if ($endpoint === 'featured') {
        echo json_encode(['game' => $service->featuredGame($filters)], JSON_THROW_ON_ERROR);
        exit;
    }

    if ($endpoint === 'search') {
        $term = trim((string) ($_GET['search'] ?? ($_GET['q'] ?? '')));
        $page = (int) ($_GET['page'] ?? 1);
        $pageSize = (int) ($_GET['page_size'] ?? 30);

        echo json_encode($term !== '' ? $service->searchGames($term, $page, $pageSize, $filters) : ['results' => []], JSON_THROW_ON_ERROR);
        exit;
    }

    $section = (string) ($_GET['section'] ?? 'bestselling');
    $page = (int) ($_GET['page'] ?? 1);
    $pageSize = (int) ($_GET['page_size'] ?? 15);

    echo json_encode($service->sectionGames($section, $page, $pageSize, $filters), JSON_THROW_ON_ERROR);
} catch (Throwable $throwable) {
    http_response_code(500);
    echo json_encode([
        'error' => $throwable->getMessage(),
    ], JSON_THROW_ON_ERROR);
}
