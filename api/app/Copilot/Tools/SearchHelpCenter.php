<?php

namespace App\Copilot\Tools;

use App\Copilot\CopilotContext;
use App\Copilot\ToolResult;
use App\Models\HelpArticle;
use Illuminate\Support\Str;

class SearchHelpCenter extends Tool
{
    public function name(): string
    {
        return 'search_help_center';
    }

    public function description(): string
    {
        return "Searches the store's own policy articles (shipping, returns, refunds, exchanges, warranty, damaged items, address changes, cancellations, discount codes). Always check the policy here before promising a customer anything.";
    }

    public function inputSchema(): array
    {
        return self::object([
            'query' => ['type' => 'string', 'description' => 'A few keywords, e.g. "return damaged item"'],
        ]);
    }

    public function label(array $input): string
    {
        return 'Searched the help center for "'.Str::limit($input['query'] ?? '', 40).'"';
    }

    public function handle(array $input, CopilotContext $context): ToolResult
    {
        $words = collect(preg_split('/[^\pL\pN]+/u', mb_strtolower($input['query'])))
            ->filter(fn ($word) => mb_strlen($word) > 2)
            ->unique()
            ->values();

        $articles = HelpArticle::all()
            ->map(function (HelpArticle $article) use ($words) {
                $haystack = mb_strtolower($article->title.' '.$article->body);
                $title = mb_strtolower($article->title);
                $score = $words->sum(fn ($word) => substr_count($haystack, $word) + (str_contains($title, $word) ? 3 : 0));

                return ['article' => $article, 'score' => $score];
            })
            ->filter(fn ($hit) => $hit['score'] > 0)
            ->sortByDesc('score')
            ->take(3)
            ->values();

        if ($articles->isEmpty()) {
            return ToolResult::ok('No matching policy article', ['articles' => []]);
        }

        return ToolResult::ok(
            'Found: '.$articles->pluck('article.title')->implode(', '),
            ['articles' => $articles->map(fn ($hit) => [
                'title' => $hit['article']->title,
                'body' => $hit['article']->body,
            ])->all()],
        );
    }
}
