<?php

namespace App\Support;

final class Money
{
    public static function format(int $cents, string $currency = 'USD'): string
    {
        $symbol = match ($currency) {
            'USD', 'AUD', 'CAD' => '$',
            'EUR' => '€',
            'GBP' => '£',
            default => $currency.' ',
        };

        return $symbol.number_format($cents / 100, 2);
    }
}
