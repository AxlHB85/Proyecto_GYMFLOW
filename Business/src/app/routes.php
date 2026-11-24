<?php
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use Slim\Routing\RouteCollectorProxy;
use App\Services\DataService;
use Firebase\JWT\JWT;

$app->get('/health', function (Request $request, Response $response) {
    return businessJson($response, 200, true, 'GymFlow Business API activa');
});

$app->group('/api', function (RouteCollectorProxy $api) {
    $api->post('/auth/login', function (Request $request, Response $response) {
        $body = $request->getParsedBody();
        $dataService = $GLOBALS['gymflow_app']->getContainer()->get(DataService::class);
        $upstream = $dataService->post('api/auth/credentials', (array) $body);
        $payload = json_decode((string) $upstream->getBody(), true);
        if (($payload['success'] ?? false) !== true) {
            return businessJson($response, $upstream->getStatusCode(), false, $payload['message'] ?? 'Acceso denegado', null, $payload['errors'] ?? null);
        }
        $secret = $_ENV['JWT_SECRET'] ?? getenv('JWT_SECRET') ?: 'replace-with-a-random-secret-of-at-least-32-characters';
        $now = time();
        $token = JWT::encode([
            'iat' => $now, 'exp' => $now + 3600, 'sub' => (string) $payload['data']['id'],
            'username' => $payload['data']['username'], 'role' => $payload['data']['role'],
        ], $secret, 'HS256');
        return businessJson($response, 200, true, 'Inicio de sesión correcto', [
            'accessToken' => $token,
            'user' => $payload['data'],
        ]);
    });

    foreach (['members', 'trainers', 'plans', 'memberships', 'classes', 'payments', 'attendances', 'users'] as $resource) {
        $api->get("/{$resource}[/{id:[0-9]+}]", function (Request $request, Response $response, array $args) use ($resource) {
            $dataService = $GLOBALS['gymflow_app']->getContainer()->get(DataService::class);
            $path = 'api/' . $resource . (isset($args['id']) ? '/' . $args['id'] : '');
            $query = $request->getUri()->getQuery();
            if ($query !== '') $path .= '?' . $query;
            $upstream = $dataService->get($path);
            $payload = json_decode((string) $upstream->getBody(), true);
            return businessJson($response, $upstream->getStatusCode(), $payload['success'] ?? false,
                $payload['message'] ?? 'Resultado obtenido', $payload['data'] ?? null,
                $payload['errors'] ?? null, $payload['pagination'] ?? null);
        });
    }
    foreach (['members', 'trainers', 'plans', 'memberships', 'classes', 'payments', 'attendances', 'users'] as $resource) {
        $api->post("/{$resource}", function (Request $request, Response $response) use ($resource) {
            $upstream = $GLOBALS['gymflow_app']->getContainer()->get(DataService::class)
                ->post('api/' . $resource, (array) $request->getParsedBody());
            $payload = json_decode((string) $upstream->getBody(), true);
            return businessJson($response, $upstream->getStatusCode(), $payload['success'] ?? false,
                $payload['message'] ?? 'Registro procesado', $payload['data'] ?? null, $payload['errors'] ?? null);
        });
        $api->put("/{$resource}/{id:[0-9]+}", function (Request $request, Response $response, array $args) use ($resource) {
            $upstream = $GLOBALS['gymflow_app']->getContainer()->get(DataService::class)
                ->put('api/' . $resource . '/' . $args['id'], (array) $request->getParsedBody());
            $payload = json_decode((string) $upstream->getBody(), true);
            return businessJson($response, $upstream->getStatusCode(), $payload['success'] ?? false,
                $payload['message'] ?? 'Registro actualizado', $payload['data'] ?? null, $payload['errors'] ?? null);
        });
        $api->delete("/{$resource}/{id:[0-9]+}", function (Request $request, Response $response, array $args) use ($resource) {
            $upstream = $GLOBALS['gymflow_app']->getContainer()->get(DataService::class)
                ->delete('api/' . $resource . '/' . $args['id']);
            $payload = json_decode((string) $upstream->getBody(), true);
            return businessJson($response, $upstream->getStatusCode(), $payload['success'] ?? false,
                $payload['message'] ?? 'Registro eliminado', $payload['data'] ?? null, $payload['errors'] ?? null);
        });
    }

    $api->post('/reservations', function (Request $request, Response $response) {
        $body = $request->getParsedBody();
        $upstream = $GLOBALS['gymflow_app']->getContainer()->get(DataService::class)->post('api/reservations', (array) $body);
        $payload = json_decode((string) $upstream->getBody(), true);
        return businessJson($response, $upstream->getStatusCode(), $payload['success'] ?? false,
            $payload['message'] ?? 'Reserva procesada', $payload['data'] ?? null,
            $payload['errors'] ?? null);
    });

    $api->get('/reservations[/{id:[0-9]+}]', function (Request $request, Response $response, array $args) {
        $path = 'api/reservations' . (isset($args['id']) ? '/' . $args['id'] : '');
        $query = $request->getUri()->getQuery();
        if ($query !== '') $path .= '?' . $query;
        $upstream = $GLOBALS['gymflow_app']->getContainer()->get(DataService::class)->get($path);
        $payload = json_decode((string) $upstream->getBody(), true);
        return businessJson($response, $upstream->getStatusCode(), $payload['success'] ?? false,
            $payload['message'] ?? 'Reservas obtenidas', $payload['data'] ?? null,
            $payload['errors'] ?? null, $payload['pagination'] ?? null);
    });
    $api->put('/reservations/{id:[0-9]+}', function (Request $request, Response $response, array $args) {
        $upstream = $GLOBALS['gymflow_app']->getContainer()->get(DataService::class)
            ->put('api/reservations/' . $args['id'], (array) $request->getParsedBody());
        $payload = json_decode((string) $upstream->getBody(), true);
        return businessJson($response, $upstream->getStatusCode(), $payload['success'] ?? false,
            $payload['message'] ?? 'Reserva actualizada', $payload['data'] ?? null, $payload['errors'] ?? null);
    });

    foreach (['reservations', 'revenue', 'occupancy', 'memberships'] as $report) {
        $api->get("/reports/{$report}", function (Request $request, Response $response) use ($report) {
            $upstream = $GLOBALS['gymflow_app']->getContainer()->get(DataService::class)
                ->get('api/reports/' . $report);
            $payload = json_decode((string) $upstream->getBody(), true);
            return businessJson($response, $upstream->getStatusCode(), $payload['success'] ?? false,
                $payload['message'] ?? 'Reporte obtenido', $payload['data'] ?? null);
        });
    }
});

function businessJson(Response $response, int $status, bool $success, string $message,
                       mixed $data = null, mixed $errors = null, mixed $pagination = null): Response {
    $payload = compact('success', 'message', 'data', 'errors', 'pagination');
    $response->getBody()->write(json_encode($payload, JSON_UNESCAPED_UNICODE));
    return $response->withHeader('Content-Type', 'application/json; charset=utf-8')->withStatus($status);
}
