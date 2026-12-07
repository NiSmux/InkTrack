<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Book;
use App\Support\ApiResponse;
use App\Support\Hateoas;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class BookController extends Controller
{
    use ResolvesHierarchy;

    // ------------------------------------------------------------------
    // Plokšti keliai: /api/v1/books
    // ------------------------------------------------------------------

    // GET /api/v1/books  (public; ?search=, ?title=, ?author=, ?genre_id=, ?page=, ?per_page=)
    public function index(Request $request)
    {
        return $this->listBooks($request);
    }

    // GET /api/v1/books/{id}  (public; genre + reviews with author id/name)
    public function show($id)
    {
        $book = Book::with(['genre', 'reviews.user:id,name'])->find($id);

        if (!$book) {
            return response()->json(['message' => 'Book not found'], 404);
        }

        return response()->json(ApiResponse::item($book, Hateoas::book($book)), 200);
    }

    // POST /api/v1/books  (admin only)
    public function store(Request $request)
    {
        $validated = $this->validated($request);

        $book = Book::create($validated)->load('genre');
        $links = Hateoas::book($book);

        return response()->json(ApiResponse::item($book, $links), 201)
            ->header('Location', $links['self']);
    }

    // PUT /api/v1/books/{id}  (admin only)
    public function update(Request $request, $id)
    {
        $book = Book::find($id);

        if (!$book) {
            return response()->json(['message' => 'Book not found'], 404);
        }

        $book->update($this->validated($request));
        $book->load('genre');

        return response()->json(ApiResponse::item($book, Hateoas::book($book)), 200);
    }

    // DELETE /api/v1/books/{id}  (admin only)
    public function destroy($id)
    {
        $book = Book::find($id);

        if (!$book) {
            return response()->json(['message' => 'Book not found'], 404);
        }

        $book->delete();

        return response()->json(['message' => 'Book deleted successfully'], 200);
    }

    // ------------------------------------------------------------------
    // Hierarchiniai keliai: /api/v1/genres/{genre}/books/{book}
    // ------------------------------------------------------------------

    // GET /api/v1/genres/{genre}/books  (public)
    public function indexInGenre(Request $request, $genre)
    {
        return $this->listBooks($request, $this->genreOrFail($genre)->id);
    }

    // GET /api/v1/genres/{genre}/books/{book}  (public)
    public function showInGenre($genre, $book)
    {
        return $this->show($this->bookInGenreOrFail($genre, $book)->id);
    }

    // POST /api/v1/genres/{genre}/books  (admin only; genre_id taken from the URL)
    public function storeInGenre(Request $request, $genre)
    {
        $request->merge(['genre_id' => $this->genreOrFail($genre)->id]);

        return $this->store($request);
    }

    // PUT /api/v1/genres/{genre}/books/{book}  (admin only)
    public function updateInGenre(Request $request, $genre, $book)
    {
        $found = $this->bookInGenreOrFail($genre, $book);
        $request->merge(['genre_id' => $found->genre_id]);

        return $this->update($request, $found->id);
    }

    // DELETE /api/v1/genres/{genre}/books/{book}  (admin only)
    public function destroyInGenre($genre, $book)
    {
        return $this->destroy($this->bookInGenreOrFail($genre, $book)->id);
    }

    // POST /api/v1/books/{id}/cover  (admin only; multipart/form-data, laukas `cover`)
    public function uploadCover(Request $request, $id)
    {
        $book = Book::find($id);

        if (!$book) {
            return response()->json(['message' => 'Book not found'], 404);
        }

        $request->validate([
            'cover' => ['required', 'file', 'image', 'mimes:jpg,jpeg,png,webp,gif', 'max:2048'],
        ]);

        // Ištriname ankstesnį įkeltą failą (išorinių nuorodų neliečiame)
        $old = $book->getRawOriginal('cover_image');
        if ($old && !preg_match('#^https?://#i', $old)) {
            Storage::disk('public')->delete($old);
        }

        $book->update(['cover_image' => $request->file('cover')->store('covers', 'public')]);
        $book->load('genre');

        return response()->json(ApiResponse::item($book, Hateoas::book($book)), 200);
    }

    // POST /api/v1/genres/{genre}/books/{book}/cover  (admin only)
    public function uploadCoverInGenre(Request $request, $genre, $book)
    {
        return $this->uploadCover($request, $this->bookInGenreOrFail($genre, $book)->id);
    }

    // ------------------------------------------------------------------

    private function listBooks(Request $request, ?int $genreId = null)
    {
        $request->validate([
            'genre_id' => ['sometimes', 'integer'],
            'title' => ['sometimes', 'string', 'max:255'],
            'author' => ['sometimes', 'string', 'max:255'],
            'search' => ['sometimes', 'string', 'max:255'],
        ]);

        $query = Book::with('genre')->orderBy('id');

        if ($genreId !== null) {
            $query->where('genre_id', $genreId);
        } elseif ($request->filled('genre_id')) {
            $query->where('genre_id', $request->query('genre_id'));
        }

        if ($title = $request->query('title')) {
            $query->where('title', 'like', "%{$title}%");
        }

        if ($author = $request->query('author')) {
            $query->where('author', 'like', "%{$author}%");
        }

        if ($search = $request->query('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('author', 'like', "%{$search}%");
            });
        }

        return ApiResponse::paginated(
            $query,
            $request,
            fn (Book $book) => ApiResponse::item($book, Hateoas::book($book))
        );
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'genre_id' => ['required', 'integer', 'exists:genres,id'],
            'title' => ['required', 'string', 'max:255'],
            'author' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'cover_image' => ['nullable', 'string', 'max:255'],
        ]);
    }
}
