<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;

class User extends Model {
    protected $table = 'users';
    public $timestamps = false;
    protected $fillable = ['username', 'password_hash', 'role_id', 'active', 'refresh_token'];
}
