<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['conversation_id', 'role', 'text', 'actions', 'draft'])]
class CopilotMessage extends Model
{
    protected function casts(): array
    {
        return [
            'actions' => 'array',
            'draft' => 'array',
        ];
    }
}
