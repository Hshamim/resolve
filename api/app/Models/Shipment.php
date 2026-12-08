<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['order_id', 'carrier', 'tracking_number', 'status', 'eta', 'events'])]
class Shipment extends Model
{
    protected function casts(): array
    {
        return [
            'eta' => 'date',
            'events' => 'array',
        ];
    }

    public function lastEvent(): ?string
    {
        $last = collect($this->events)->last();

        return $last ? $last['at'].' – '.$last['description'] : null;
    }
}
