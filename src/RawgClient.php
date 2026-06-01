<?php

declare(strict_types=1);

final class RawgClient
{
    public function __construct(private string $apiKey, private string $baseUrl = RAWG_BASE_URL)
    {
    }

    public function get(string $endpoint, array $query = []): array
    {
        $query['key'] = $this->apiKey;
        $url = rtrim($this->baseUrl, '/') . '/' . ltrim($endpoint, '/') . '?' . http_build_query($query);

        $ch = curl_init($url);
        if ($ch === false) {
            throw new RuntimeException('Kon RAWG request niet starten.');
        }

        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 20,
            CURLOPT_CONNECTTIMEOUT => 10,
            CURLOPT_FOLLOWLOCATION => true,
            CURLOPT_HTTPHEADER => ['Accept: application/json'],
        ]);

        $response = curl_exec($ch);
        $statusCode = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $error = curl_error($ch);
        curl_close($ch);

        if ($response === false) {
            throw new RuntimeException('RAWG request mislukt: ' . $error);
        }

        $decoded = json_decode($response, true);
        if (!is_array($decoded)) {
            throw new RuntimeException('RAWG gaf geen geldige JSON terug.');
        }

        if ($statusCode >= 400) {
            $message = $decoded['detail'] ?? 'RAWG gaf een fout terug.';
            throw new RuntimeException((string) $message);
        }

        return $decoded;
    }
}
