<?php
declare(strict_types=1);

use DI\Container;
use Slim\Factory\AppFactory;

require __DIR__ . '/../vendor/autoload.php';

$container = new Container();
AppFactory::setContainer($container);
$app = AppFactory::create();
$app->addRoutingMiddleware();
$app->addBodyParsingMiddleware();

$app->add(function ($request, $handler) use ($app) {
    if ($request->getUri()->getPath() === '/health') return $handler->handle($request);
    $expectedToken = (string) ($_ENV['DATA_API_TOKEN'] ?? 'replace-with-a-random-internal-token');
    $providedToken = $request->getHeaderLine('X-GymFlow-Internal-Token');
    if ($expectedToken === '' || !hash_equals($expectedToken, $providedToken)) {
        $response = $app->getResponseFactory()->createResponse(401);
        $response->getBody()->write(json_encode([
            'success' => false, 'message' => 'Acceso interno requerido', 'data' => null,
            'errors' => ['authorization' => 'Credencial de servicio inválida'], 'pagination' => null,
        ], JSON_UNESCAPED_UNICODE));
        return $response->withHeader('Content-Type', 'application/json; charset=utf-8');
    }
    return $handler->handle($request);
});

$container->set('eloquent', static function () {
    $capsule = new Illuminate\Database\Capsule\Manager();
    $capsule->addConnection([
        'driver' => 'mysql',
        'host' => $_ENV['DB_HOST'] ?? 'db',
        'port' => (int) ($_ENV['DB_PORT'] ?? 3306),
        'database' => $_ENV['DB_NAME'] ?? 'gymflow',
        'username' => $_ENV['DB_USER'] ?? 'gymflow',
        'password' => $_ENV['DB_PASSWORD'] ?? '',
        'charset' => 'utf8mb4',
        'collation' => 'utf8mb4_unicode_ci',
    ]);
    $capsule->setAsGlobal();
    $capsule->bootEloquent();
    return $capsule;
});

$container->get('eloquent');

require __DIR__ . '/../src/app/routes.php';
$GLOBALS['gymflow_app'] = $app;
$app->addErrorMiddleware(true, true, true);
$app->run();
