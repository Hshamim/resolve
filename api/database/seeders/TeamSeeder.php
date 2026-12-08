<?php

namespace Database\Seeders;

use App\Enums\Role;
use App\Models\User;
use Illuminate\Database\Seeder;

/** Demo accounts for local use only. The README says to change them before any public deploy. */
class TeamSeeder extends Seeder
{
    public function run(): void
    {
        $team = [
            ['name' => 'Maya Chen', 'email' => 'maya@kestrel.test', 'role' => Role::Agent],
            ['name' => 'Tom Rivera', 'email' => 'tom@kestrel.test', 'role' => Role::Manager],
            ['name' => 'Aisha Bello', 'email' => 'aisha@kestrel.test', 'role' => Role::Agent],
        ];

        foreach ($team as $member) {
            User::query()->updateOrCreate(
                ['email' => $member['email']],
                ['name' => $member['name'], 'role' => $member['role'], 'password' => 'password'],
            );
        }
    }
}
