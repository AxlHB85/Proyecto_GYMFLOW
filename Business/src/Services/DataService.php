<?php
namespace App\Services;

use GuzzleHttp\Client;
use GuzzleHttp\HandlerStack;
use Psr\Http\Message\ResponseInterface;

class DataService {
    private Client $client;
    public function __construct(string $baseUrl, ?HandlerStack $handler = null) {
        $options = [
            'base_uri' => rtrim($baseUrl, '/') . '/',
            'timeout' => (float) ($_ENV['DATA_API_TIMEOUT'] ?? 5),
            'http_errors' => false,
            'headers' => ['X-GymFlow-Internal-Token' => $_ENV['DATA_API_TOKEN'] ?? 'replace-with-a-random-internal-token'],
        ];
        if ($handler !== null) {
            $options['handler'] = $handler;
        }
        $this->client = new Client($options);
    }
    public function get(string $path): ResponseInterface {
        return $this->client->get($path);
    }
    public function post(string $path, array $body): ResponseInterface {
        return $this->client->post($path, ['json' => $body]);
    }
    public function put(string $path, array $body): ResponseInterface {
        return $this->client->put($path, ['json' => $body]);
    }
    public function delete(string $path): ResponseInterface {
        return $this->client->delete($path);
    }
}
