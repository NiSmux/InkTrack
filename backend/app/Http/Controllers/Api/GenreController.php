<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Genre;
use App\Support\ApiResponse;
use App\Support\Hateoas;
use Illuminate\Http\Request;

class GenreController extends Controller
{
    // GET /api/v1/genres  (public; ?search=, ?page=, ?per_page=)
    public function index(Request $request)
    {
        $request->validate(['search' => ['sometimes', 'string', 'max:255']]);

        $query = Genre::orderBy('id');

        if ($search = $request->query('search')) {
            $query->where('name', 'like', "%{$search}%");
        }

        return ApiResponse::paginated(
            $query,
            $request,
            fn (Genre $genre) => ApiResponse::item($genre, Hateoas::genre($genre))
        );
    }

    // GET /api/v1/genres/{id}  (public; includes the genre's books)
    public function show($id)
    {
        $genre = Genre::with('books')->find($id);

        if (!$genre) {
            return response()->json(['message' => 'Genre not found'], 404);
        }

        return response()->json(ApiResponse::item($genre, Hateoas::genre($genre)), 200);
    }

    // POST /api/v1/genres  (admin only)
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255', 'unique:genres,name'],
            'description' => ['nullable', 'string'],
        ]);

        $genre = Genre::create($validated);
        $links = Hateoas::genre($genre);

        return response()->json(ApiResponse::item($genre, $links), 201)
            ->header('Location', $links['self']);
    }

    // PUT /api/v1/genres/{id}  (admin only)
    public function update(Request $request, $id)
    {
        $genre = Genre::find($id);

        if (!$genre) {
            return response()->json(['message' => 'Genre not found'], 404);
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255', 'unique:genres,name,' . $genre->id],
            'description' => ['nullable', 'string'],
        ]);

        $genre->update($validated);

        return response()->json(ApiResponse::item($genre, Hateoas::genre($genre)), 200);
    }

    // DELETE /api/v1/genres/{id}  (admin only)
    public function destroy($id)
    {
        $genre = Genre::find($id);

        if (!$genre) {
            return response()->json(['message' => 'Genre not found'], 404);
        }

        $genre->delete();

        return response()->json(['message' => 'Genre deleted successfully'], 200);
    }
}
