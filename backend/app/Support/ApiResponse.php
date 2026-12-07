<?php

namespace App\Support;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ApiResponse
{
    public const DEFAULT_PER_PAGE = 10;

    /** Esybė kaip masyvas + "links" objektas (hypermedia). */
    public static function item(Model $model, array $links): array
    {
        return array_merge($model->toArray(), ['links' => $links]);
    }

    /**
     * Puslapiuotas sąrašas: ?page=1&per_page=10 (per_page max 100).
     * Atsakymas: { data: [...], meta: {...}, links: {self, first, prev, next, last} }
     */
    public static function paginated(Builder $query, Request $request, callable $transform): JsonResponse
    {
        $request->validate([
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
        ]);

        $paginator = $query
            ->paginate((int) $request->query('per_page', self::DEFAULT_PER_PAGE))
            ->appends($request->query());

        return response()->json([
            'data' => collect($paginator->items())->map($transform)->values(),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
            ],
            'links' => [
                'self' => $paginator->url($paginator->currentPage()),
                'first' => $paginator->url(1),
                'prev' => $paginator->previousPageUrl(),
                'next' => $paginator->nextPageUrl(),
                'last' => $paginator->url($paginator->lastPage()),
            ],
        ], 200);
    }
}
