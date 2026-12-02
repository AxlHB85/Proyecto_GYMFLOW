<?php
declare(strict_types=1);

namespace Tests;

use App\Services\DataService;
use GuzzleHttp\Handler\MockHandler;
use GuzzleHttp\HandlerStack;
use GuzzleHttp\Middleware;
use GuzzleHttp\Psr7\Response;
use PHPUnit\Framework\TestCase;

final class DataServiceTest extends TestCase
{
    private array $history = [];
    private ?string $originalToken = null;

    protected function setUp(): void
    {
        $this->originalToken = $_ENV['DATA_API_TOKEN'] ?? null;
        $_ENV['DATA_API_TOKEN'] = 'unit-test-token';
    }

    protected function tearDown(): void
    {
        if ($this->originalToken === null) {
            unset($_ENV['DATA_API_TOKEN']);
            return;
        }
        $_ENV['DATA_API_TOKEN'] = $this->originalToken;
    }

    public function testGetForwardsPathAndInternalToken(): void
    {
        $service = $this->serviceWith([new Response(200)]);

        $response = $service->get('api/plans');

        self::assertSame(200, $response->getStatusCode());
        self::assertSame('GET', $this->history[0]['request']->getMethod());
        self::assertSame('/api/plans', $this->history[0]['request']->getUri()->getPath());
        self::assertSame('unit-test-token', $this->history[0]['request']->getHeaderLine('X-GymFlow-Internal-Token'));
    }

    public function testPostSendsJsonBody(): void
    {
        $service = $this->serviceWith([new Response(201)]);

        $response = $service->post('api/accounts', ['username' => 'demo']);

        self::assertSame(201, $response->getStatusCode());
        self::assertSame('POST', $this->history[0]['request']->getMethod());
        self::assertSame(['username' => 'demo'], json_decode((string) $this->history[0]['request']->getBody(), true));
    }

    public function testPutSendsJsonBody(): void
    {
        $service = $this->serviceWith([new Response(200)]);

        $response = $service->put('api/users/4', ['active' => false]);

        self::assertSame(200, $response->getStatusCode());
        self::assertSame('PUT', $this->history[0]['request']->getMethod());
        self::assertSame(['active' => false], json_decode((string) $this->history[0]['request']->getBody(), true));
    }

    public function testDeleteReturnsClientErrorWithoutThrowing(): void
    {
        $service = $this->serviceWith([new Response(404)]);

        $response = $service->delete('api/classes/999');

        self::assertSame(404, $response->getStatusCode());
        self::assertSame('DELETE', $this->history[0]['request']->getMethod());
    }

    private function serviceWith(array $responses): DataService
    {
        $stack = HandlerStack::create(new MockHandler($responses));
        $stack->push(Middleware::history($this->history));

        return new DataService('https://data.test/', $stack);
    }
}
