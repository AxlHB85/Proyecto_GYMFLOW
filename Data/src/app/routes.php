<?php
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use Slim\Routing\RouteCollectorProxy;

$app->get('/health', function (Request $request, Response $response) {
    $payload = ['success' => true, 'message' => 'GymFlow Data API activa', 'data' => null, 'errors' => null, 'pagination' => null];
    $response->getBody()->write(json_encode($payload, JSON_UNESCAPED_UNICODE));
    return $response->withHeader('Content-Type', 'application/json');
});

$app->group('/api', function (RouteCollectorProxy $api) {
    foreach (['members', 'trainers', 'plans', 'memberships', 'classes', 'payments', 'attendances', 'users'] as $resource) {
        $api->get("/{$resource}", function (Request $request, Response $response) use ($resource) {
            $query = $request->getQueryParams();
            $page = max(1, (int) ($query['page'] ?? 1));
            $pageSize = min(100, max(1, (int) ($query['pageSize'] ?? 10)));
            $total = Illuminate\Database\Capsule\Manager::table($resource)->count();
            $data = Illuminate\Database\Capsule\Manager::table($resource)
                ->offset(($page - 1) * $pageSize)->limit($pageSize)->get();
            return jsonResponse($response, 200, true, 'Lista obtenida', $data, null, [
                'page' => $page, 'pageSize' => $pageSize, 'total' => $total,
                'totalPages' => (int) ceil($total / $pageSize),
            ]);
        });
        $api->get("/{$resource}/{id:[0-9]+}", function (Request $request, Response $response, array $args) use ($resource) {
            $row = Illuminate\Database\Capsule\Manager::table($resource)->where('id', $args['id'])->first();
            return $row
                ? jsonResponse($response, 200, true, 'Registro obtenido', $row)
                : jsonResponse($response, 404, false, 'Registro no encontrado', null, ['resource' => 'No existe']);
        });
        $api->post("/{$resource}", function (Request $request, Response $response) use ($resource) {
            $body = $request->getParsedBody();
            $body = is_array($body) ? $body : [];
            unset($body['id'], $body['created_at']);
            try {
                $id = Illuminate\Database\Capsule\Manager::table($resource)->insertGetId($body);
                $row = Illuminate\Database\Capsule\Manager::table($resource)->where('id', $id)->first();
                return jsonResponse($response, 201, true, 'Registro creado', $row);
            } catch (Throwable $e) {
                return jsonResponse($response, 422, false, 'Datos inválidos', null, ['record' => 'No fue posible crear el registro']);
            }
        });
        $api->put("/{$resource}/{id:[0-9]+}", function (Request $request, Response $response, array $args) use ($resource) {
            $body = $request->getParsedBody();
            $body = is_array($body) ? $body : [];
            unset($body['id'], $body['created_at']);
            $updated = Illuminate\Database\Capsule\Manager::table($resource)->where('id', $args['id'])->update($body);
            if (!$updated) return jsonResponse($response, 404, false, 'Registro no encontrado', null, ['resource' => 'No existe']);
            $row = Illuminate\Database\Capsule\Manager::table($resource)->where('id', $args['id'])->first();
            return jsonResponse($response, 200, true, 'Registro actualizado', $row);
        });
        $api->delete("/{$resource}/{id:[0-9]+}", function (Request $request, Response $response, array $args) use ($resource) {
            $deleted = Illuminate\Database\Capsule\Manager::table($resource)->where('id', $args['id'])->delete();
            return $deleted
                ? jsonResponse($response, 200, true, 'Registro eliminado', null)
                : jsonResponse($response, 404, false, 'Registro no encontrado', null, ['resource' => 'No existe']);
        });
    }

    $api->post('/auth/credentials', function (Request $request, Response $response) {
        $body = $request->getParsedBody();
        $username = trim((string) ($body['username'] ?? ''));
        $password = (string) ($body['password'] ?? '');
        $user = Illuminate\Database\Capsule\Manager::table('users')
            ->join('roles', 'roles.id', '=', 'users.role_id')
            ->select('users.*', 'roles.name as role')
            ->where('username', $username)->where('active', true)->first();
        if (!$user || !password_verify($password, (string) $user->password_hash)) {
            return jsonResponse($response, 401, false, 'Credenciales inválidas', null, ['credentials' => 'Usuario o contraseña incorrectos']);
        }
        return jsonResponse($response, 200, true, 'Credenciales válidas', [
            'id' => $user->id, 'username' => $user->username, 'role' => $user->role,
        ]);
    });

    $api->get('/reports/reservations', function (Request $request, Response $response) {
        $rows = Illuminate\Database\Capsule\Manager::table('reservations')
            ->join('classes', 'classes.id', '=', 'reservations.class_id')
            ->select('classes.name as class_name', 'classes.starts_at as reservation_date', 'reservations.reservation_status as status')
            ->get();
        return jsonResponse($response, 200, true, 'Reporte de reservas', $rows);
    });
    $api->get('/reports/revenue', function (Request $request, Response $response) {
        $rows = Illuminate\Database\Capsule\Manager::table('payments')
            ->selectRaw('DATE(paid_at) as payment_date, SUM(amount) as total')
            ->groupByRaw('DATE(paid_at)')->get();
        return jsonResponse($response, 200, true, 'Reporte de ingresos', $rows);
    });
    $api->get('/reports/occupancy', function (Request $request, Response $response) {
        $rows = Illuminate\Database\Capsule\Manager::table('classes')
            ->select('id', 'name', 'capacity', 'booked_count')
            ->selectRaw('CASE WHEN capacity = 0 THEN 0 ELSE ROUND(booked_count * 100 / capacity, 2) END AS occupancy_percent')
            ->get();
        return jsonResponse($response, 200, true, 'Reporte de ocupación', $rows);
    });
    $api->get('/reports/memberships', function (Request $request, Response $response) {
        $rows = Illuminate\Database\Capsule\Manager::table('memberships')
            ->select('status')
            ->selectRaw('COUNT(*) AS total')
            ->groupBy('status')
            ->get();
        return jsonResponse($response, 200, true, 'Reporte de membresías', $rows);
    });

    $api->post('/reservations', function (Request $request, Response $response) {
        $body = $request->getParsedBody();
        $memberId = (int) ($body['member_id'] ?? 0);
        $classId = (int) ($body['class_id'] ?? 0);
        if ($memberId < 1 || $classId < 1) {
            return jsonResponse($response, 422, false, 'Datos incompletos', null, ['member_id' => 'Requerido', 'class_id' => 'Requerido']);
        }
        $membership = Illuminate\Database\Capsule\Manager::table('memberships')
            ->where('member_id', $memberId)->where('status', 'Vigente')
            ->whereDate('end_date', '>=', date('Y-m-d'))->first();
        if (!$membership) {
            return jsonResponse($response, 409, false, 'La reserva requiere una membresía vigente', null, ['membership' => 'No existe una membresía vigente']);
        }
        $class = Illuminate\Database\Capsule\Manager::table('classes')->where('id', $classId)->first();
        if (!$class) {
            return jsonResponse($response, 404, false, 'Clase no encontrada', null, ['class' => 'No existe']);
        }
        if ((int) $class->booked_count >= (int) $class->capacity) {
            return jsonResponse($response, 409, false, 'La clase está llena', null, ['capacity' => 'Cupo agotado']);
        }
        $duplicate = Illuminate\Database\Capsule\Manager::table('reservations')
            ->where('member_id', $memberId)->where('class_id', $classId)
            ->whereIn('reservation_status', ['Pendiente', 'Confirmada'])->exists();
        if ($duplicate) {
            return jsonResponse($response, 409, false, 'Reserva duplicada', null, ['reservation' => 'Ya existe una reserva']);
        }
        try {
            Illuminate\Database\Capsule\Manager::beginTransaction();
            $id = Illuminate\Database\Capsule\Manager::table('reservations')->insertGetId([
                'member_id' => $memberId, 'class_id' => $classId,
                'reservation_status' => 'Pendiente', 'created_at' => date('Y-m-d H:i:s'),
            ]);
            Illuminate\Database\Capsule\Manager::table('classes')->where('id', $classId)->increment('booked_count');
            Illuminate\Database\Capsule\Manager::commit();
            $reservation = Illuminate\Database\Capsule\Manager::table('reservations')->where('id', $id)->first();
            return jsonResponse($response, 201, true, 'Reserva creada', $reservation);
        } catch (Throwable $e) {
            Illuminate\Database\Capsule\Manager::rollBack();
            return jsonResponse($response, 500, false, 'No fue posible crear la reserva', null, ['server' => 'Error interno']);
        }
    });

    $api->get('/reservations', function (Request $request, Response $response) {
        $query = $request->getQueryParams();
        $page = max(1, (int) ($query['page'] ?? 1));
        $pageSize = min(100, max(1, (int) ($query['pageSize'] ?? 10)));
        $total = Illuminate\Database\Capsule\Manager::table('reservations')->count();
        $data = Illuminate\Database\Capsule\Manager::table('reservations')
            ->offset(($page - 1) * $pageSize)->limit($pageSize)->get();
        return jsonResponse($response, 200, true, 'Reservas obtenidas', $data, null, [
            'page' => $page, 'pageSize' => $pageSize, 'total' => $total,
            'totalPages' => (int) ceil($total / $pageSize),
        ]);
    });
    $api->get('/reservations/{id:[0-9]+}', function (Request $request, Response $response, array $args) {
        $row = Illuminate\Database\Capsule\Manager::table('reservations')->where('id', $args['id'])->first();
        return $row
            ? jsonResponse($response, 200, true, 'Reserva obtenida', $row)
            : jsonResponse($response, 404, false, 'Reserva no encontrada', null, ['reservation' => 'No existe']);
    });
    $api->put('/reservations/{id:[0-9]+}', function (Request $request, Response $response, array $args) {
        $body = $request->getParsedBody();
        unset($body['id'], $body['created_at']);
        $updated = Illuminate\Database\Capsule\Manager::table('reservations')->where('id', $args['id'])->update($body);
        if (!$updated) return jsonResponse($response, 404, false, 'Reserva no encontrada', null, ['reservation' => 'No existe']);
        $row = Illuminate\Database\Capsule\Manager::table('reservations')->where('id', $args['id'])->first();
        return jsonResponse($response, 200, true, 'Reserva actualizada', $row);
    });
});

function jsonResponse(Response $response, int $status, bool $success, string $message, mixed $data = null, mixed $errors = null, mixed $pagination = null): Response {
    $payload = compact('success', 'message', 'data', 'errors', 'pagination');
    $response->getBody()->write(json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
    return $response->withHeader('Content-Type', 'application/json; charset=utf-8')->withStatus($status);
}
