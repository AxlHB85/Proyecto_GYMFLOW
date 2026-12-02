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

    foreach (['members', 'trainers', 'plans', 'memberships', 'facility_access_options', 'classes', 'payments', 'attendances', 'users'] as $resource) {
        $api->get("/{$resource}[/{id:[0-9]+}]", function (Request $request, Response $response, array $args) use ($resource) {
            $restricted = ['members', 'memberships', 'facility_access_options', 'payments', 'attendances', 'users'];
            if (in_array($resource, $restricted, true) && !roleAllowed($request, ['Admin', 'admin'])) {
                return forbidden($response);
            }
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
    foreach (['members', 'trainers', 'plans', 'memberships', 'facility_access_options', 'classes', 'payments', 'attendances', 'users'] as $resource) {
        $api->post("/{$resource}", function (Request $request, Response $response) use ($resource) {
            if (!roleAllowed($request, ['Admin', 'admin'])) return forbidden($response);
            $upstream = $GLOBALS['gymflow_app']->getContainer()->get(DataService::class)
                ->post('api/' . $resource, (array) $request->getParsedBody());
            $payload = json_decode((string) $upstream->getBody(), true);
            return businessJson($response, $upstream->getStatusCode(), $payload['success'] ?? false,
                $payload['message'] ?? 'Registro procesado', $payload['data'] ?? null, $payload['errors'] ?? null);
        });
        $api->put("/{$resource}/{id:[0-9]+}", function (Request $request, Response $response, array $args) use ($resource) {
            if (!roleAllowed($request, ['Admin', 'admin'])) return forbidden($response);
            $upstream = $GLOBALS['gymflow_app']->getContainer()->get(DataService::class)
                ->put('api/' . $resource . '/' . $args['id'], (array) $request->getParsedBody());
            $payload = json_decode((string) $upstream->getBody(), true);
            return businessJson($response, $upstream->getStatusCode(), $payload['success'] ?? false,
                $payload['message'] ?? 'Registro actualizado', $payload['data'] ?? null, $payload['errors'] ?? null);
        });
        $api->delete("/{$resource}/{id:[0-9]+}", function (Request $request, Response $response, array $args) use ($resource) {
            if (!roleAllowed($request, ['Admin', 'admin'])) return forbidden($response);
            $upstream = $GLOBALS['gymflow_app']->getContainer()->get(DataService::class)
                ->delete('api/' . $resource . '/' . $args['id']);
            $payload = json_decode((string) $upstream->getBody(), true);
            return businessJson($response, $upstream->getStatusCode(), $payload['success'] ?? false,
                $payload['message'] ?? 'Registro eliminado', $payload['data'] ?? null, $payload['errors'] ?? null);
        });
    }

    $api->post('/reservations', function (Request $request, Response $response) {
        if (!roleAllowed($request, ['Admin', 'admin', 'Member', 'member'])) return forbidden($response);
        $body = $request->getParsedBody();
        $upstream = $GLOBALS['gymflow_app']->getContainer()->get(DataService::class)->post('api/reservations', (array) $body);
        $payload = json_decode((string) $upstream->getBody(), true);
        return businessJson($response, $upstream->getStatusCode(), $payload['success'] ?? false,
            $payload['message'] ?? 'Reserva procesada', $payload['data'] ?? null,
            $payload['errors'] ?? null);
    });

    $api->get('/reservations[/{id:[0-9]+}]', function (Request $request, Response $response, array $args) {
        if (!roleAllowed($request, ['Admin', 'admin', 'Member', 'member', 'Coach', 'coach'])) return forbidden($response);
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
        if (!roleAllowed($request, ['Admin', 'admin'])) return forbidden($response);
        $upstream = $GLOBALS['gymflow_app']->getContainer()->get(DataService::class)
            ->put('api/reservations/' . $args['id'], (array) $request->getParsedBody());
        $payload = json_decode((string) $upstream->getBody(), true);
        return businessJson($response, $upstream->getStatusCode(), $payload['success'] ?? false,
            $payload['message'] ?? 'Reserva actualizada', $payload['data'] ?? null, $payload['errors'] ?? null);
    });

    foreach (['reservations', 'revenue', 'occupancy', 'memberships', 'payments'] as $report) {
        $api->get("/reports/{$report}", function (Request $request, Response $response) use ($report) {
            if (!roleAllowed($request, ['Admin', 'admin'])) return forbidden($response);
            $upstream = $GLOBALS['gymflow_app']->getContainer()->get(DataService::class)
                ->get('api/reports/' . $report);
            $payload = json_decode((string) $upstream->getBody(), true);
            return businessJson($response, $upstream->getStatusCode(), $payload['success'] ?? false,
                $payload['message'] ?? 'Reporte obtenido', $payload['data'] ?? null);
        });
    }

    $api->post('/accounts', function (Request $request, Response $response) {
        if (!roleAllowed($request, ['Admin', 'admin'])) return forbidden($response);
        $upstream = $GLOBALS['gymflow_app']->getContainer()->get(DataService::class)
            ->post('api/accounts', (array) $request->getParsedBody());
        $payload = json_decode((string) $upstream->getBody(), true);
        return businessJson($response, $upstream->getStatusCode(), $payload['success'] ?? false,
            $payload['message'] ?? 'Cuenta procesada', $payload['data'] ?? null, $payload['errors'] ?? null);
    });

    $api->post('/memberships/renew', function (Request $request, Response $response) {
        if (!roleAllowed($request, ['Admin', 'admin'])) return forbidden($response);
        $upstream = $GLOBALS['gymflow_app']->getContainer()->get(DataService::class)
            ->post('api/memberships/renew', (array) $request->getParsedBody());
        $payload = json_decode((string) $upstream->getBody(), true);
        return businessJson($response, $upstream->getStatusCode(), $payload['success'] ?? false,
            $payload['message'] ?? 'Membresía renovada', $payload['data'] ?? null, $payload['errors'] ?? null);
    });

    $api->put('/users/{id:[0-9]+}/role', function (Request $request, Response $response, array $args) {
        if (!roleAllowed($request, ['Admin', 'admin'])) return forbidden($response);
        if ((int) $args['id'] === (int) $request->getAttribute('user_id')) {
            return businessJson($response, 409, false, 'No puedes cambiar el rol de tu propia cuenta', null,
                ['role' => 'Solicita a otro administrador que actualice tu rol']);
        }
        $upstream = $GLOBALS['gymflow_app']->getContainer()->get(DataService::class)
            ->put('api/users/' . $args['id'] . '/role', (array) $request->getParsedBody());
        $payload = json_decode((string) $upstream->getBody(), true);
        return businessJson($response, $upstream->getStatusCode(), $payload['success'] ?? false,
            $payload['message'] ?? 'Rol actualizado', $payload['data'] ?? null, $payload['errors'] ?? null);
    });
    $api->put('/users/{id:[0-9]+}/active', function (Request $request, Response $response, array $args) {
        if (!roleAllowed($request, ['Admin', 'admin'])) return forbidden($response);
        if ((int) $args['id'] === (int) $request->getAttribute('user_id')) {
            return businessJson($response, 409, false, 'No puedes desactivar tu propia cuenta', null,
                ['active' => 'Solicita a otro administrador que actualice tu cuenta']);
        }
        $upstream = $GLOBALS['gymflow_app']->getContainer()->get(DataService::class)
            ->put('api/users/' . $args['id'] . '/active', (array) $request->getParsedBody());
        $payload = json_decode((string) $upstream->getBody(), true);
        return businessJson($response, $upstream->getStatusCode(), $payload['success'] ?? false,
            $payload['message'] ?? 'Estado de cuenta actualizado', $payload['data'] ?? null, $payload['errors'] ?? null);
    });

    $api->get('/admin/users/search', function (Request $request, Response $response) {
        if (!roleAllowed($request, ['Admin', 'admin'])) return forbidden($response);
        $query = http_build_query(['q' => $request->getQueryParams()['q'] ?? '']);
        $upstream = $GLOBALS['gymflow_app']->getContainer()->get(DataService::class)
            ->get('api/admin/users/search?' . $query);
        $payload = json_decode((string) $upstream->getBody(), true);
        return businessJson($response, $upstream->getStatusCode(), $payload['success'] ?? false,
            $payload['message'] ?? 'Cuentas obtenidas', $payload['data'] ?? null, $payload['errors'] ?? null);
    });

    $api->get('/admin/trainers/{id:[0-9]+}/clients', function (Request $request, Response $response, array $args) {
        if (!roleAllowed($request, ['Admin', 'admin'])) return forbidden($response);
        $upstream = $GLOBALS['gymflow_app']->getContainer()->get(DataService::class)
            ->get('api/admin/trainers/' . $args['id'] . '/clients');
        $payload = json_decode((string) $upstream->getBody(), true);
        return businessJson($response, $upstream->getStatusCode(), $payload['success'] ?? false,
            $payload['message'] ?? 'Socios del entrenador', $payload['data'] ?? null, $payload['errors'] ?? null);
    });
    $api->delete('/admin/trainers/{trainerId:[0-9]+}/clients/{memberId:[0-9]+}', function (Request $request, Response $response, array $args) {
        if (!roleAllowed($request, ['Admin', 'admin'])) return forbidden($response);
        $upstream = $GLOBALS['gymflow_app']->getContainer()->get(DataService::class)
            ->delete('api/admin/trainers/' . $args['trainerId'] . '/clients/' . $args['memberId']);
        $payload = json_decode((string) $upstream->getBody(), true);
        return businessJson($response, $upstream->getStatusCode(), $payload['success'] ?? false,
            $payload['message'] ?? 'Socio retirado del entrenador', $payload['data'] ?? null, $payload['errors'] ?? null);
    });

    $api->get('/members/search', function (Request $request, Response $response) {
        if (!roleAllowed($request, ['Admin', 'admin'])) return forbidden($response);
        $query = $request->getUri()->getQuery();
        $upstream = $GLOBALS['gymflow_app']->getContainer()->get(DataService::class)->get('api/members/search?' . $query);
        $payload = json_decode((string) $upstream->getBody(), true);
        return businessJson($response, $upstream->getStatusCode(), $payload['success'] ?? false,
            $payload['message'] ?? 'Búsqueda completada', $payload['data'] ?? null, $payload['errors'] ?? null);
    });

    $api->get('/trainer/clients', function (Request $request, Response $response) {
        if (!roleAllowed($request, ['Coach', 'coach'])) return forbidden($response);
        $query = http_build_query(['user_id' => $request->getAttribute('user_id')]);
        $upstream = $GLOBALS['gymflow_app']->getContainer()->get(DataService::class)->get('api/trainer/clients?' . $query);
        $payload = json_decode((string) $upstream->getBody(), true);
        return businessJson($response, $upstream->getStatusCode(), $payload['success'] ?? false,
            $payload['message'] ?? 'Clientes obtenidos', $payload['data'] ?? null, $payload['errors'] ?? null);
    });
    $api->post('/trainer/clients', function (Request $request, Response $response) {
        if (!roleAllowed($request, ['Coach', 'coach'])) return forbidden($response);
        $body = (array) $request->getParsedBody();
        $body['user_id'] = $request->getAttribute('user_id');
        $upstream = $GLOBALS['gymflow_app']->getContainer()->get(DataService::class)->post('api/trainer/clients', $body);
        $payload = json_decode((string) $upstream->getBody(), true);
        return businessJson($response, $upstream->getStatusCode(), $payload['success'] ?? false,
            $payload['message'] ?? 'Cliente asignado', $payload['data'] ?? null, $payload['errors'] ?? null);
    });
    $api->get('/trainer/clients/{id:[0-9]+}/measurements', function (Request $request, Response $response, array $args) {
        if (!roleAllowed($request, ['Coach', 'coach'])) return forbidden($response);
        $query = http_build_query(['user_id' => $request->getAttribute('user_id')]);
        $path = 'api/trainer/clients/' . $args['id'] . '/measurements?' . $query;
        $upstream = $GLOBALS['gymflow_app']->getContainer()->get(DataService::class)->get($path);
        $payload = json_decode((string) $upstream->getBody(), true);
        return businessJson($response, $upstream->getStatusCode(), $payload['success'] ?? false,
            $payload['message'] ?? 'Mediciones obtenidas', $payload['data'] ?? null, $payload['errors'] ?? null);
    });
    $api->get('/trainer/clients/{id:[0-9]+}/conditions', function (Request $request, Response $response, array $args) {
        if (!roleAllowed($request, ['Coach', 'coach'])) return forbidden($response);
        $query = http_build_query(['user_id' => $request->getAttribute('user_id')]);
        $path = 'api/trainer/clients/' . $args['id'] . '/conditions?' . $query;
        $upstream = $GLOBALS['gymflow_app']->getContainer()->get(DataService::class)->get($path);
        $payload = json_decode((string) $upstream->getBody(), true);
        return businessJson($response, $upstream->getStatusCode(), $payload['success'] ?? false,
            $payload['message'] ?? 'Afectaciones obtenidas', $payload['data'] ?? null, $payload['errors'] ?? null);
    });
    $api->post('/trainer/clients/{id:[0-9]+}/conditions', function (Request $request, Response $response, array $args) {
        if (!roleAllowed($request, ['Coach', 'coach'])) return forbidden($response);
        $body = (array) $request->getParsedBody();
        $body['user_id'] = $request->getAttribute('user_id');
        $upstream = $GLOBALS['gymflow_app']->getContainer()->get(DataService::class)
            ->post('api/trainer/clients/' . $args['id'] . '/conditions', $body);
        $payload = json_decode((string) $upstream->getBody(), true);
        return businessJson($response, $upstream->getStatusCode(), $payload['success'] ?? false,
            $payload['message'] ?? 'Afectación registrada', $payload['data'] ?? null, $payload['errors'] ?? null);
    });
    $api->get('/trainer/member-search', function (Request $request, Response $response) {
        if (!roleAllowed($request, ['Coach', 'coach'])) return forbidden($response);
        $query = $request->getQueryParams();
        $path = 'api/trainer/member-search?' . http_build_query([
            'user_id' => $request->getAttribute('user_id'),
            'q' => $query['q'] ?? '',
        ]);
        $upstream = $GLOBALS['gymflow_app']->getContainer()->get(DataService::class)->get($path);
        $payload = json_decode((string) $upstream->getBody(), true);
        return businessJson($response, $upstream->getStatusCode(), $payload['success'] ?? false,
            $payload['message'] ?? 'Búsqueda completada', $payload['data'] ?? null, $payload['errors'] ?? null);
    });
    $api->get('/trainer/assignments', function (Request $request, Response $response) {
        if (!roleAllowed($request, ['Coach', 'coach'])) return forbidden($response);
        $query = http_build_query(['user_id' => $request->getAttribute('user_id'), 'date' => $request->getQueryParams()['date'] ?? date('Y-m-d')]);
        $upstream = $GLOBALS['gymflow_app']->getContainer()->get(DataService::class)->get('api/trainer/assignments?' . $query);
        $payload = json_decode((string) $upstream->getBody(), true);
        return businessJson($response, $upstream->getStatusCode(), $payload['success'] ?? false,
            $payload['message'] ?? 'Asignaciones obtenidas', $payload['data'] ?? null, $payload['errors'] ?? null);
    });
    $api->post('/trainer/assignments', function (Request $request, Response $response) {
        if (!roleAllowed($request, ['Coach', 'coach'])) return forbidden($response);
        $body = (array) $request->getParsedBody();
        $body['user_id'] = $request->getAttribute('user_id');
        $upstream = $GLOBALS['gymflow_app']->getContainer()->get(DataService::class)->post('api/trainer/assignments', $body);
        $payload = json_decode((string) $upstream->getBody(), true);
        return businessJson($response, $upstream->getStatusCode(), $payload['success'] ?? false,
            $payload['message'] ?? 'Asignación guardada', $payload['data'] ?? null, $payload['errors'] ?? null);
    });
    $api->put('/trainer/assignments/{id:[0-9]+}', function (Request $request, Response $response, array $args) {
        if (!roleAllowed($request, ['Coach', 'coach'])) return forbidden($response);
        $body = (array) $request->getParsedBody();
        $body['user_id'] = $request->getAttribute('user_id');
        $upstream = $GLOBALS['gymflow_app']->getContainer()->get(DataService::class)
            ->put('api/trainer/assignments/' . $args['id'], $body);
        $payload = json_decode((string) $upstream->getBody(), true);
        return businessJson($response, $upstream->getStatusCode(), $payload['success'] ?? false,
            $payload['message'] ?? 'Asignación actualizada', $payload['data'] ?? null, $payload['errors'] ?? null);
    });
    $api->delete('/trainer/assignments/{id:[0-9]+}', function (Request $request, Response $response, array $args) {
        if (!roleAllowed($request, ['Coach', 'coach'])) return forbidden($response);
        $query = http_build_query(['user_id' => $request->getAttribute('user_id')]);
        $upstream = $GLOBALS['gymflow_app']->getContainer()->get(DataService::class)
            ->delete('api/trainer/assignments/' . $args['id'] . '?' . $query);
        $payload = json_decode((string) $upstream->getBody(), true);
        return businessJson($response, $upstream->getStatusCode(), $payload['success'] ?? false,
            $payload['message'] ?? 'Asignación eliminada', $payload['data'] ?? null, $payload['errors'] ?? null);
    });
    $api->delete('/trainer/clients/{id:[0-9]+}', function (Request $request, Response $response, array $args) {
        if (!roleAllowed($request, ['Coach', 'coach'])) return forbidden($response);
        $query = http_build_query(['user_id' => $request->getAttribute('user_id')]);
        $upstream = $GLOBALS['gymflow_app']->getContainer()->get(DataService::class)
            ->delete('api/trainer/clients/' . $args['id'] . '?' . $query);
        $payload = json_decode((string) $upstream->getBody(), true);
        return businessJson($response, $upstream->getStatusCode(), $payload['success'] ?? false,
            $payload['message'] ?? 'Socio retirado', $payload['data'] ?? null, $payload['errors'] ?? null);
    });

    $api->get('/me/overview', function (Request $request, Response $response) {
        if (!roleAllowed($request, ['Member', 'member'])) return forbidden($response);
        $query = http_build_query(['user_id' => $request->getAttribute('user_id')]);
        $upstream = $GLOBALS['gymflow_app']->getContainer()->get(DataService::class)->get('api/me/overview?' . $query);
        $payload = json_decode((string) $upstream->getBody(), true);
        return businessJson($response, $upstream->getStatusCode(), $payload['success'] ?? false,
            $payload['message'] ?? 'Resumen obtenido', $payload['data'] ?? null, $payload['errors'] ?? null);
    });
    $api->get('/me/assignments', function (Request $request, Response $response) {
        if (!roleAllowed($request, ['Member', 'member'])) return forbidden($response);
        $query = http_build_query([
            'user_id' => $request->getAttribute('user_id'),
            'date' => $request->getQueryParams()['date'] ?? date('Y-m-d'),
        ]);
        $upstream = $GLOBALS['gymflow_app']->getContainer()->get(DataService::class)
            ->get('api/me/assignments?' . $query);
        $payload = json_decode((string) $upstream->getBody(), true);
        return businessJson($response, $upstream->getStatusCode(), $payload['success'] ?? false,
            $payload['message'] ?? 'Rutinas y alimentación obtenidas', $payload['data'] ?? null, $payload['errors'] ?? null);
    });
    $api->get('/me/measurements', function (Request $request, Response $response) {
        if (!roleAllowed($request, ['Member', 'member'])) return forbidden($response);
        $query = http_build_query(['user_id' => $request->getAttribute('user_id')]);
        $upstream = $GLOBALS['gymflow_app']->getContainer()->get(DataService::class)->get('api/me/measurements?' . $query);
        $payload = json_decode((string) $upstream->getBody(), true);
        return businessJson($response, $upstream->getStatusCode(), $payload['success'] ?? false,
            $payload['message'] ?? 'Mediciones obtenidas', $payload['data'] ?? null, $payload['errors'] ?? null);
    });
    $api->post('/me/measurements', function (Request $request, Response $response) {
        if (!roleAllowed($request, ['Member', 'member'])) return forbidden($response);
        $body = (array) $request->getParsedBody();
        $body['user_id'] = $request->getAttribute('user_id');
        $upstream = $GLOBALS['gymflow_app']->getContainer()->get(DataService::class)->post('api/me/measurements', $body);
        $payload = json_decode((string) $upstream->getBody(), true);
        return businessJson($response, $upstream->getStatusCode(), $payload['success'] ?? false,
            $payload['message'] ?? 'Medición guardada', $payload['data'] ?? null, $payload['errors'] ?? null);
    });
    $api->post('/me/assignments/{id:[0-9]+}/review', function (Request $request, Response $response, array $args) {
        if (!roleAllowed($request, ['Member', 'member'])) return forbidden($response);
        $body = (array) $request->getParsedBody();
        $body['user_id'] = $request->getAttribute('user_id');
        $upstream = $GLOBALS['gymflow_app']->getContainer()->get(DataService::class)
            ->post('api/me/assignments/' . $args['id'] . '/review', $body);
        $payload = json_decode((string) $upstream->getBody(), true);
        return businessJson($response, $upstream->getStatusCode(), $payload['success'] ?? false,
            $payload['message'] ?? 'Respuesta guardada', $payload['data'] ?? null, $payload['errors'] ?? null);
    });
    $api->get('/me/trainers/available', function (Request $request, Response $response) {
        if (!roleAllowed($request, ['Member', 'member'])) return forbidden($response);
        $query = http_build_query(['user_id' => $request->getAttribute('user_id')]);
        $upstream = $GLOBALS['gymflow_app']->getContainer()->get(DataService::class)
            ->get('api/me/trainers/available?' . $query);
        $payload = json_decode((string) $upstream->getBody(), true);
        return businessJson($response, $upstream->getStatusCode(), $payload['success'] ?? false,
            $payload['message'] ?? 'Entrenadores disponibles', $payload['data'] ?? null, $payload['errors'] ?? null);
    });
    $api->post('/me/trainers/{id:[0-9]+}/assign', function (Request $request, Response $response, array $args) {
        if (!roleAllowed($request, ['Member', 'member'])) return forbidden($response);
        $body = ['user_id' => $request->getAttribute('user_id')];
        $upstream = $GLOBALS['gymflow_app']->getContainer()->get(DataService::class)
            ->post('api/me/trainers/' . $args['id'] . '/assign', $body);
        $payload = json_decode((string) $upstream->getBody(), true);
        return businessJson($response, $upstream->getStatusCode(), $payload['success'] ?? false,
            $payload['message'] ?? 'Entrenador asignado', $payload['data'] ?? null, $payload['errors'] ?? null);
    });
    $api->delete('/me/trainers/{id:[0-9]+}', function (Request $request, Response $response, array $args) {
        if (!roleAllowed($request, ['Member', 'member'])) return forbidden($response);
        $query = http_build_query(['user_id' => $request->getAttribute('user_id')]);
        $upstream = $GLOBALS['gymflow_app']->getContainer()->get(DataService::class)
            ->delete('api/me/trainers/' . $args['id'] . '?' . $query);
        $payload = json_decode((string) $upstream->getBody(), true);
        return businessJson($response, $upstream->getStatusCode(), $payload['success'] ?? false,
            $payload['message'] ?? 'Entrenador retirado', $payload['data'] ?? null, $payload['errors'] ?? null);
    });
});

function roleAllowed(Request $request, array $allowed): bool {
    return in_array((string) $request->getAttribute('user_role'), $allowed, true);
}

function forbidden(Response $response): Response {
    return businessJson($response, 403, false, 'No tienes permiso para realizar esta acción', null,
        ['authorization' => 'Acceso restringido según el rol']);
}

function businessJson(Response $response, int $status, bool $success, string $message,
                       mixed $data = null, mixed $errors = null, mixed $pagination = null): Response {
    $payload = compact('success', 'message', 'data', 'errors', 'pagination');
    $response->getBody()->write(json_encode($payload, JSON_UNESCAPED_UNICODE));
    return $response->withHeader('Content-Type', 'application/json; charset=utf-8')->withStatus($status);
}
