<?php
namespace App\Services;

use GuzzleHttp\Client;
use Psr\Http\Message\ResponseInterface;

class DataService {
    private Client $client;
    public function __construct(string $baseUrl) {
        $this->client = new Client(['base_uri' => rtrim($baseUrl, '/') . '/', 'timeout' => 5]);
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
