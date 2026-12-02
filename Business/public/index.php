<?php
declare(strict_types=1);

use DI\Container;
use Slim\Factory\AppFactory;

require __DIR__ . '/../vendor/autoload.php';

$container = new Container();
$container->set(App\Services\DataService::class, static fn() =>
    new App\Services\DataService($_ENV['DATA_API_URL'] ?? 'http://webdatos')
);
AppFactory::setContainer($container);
$app = AppFactory::create();
$app->addRoutingMiddleware();
$app->addBodyParsingMiddleware();

$app->add(function ($request, $handler) use ($app) {
    $path = $request->getUri()->getPath();
    $publicCatalogRead = $request->getMethod() === 'GET'
        && in_array($path, ['/api/plans', '/api/classes'], true);
    if ($path === '/health' || str_starts_with($path, '/api/auth/login') || $publicCatalogRead) {
        return $handler->handle($request);
    }
    $authorization = $request->getHeaderLine('Authorization');
    if (!preg_match('/^Bearer\s+(.+)$/i', $authorization, $matches)) {
        $response = $app->getResponseFactory()->createResponse(401);
        $response->getBody()->write(json_encode(['success' => false, 'message' => 'Token requerido', 'data' => null, 'errors' => ['authorization' => 'Bearer token requerido'], 'pagination' => null], JSON_UNESCAPED_UNICODE));
        return $response->withHeader('Content-Type', 'application/json; charset=utf-8');
    }
    try {
        $claims = \Firebase\JWT\JWT::decode($matches[1], new \Firebase\JWT\Key($_ENV['JWT_SECRET'] ?? 'replace-with-a-random-secret-of-at-least-32-characters', 'HS256'));
    } catch (Throwable $exception) {
        $response = $app->getResponseFactory()->createResponse(401);
        $response->getBody()->write(json_encode(['success' => false, 'message' => 'Token inválido', 'data' => null, 'errors' => ['authorization' => 'El token expiró o no es válido'], 'pagination' => null], JSON_UNESCAPED_UNICODE));
        return $response->withHeader('Content-Type', 'application/json; charset=utf-8');
    }
    $userId = (int) ($claims->sub ?? 0);
    if ($userId < 1) {
        $response = $app->getResponseFactory()->createResponse(401);
        $response->getBody()->write(json_encode(['success' => false, 'message' => 'Token inválido', 'data' => null, 'errors' => ['authorization' => 'Identidad de usuario no válida'], 'pagination' => null], JSON_UNESCAPED_UNICODE));
        return $response->withHeader('Content-Type', 'application/json; charset=utf-8');
    }
    $dataService = $app->getContainer()->get(App\Services\DataService::class);
    $authorization = $dataService->get('api/auth/authorize?user_id=' . $userId);
    $authorizationPayload = json_decode((string) $authorization->getBody(), true);
    if ($authorization->getStatusCode() !== 200 || ($authorizationPayload['success'] ?? false) !== true) {
        $response = $app->getResponseFactory()->createResponse(401);
        $response->getBody()->write(json_encode(['success' => false, 'message' => 'La sesión ya no está activa', 'data' => null, 'errors' => ['authorization' => 'Inicia sesión nuevamente'], 'pagination' => null], JSON_UNESCAPED_UNICODE));
        return $response->withHeader('Content-Type', 'application/json; charset=utf-8');
    }
    return $handler->handle($request
        ->withAttribute('user_id', $userId)
        ->withAttribute('user_role', (string) $authorizationPayload['data']['role']));
});

$app->add(function ($request, $handler) use ($app) {
    $allowed = array_map('trim', explode(',', $_ENV['CORS_ALLOWED_ORIGINS'] ?? 'http://localhost:4200,http://localhost'));
    $origin = $request->getHeaderLine('Origin');
    if ($request->getMethod() === 'OPTIONS') {
        $response = $app->getResponseFactory()->createResponse(204);
    } else {
        $response = $handler->handle($request);
    }
    if ($origin !== '' && in_array($origin, $allowed, true)) {
        $response = $response
            ->withHeader('Access-Control-Allow-Origin', $origin)
            ->withHeader('Access-Control-Allow-Headers', 'Accept, Authorization, Content-Type')
            ->withHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
            ->withHeader('Vary', 'Origin');
    }
    return $response;
});

require __DIR__ . '/../src/app/routes.php';
$GLOBALS['gymflow_app'] = $app;
$app->addErrorMiddleware(true, true, true);
$app->run();
