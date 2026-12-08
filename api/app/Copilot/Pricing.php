<?php

namespace App\Copilot;

final class Pricing
{
    /** Cost of one Messages API call in micro-USD (1 USD = 1,000,000). Uncached input excludes cache reads/writes. */
    public static function microUsd(string $model, int $input, int $output, int $cacheRead, int $cacheWrite): int
    {
        $price = config("copilot.pricing.{$model}") ?? config('copilot.pricing.claude-opus-5-5');

        $usd = ($input * $price['input']
            + $output * $price['output']
            + $cacheRead * $price['cache_read']
            + $cacheWrite * $price['cache_write']) / 1_000_000;

        return (int) round($usd * 1_000_000);
    }
}
