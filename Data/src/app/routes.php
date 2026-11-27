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
    $api->post('/accounts', function (Request $request, Response $response) {
        $body = (array) $request->getParsedBody();
        $username = trim((string) ($body['username'] ?? ''));
        $password = (string) ($body['password'] ?? '');
        $roleName = (string) ($body['role'] ?? '');
        $name = trim((string) ($body['full_name'] ?? ''));
        $email = trim((string) ($body['email'] ?? ''));
        $roles = Illuminate\Database\Capsule\Manager::table('roles')->pluck('id', 'name')->all();
        $roleId = (int) ($roles[$roleName] ?? 0);
        if ($username === '' || strlen($username) > 80 || strlen($password) < 8 || $name === '' || !$roleId
            || ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL))) {
            return jsonResponse($response, 422, false, 'Revisa los datos de la cuenta', null, [
                'username' => 'Usuario y nombre son obligatorios; la contraseña requiere al menos 8 caracteres',
                'role' => 'Selecciona Administrador, Entrenador o Socio',
            ]);
        }
        if ($roleName === 'Member' && (trim((string) ($body['document_id'] ?? '')) === '' || !validIsoDate((string) ($body['birth_date'] ?? '')) || empty($body['plan_id']))) {
            return jsonResponse($response, 422, false, 'Faltan datos del socio', null, [
                'member' => 'Documento, fecha de nacimiento y plan de membresía son obligatorios',
            ]);
        }
        if ($roleName === 'Trainer' && (trim((string) ($body['discipline'] ?? '')) === '' || trim((string) ($body['license_number'] ?? '')) === '')) {
            return jsonResponse($response, 422, false, 'Faltan datos del entrenador', null, [
                'trainer' => 'Disciplina y número de licencia son obligatorios',
            ]);
        }

        $db = Illuminate\Database\Capsule\Manager::class;
        try {
            $db::beginTransaction();
            $userId = $db::table('users')->insertGetId([
                'username' => $username,
                'password_hash' => password_hash($password, PASSWORD_DEFAULT),
                'role_id' => $roleId,
                'active' => true,
            ]);
            $profile = null;
            if ($roleName === 'Member') {
                $memberId = $db::table('members')->insertGetId([
                    'user_id' => $userId,
                    'document_id' => trim((string) $body['document_id']),
                    'full_name' => $name,
                    'birth_date' => $body['birth_date'],
                    'phone' => $body['phone'] ?? null,
                    'email' => $email === '' ? null : $email,
                ]);
                $plan = $db::table('plans')->where('id', (int) $body['plan_id'])->where('active', true)->first();
                if (!$plan) {
                    $db::rollBack();
                    return jsonResponse($response, 422, false, 'El plan seleccionado no está disponible', null, ['plan_id' => 'Selecciona un plan activo']);
                }
                $startDate = date('Y-m-d');
                $endDate = date('Y-m-d', strtotime($startDate . ' +' . (int) $plan->duration_days . ' days'));
                $membershipId = $db::table('memberships')->insertGetId([
                    'member_id' => $memberId,
                    'plan_id' => $plan->id,
                    'start_date' => $startDate,
                    'end_date' => $endDate,
                    'status' => 'Vigente',
                ]);
                $profile = ['id' => $memberId, 'membership_id' => $membershipId, 'end_date' => $endDate];
            } elseif ($roleName === 'Trainer') {
                $trainerId = $db::table('trainers')->insertGetId([
                    'user_id' => $userId,
                    'discipline' => trim((string) $body['discipline']),
                    'full_name' => $name,
                    'license_number' => trim((string) $body['license_number']),
                    'phone' => $body['phone'] ?? null,
                ]);
                $profile = ['id' => $trainerId];
            }
            $db::commit();
            return jsonResponse($response, 201, true, 'Cuenta creada', [
                'id' => $userId, 'username' => $username, 'role' => $roleName, 'profile' => $profile,
            ]);
        } catch (Throwable $exception) {
            $db::rollBack();
            error_log('Account creation failed: ' . $exception->getMessage());
            return jsonResponse($response, 422, false, 'No fue posible crear la cuenta', null, [
                'account' => 'Verifica que el usuario, documento y número de licencia no estén registrados',
            ]);
        }
    });

    $api->post('/memberships/renew', function (Request $request, Response $response) {
        $body = (array) $request->getParsedBody();
        $memberId = (int) ($body['member_id'] ?? 0);
        $plan = Illuminate\Database\Capsule\Manager::table('plans')
            ->where('id', (int) ($body['plan_id'] ?? 0))->where('active', true)->first();
        $memberExists = Illuminate\Database\Capsule\Manager::table('members')
            ->where('id', $memberId)->where('active', true)->exists();
        if (!$memberExists || !$plan) {
            return jsonResponse($response, 422, false, 'Selecciona un socio y un plan activos', null,
                ['membership' => 'Socio o plan no válido']);
        }
        $lastMembership = Illuminate\Database\Capsule\Manager::table('memberships')
            ->where('member_id', $memberId)->orderByDesc('end_date')->first();
        $today = date('Y-m-d');
        $startDate = $lastMembership && $lastMembership->end_date >= $today
            ? date('Y-m-d', strtotime($lastMembership->end_date . ' +1 day'))
            : $today;
        $endDate = date('Y-m-d', strtotime($startDate . ' +' . (int) $plan->duration_days . ' days'));
        $id = Illuminate\Database\Capsule\Manager::table('memberships')->insertGetId([
            'member_id' => $memberId, 'plan_id' => $plan->id,
            'start_date' => $startDate, 'end_date' => $endDate, 'status' => 'Vigente',
        ]);
        return jsonResponse($response, 201, true, 'Membresía renovada', [
            'id' => $id, 'member_id' => $memberId, 'plan_name' => $plan->name,
            'start_date' => $startDate, 'end_date' => $endDate, 'duration_days' => (int) $plan->duration_days,
            'days_remaining' => max(0, (int) ((new DateTimeImmutable('today'))->diff(new DateTimeImmutable($endDate))->format('%r%a'))),
        ]);
    });

    $api->get('/members/search', function (Request $request, Response $response) {
        $query = trim((string) ($request->getQueryParams()['q'] ?? ''));
        if (mb_strlen($query) < 2) {
            return jsonResponse($response, 200, true, 'Escribe al menos dos caracteres', []);
        }
        $members = Illuminate\Database\Capsule\Manager::table('members')
            ->where('full_name', 'like', '%' . $query . '%')
            ->orderBy('full_name')->limit(20)
            ->get(['id', 'full_name', 'document_id', 'phone', 'email']);
        $data = $members->map(function ($member) {
            $membership = Illuminate\Database\Capsule\Manager::table('memberships')
                ->join('plans', 'plans.id', '=', 'memberships.plan_id')
                ->where('memberships.member_id', $member->id)
                ->orderByDesc('memberships.end_date')->first([
                    'memberships.id', 'memberships.start_date', 'memberships.end_date',
                    'memberships.status', 'plans.name as plan_name',
                    Illuminate\Database\Capsule\Manager::raw('GREATEST(DATEDIFF(memberships.end_date, CURDATE()), 0) AS days_remaining'),
                ]);
            return [
                'id' => $member->id, 'full_name' => $member->full_name,
                'document_id' => $member->document_id, 'phone' => $member->phone,
                'email' => $member->email, 'membership' => $membership,
            ];
        });
        return jsonResponse($response, 200, true, 'Socios encontrados', $data);
    });

    $api->get('/trainer/clients', function (Request $request, Response $response) {
        $userId = (int) ($request->getQueryParams()['user_id'] ?? 0);
        $trainer = Illuminate\Database\Capsule\Manager::table('trainers')->where('user_id', $userId)->first();
        if (!$trainer) return jsonResponse($response, 404, false, 'Perfil de entrenador no encontrado', null);
        $clients = Illuminate\Database\Capsule\Manager::table('trainer_members')
            ->join('members', 'members.id', '=', 'trainer_members.member_id')
            ->where('trainer_members.trainer_id', $trainer->id)
            ->orderBy('members.full_name')
            ->get(['members.id', 'members.full_name', 'members.document_id', 'members.phone', 'members.email']);
        return jsonResponse($response, 200, true, 'Clientes del entrenador', $clients);
    });

    $api->post('/trainer/clients', function (Request $request, Response $response) {
        $body = (array) $request->getParsedBody();
        $trainer = Illuminate\Database\Capsule\Manager::table('trainers')->where('user_id', (int) ($body['user_id'] ?? 0))->first();
        $memberId = (int) ($body['member_id'] ?? 0);
        if (!$trainer || !$memberId || !Illuminate\Database\Capsule\Manager::table('members')->where('id', $memberId)->where('active', true)->exists()) {
            return jsonResponse($response, 422, false, 'No se encontró el entrenador o socio activo', null, ['member_id' => 'Selecciona un socio activo']);
        }
        try {
            Illuminate\Database\Capsule\Manager::table('trainer_members')->insert([
                'trainer_id' => $trainer->id, 'member_id' => $memberId,
            ]);
        } catch (Throwable $exception) {
            if (!Illuminate\Database\Capsule\Manager::table('trainer_members')->where('trainer_id', $trainer->id)->where('member_id', $memberId)->exists()) {
                error_log('Trainer client assignment failed: ' . $exception->getMessage());
                return jsonResponse($response, 422, false, 'No fue posible asignar al socio', null, ['assignment' => 'Verifica la asignación']);
            }
        }
        return jsonResponse($response, 201, true, 'Socio asignado al entrenador');
    });

    $api->get('/trainer/clients/{id:[0-9]+}/measurements', function (Request $request, Response $response, array $args) {
        $trainer = Illuminate\Database\Capsule\Manager::table('trainers')
            ->where('user_id', (int) ($request->getQueryParams()['user_id'] ?? 0))->first();
        $memberId = (int) $args['id'];
        if (!$trainer || !Illuminate\Database\Capsule\Manager::table('trainer_members')
            ->where('trainer_id', $trainer->id)->where('member_id', $memberId)->exists()) {
            return jsonResponse($response, 403, false, 'El socio no pertenece a tu cartera', null,
                ['authorization' => 'Solo puedes consultar medidas de tus clientes asignados']);
        }
        $measurements = Illuminate\Database\Capsule\Manager::table('member_measurements')
            ->where('member_id', $memberId)->orderByDesc('measured_on')->orderByDesc('id')->limit(100)->get();
        return jsonResponse($response, 200, true, 'Medidas del socio', $measurements);
    });

    $api->get('/trainer/member-search', function (Request $request, Response $response) {
        $query = $request->getQueryParams();
        $text = trim((string) ($query['q'] ?? ''));
        $trainer = Illuminate\Database\Capsule\Manager::table('trainers')
            ->where('user_id', (int) ($query['user_id'] ?? 0))->first();
        if (!$trainer) return jsonResponse($response, 404, false, 'Perfil de entrenador no encontrado', null);
        if (mb_strlen($text) < 2) return jsonResponse($response, 200, true, 'Escribe al menos dos caracteres', []);
        $clients = Illuminate\Database\Capsule\Manager::table('members')
            ->where('members.active', true)->where('members.full_name', 'like', '%' . $text . '%')
            ->whereNotExists(function ($query) use ($trainer) {
                $query->select(Illuminate\Database\Capsule\Manager::raw('1'))
                    ->from('trainer_members')
                    ->whereColumn('trainer_members.member_id', 'members.id')
                    ->where('trainer_members.trainer_id', $trainer->id);
            })->orderBy('members.full_name')->limit(20)
            ->get(['members.id', 'members.full_name', 'members.document_id']);
        return jsonResponse($response, 200, true, 'Socios disponibles', $clients);
    });

    $api->get('/trainer/assignments', function (Request $request, Response $response) {
        $query = $request->getQueryParams();
        $trainer = Illuminate\Database\Capsule\Manager::table('trainers')->where('user_id', (int) ($query['user_id'] ?? 0))->first();
        if (!$trainer) return jsonResponse($response, 404, false, 'Perfil de entrenador no encontrado', null);
        $date = (string) ($query['date'] ?? date('Y-m-d'));
        $rows = Illuminate\Database\Capsule\Manager::table('training_assignments')
            ->join('members', 'members.id', '=', 'training_assignments.member_id')
            ->where('training_assignments.trainer_id', $trainer->id)
            ->where('training_assignments.assigned_for', $date)
            ->orderBy('members.full_name')
            ->get(['training_assignments.id', 'training_assignments.member_id', 'members.full_name',
                'training_assignments.assignment_type', 'training_assignments.title',
                'training_assignments.details', 'training_assignments.assigned_for']);
        return jsonResponse($response, 200, true, 'Rutinas y dietas del día', $rows);
    });

    $api->post('/trainer/assignments', function (Request $request, Response $response) {
        $body = (array) $request->getParsedBody();
        $trainer = Illuminate\Database\Capsule\Manager::table('trainers')->where('user_id', (int) ($body['user_id'] ?? 0))->first();
        $memberId = (int) ($body['member_id'] ?? 0);
        $type = (string) ($body['assignment_type'] ?? '');
        $title = trim((string) ($body['title'] ?? ''));
        $details = trim((string) ($body['details'] ?? ''));
        $date = (string) ($body['assigned_for'] ?? date('Y-m-d'));
        $assigned = $trainer && Illuminate\Database\Capsule\Manager::table('trainer_members')
            ->where('trainer_id', $trainer->id)->where('member_id', $memberId)->exists();
        if (!$assigned || !in_array($type, ['routine', 'diet'], true) || $title === '' || $details === '' || !validIsoDate($date)) {
            return jsonResponse($response, 422, false, 'Completa los datos de la rutina o alimentación', null, [
                'assignment' => 'El socio debe estar asignado y se requieren tipo, título, detalle y fecha válidos',
            ]);
        }
        $id = Illuminate\Database\Capsule\Manager::table('training_assignments')->insertGetId([
            'trainer_id' => $trainer->id, 'member_id' => $memberId,
            'assignment_type' => $type, 'title' => $title, 'details' => $details,
            'assigned_for' => $date,
        ]);
        return jsonResponse($response, 201, true, 'Rutina o alimentación asignada',
            Illuminate\Database\Capsule\Manager::table('training_assignments')->where('id', $id)->first());
    });

    $api->get('/me/overview', function (Request $request, Response $response) {
        $userId = (int) ($request->getQueryParams()['user_id'] ?? 0);
        $member = Illuminate\Database\Capsule\Manager::table('members')->where('user_id', $userId)->first();
        if (!$member) return jsonResponse($response, 404, false, 'Perfil de socio no encontrado', null);
        $membership = Illuminate\Database\Capsule\Manager::table('memberships')
            ->join('plans', 'plans.id', '=', 'memberships.plan_id')
            ->where('memberships.member_id', $member->id)->orderByDesc('memberships.end_date')
            ->first(['memberships.id', 'memberships.start_date', 'memberships.end_date', 'memberships.status', 'plans.name as plan_name',
                Illuminate\Database\Capsule\Manager::raw('GREATEST(DATEDIFF(memberships.end_date, CURDATE()), 0) AS days_remaining')]);
        $todayAssignments = Illuminate\Database\Capsule\Manager::table('training_assignments')
            ->join('trainers', 'trainers.id', '=', 'training_assignments.trainer_id')
            ->where('training_assignments.member_id', $member->id)
            ->where('training_assignments.assigned_for', date('Y-m-d'))
            ->orderBy('training_assignments.assignment_type')
            ->get(['training_assignments.id', 'training_assignments.assignment_type', 'training_assignments.title',
                'training_assignments.details', 'training_assignments.assigned_for', 'trainers.full_name as trainer_name']);
        $trainers = Illuminate\Database\Capsule\Manager::table('trainer_members')
            ->join('trainers', 'trainers.id', '=', 'trainer_members.trainer_id')
            ->where('trainer_members.member_id', $member->id)
            ->get(['trainers.id', 'trainers.full_name', 'trainers.discipline']);
        $latestMeasurement = Illuminate\Database\Capsule\Manager::table('member_measurements')
            ->where('member_id', $member->id)->orderByDesc('measured_on')->orderByDesc('id')->first();
        return jsonResponse($response, 200, true, 'Resumen del socio', [
            'member' => ['id' => $member->id, 'full_name' => $member->full_name, 'email' => $member->email, 'phone' => $member->phone],
            'membership' => $membership, 'today_assignments' => $todayAssignments,
            'trainers' => $trainers, 'latest_measurement' => $latestMeasurement,
        ]);
    });

    $api->get('/me/measurements', function (Request $request, Response $response) {
        $userId = (int) ($request->getQueryParams()['user_id'] ?? 0);
        $member = Illuminate\Database\Capsule\Manager::table('members')->where('user_id', $userId)->first();
        if (!$member) return jsonResponse($response, 404, false, 'Perfil de socio no encontrado', null);
        $rows = Illuminate\Database\Capsule\Manager::table('member_measurements')
            ->where('member_id', $member->id)->orderByDesc('measured_on')->orderByDesc('id')->limit(100)->get();
        return jsonResponse($response, 200, true, 'Historial de medidas', $rows);
    });

    $api->post('/me/measurements', function (Request $request, Response $response) {
        $body = (array) $request->getParsedBody();
        $member = Illuminate\Database\Capsule\Manager::table('members')->where('user_id', (int) ($body['user_id'] ?? 0))->first();
        $weight = $body['weight_kg'] ?? null;
        $height = $body['height_cm'] ?? null;
        $notes = trim((string) ($body['notes'] ?? ''));
        if (!$member || (($weight === null || $weight === '') && ($height === null || $height === '') && $notes === '')
            || ($weight !== null && $weight !== '' && (!is_numeric($weight) || $weight <= 0 || $weight > 500))
            || ($height !== null && $height !== '' && (!is_numeric($height) || $height <= 0 || $height > 300))) {
            return jsonResponse($response, 422, false, 'Registra un peso, estatura o nota válida', null, ['measurement' => 'Los valores deben ser positivos y estar dentro de un rango válido']);
        }
        $id = Illuminate\Database\Capsule\Manager::table('member_measurements')->insertGetId([
            'member_id' => $member->id,
            'weight_kg' => $weight === '' ? null : $weight,
            'height_cm' => $height === '' ? null : $height,
            'notes' => $notes === '' ? null : $notes,
            'measured_on' => date('Y-m-d'),
        ]);
        return jsonResponse($response, 201, true, 'Medición guardada',
            Illuminate\Database\Capsule\Manager::table('member_measurements')->where('id', $id)->first());
    });

    $api->put('/users/{id:[0-9]+}/role', function (Request $request, Response $response, array $args) {
        $roleName = (string) (((array) $request->getParsedBody())['role'] ?? '');
        $role = Illuminate\Database\Capsule\Manager::table('roles')->where('name', $roleName)->first();
        $user = Illuminate\Database\Capsule\Manager::table('users')->where('id', $args['id'])->first();
        if (!$user || !$role) {
            return jsonResponse($response, 422, false, 'Cuenta o rol no válido', null, ['role' => 'Selecciona un rol existente']);
        }
        if ($roleName === 'Member' && !Illuminate\Database\Capsule\Manager::table('members')->where('user_id', $user->id)->exists()) {
            return jsonResponse($response, 409, false, 'La cuenta no tiene perfil de socio', null, ['role' => 'Crea la cuenta de socio con sus datos antes de asignar este rol']);
        }
        if ($roleName === 'Trainer' && !Illuminate\Database\Capsule\Manager::table('trainers')->where('user_id', $user->id)->exists()) {
            return jsonResponse($response, 409, false, 'La cuenta no tiene perfil de entrenador', null, ['role' => 'Crea la cuenta de entrenador con sus datos antes de asignar este rol']);
        }
        Illuminate\Database\Capsule\Manager::table('users')->where('id', $user->id)->update(['role_id' => $role->id]);
        return jsonResponse($response, 200, true, 'Rol actualizado', [
            'id' => $user->id, 'username' => $user->username, 'role' => $roleName,
        ]);
    });

    foreach (['members', 'trainers', 'plans', 'memberships', 'classes', 'payments', 'attendances', 'users'] as $resource) {
        $api->get("/{$resource}", function (Request $request, Response $response) use ($resource) {
            $query = $request->getQueryParams();
            $page = max(1, (int) ($query['page'] ?? 1));
            $pageSize = min(100, max(1, (int) ($query['pageSize'] ?? 10)));
            $total = Illuminate\Database\Capsule\Manager::table($resource)->count();
            if ($resource === 'users') {
                $data = Illuminate\Database\Capsule\Manager::table('users')
                    ->join('roles', 'roles.id', '=', 'users.role_id')
                    ->orderBy('users.id')
                    ->offset(($page - 1) * $pageSize)->limit($pageSize)
                    ->get(['users.id', 'users.username', 'users.active', 'users.created_at', 'roles.name as role']);
            } else {
                $data = Illuminate\Database\Capsule\Manager::table($resource)
                    ->offset(($page - 1) * $pageSize)->limit($pageSize)->get();
            }
            return jsonResponse($response, 200, true, 'Lista obtenida', $data, null, [
                'page' => $page, 'pageSize' => $pageSize, 'total' => $total,
                'totalPages' => (int) ceil($total / $pageSize),
            ]);
        });
        $api->get("/{$resource}/{id:[0-9]+}", function (Request $request, Response $response, array $args) use ($resource) {
            if ($resource === 'users') {
                $row = Illuminate\Database\Capsule\Manager::table('users')
                    ->join('roles', 'roles.id', '=', 'users.role_id')
                    ->where('users.id', $args['id'])
                    ->first(['users.id', 'users.username', 'users.active', 'users.created_at', 'roles.name as role']);
            } else {
                $row = Illuminate\Database\Capsule\Manager::table($resource)->where('id', $args['id'])->first();
            }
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

    $api->get('/auth/authorize', function (Request $request, Response $response) {
        $user = Illuminate\Database\Capsule\Manager::table('users')
            ->join('roles', 'roles.id', '=', 'users.role_id')
            ->where('users.id', (int) ($request->getQueryParams()['user_id'] ?? 0))
            ->where('users.active', true)
            ->first(['users.id', 'users.username', 'roles.name as role']);
        return $user
            ? jsonResponse($response, 200, true, 'Cuenta activa', $user)
            : jsonResponse($response, 401, false, 'La cuenta no está activa', null, ['authorization' => 'Inicia sesión nuevamente']);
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

function validIsoDate(string $date): bool {
    $parsed = DateTimeImmutable::createFromFormat('!Y-m-d', $date);
    return $parsed !== false && $parsed->format('Y-m-d') === $date;
}
