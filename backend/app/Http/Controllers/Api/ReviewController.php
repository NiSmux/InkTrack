<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Review;
use App\Support\ApiResponse;
use App\Support\Hateoas;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Tymon\JWTAuth\Facades\JWTAuth;

class ReviewController extends Controller
{
    use ResolvesHierarchy;

    // ------------------------------------------------------------------
    // Plokšti keliai: /api/v1/reviews
    // ------------------------------------------------------------------

    // GET /api/v1/reviews  (public; ?book_id=, ?user_id=, ?page=, ?per_page=)
    public function index(Request $request)
    {
        return $this->listReviews($request);
    }

    // GET /api/v1/reviews/{id}  (public)
    public function show($id)
    {
        $review = Review::with(['user:id,name', 'book'])->find($id);

        if (!$review) {
            return response()->json(['message' => 'Review not found'], 404);
        }

        return response()->json(ApiResponse::item($review, Hateoas::review($review)), 200);
    }

    // POST /api/v1/reviews  (any authenticated user; user_id always comes from the token)
    public function store(Request $request)
    {
        $authUser = auth('api')->user();

        $validated = $request->validate([
            'book_id' => [
                'required',
                'integer',
                'exists:books,id',
                Rule::unique('reviews')->where(fn ($q) => $q->where('user_id', $authUser->id)),
            ],
            'rating' => $this->ratingRules(),
            'comment' => ['nullable', 'string'],
        ]);

        $review = Review::create([
            'user_id' => $authUser->id,
            'book_id' => $validated['book_id'],
            'rating' => $validated['rating'],
            'comment' => $validated['comment'] ?? null,
        ])->load(['user:id,name', 'book']);

        $links = Hateoas::review($review);

        return response()->json(ApiResponse::item($review, $links), 201)
            ->header('Location', $links['self']);
    }

    // PUT /api/v1/reviews/{id}  (owner only)
    public function update(Request $request, $id)
    {
        $review = Review::find($id);

        if (!$review) {
            return response()->json(['message' => 'Review not found'], 404);
        }

        if ((int) auth('api')->user()->id !== (int) $review->user_id) {
            return response()->json(['message' => 'Forbidden. You can only edit your own reviews.'], 403);
        }

        $validated = $request->validate([
            'rating' => $this->ratingRules(),
            'comment' => ['nullable', 'string'],
        ]);

        $review->update($validated);
        $review->load(['user:id,name', 'book']);

        return response()->json(ApiResponse::item($review, Hateoas::review($review)), 200);
    }

    // DELETE /api/v1/reviews/{id}  (owner, moderator or admin)
    public function destroy($id)
    {
        $review = Review::find($id);

        if (!$review) {
            return response()->json(['message' => 'Review not found'], 404);
        }

        // Rolė skaitoma iš JWT payload'o (ne iš DB)
        $role = JWTAuth::parseToken()->getPayload()->get('role') ?? 'user';

        $isOwner = (int) auth('api')->user()->id === (int) $review->user_id;
        $isModerator = in_array($role, ['moderator', 'admin'], true);

        if (!$isOwner && !$isModerator) {
            return response()->json(['message' => 'Forbidden. You can only delete your own reviews.'], 403);
        }

        $review->delete();

        return response()->json(['message' => 'Review deleted successfully'], 200);
    }

    // ------------------------------------------------------------------
    // Hierarchiniai keliai: /api/v1/genres/{genre}/books/{book}/reviews/{review}
    // ------------------------------------------------------------------

    // GET /api/v1/genres/{genre}/books/{book}/reviews  (public)
    public function indexInBook(Request $request, $genre, $book)
    {
        return $this->listReviews($request, $this->bookInGenreOrFail($genre, $book)->id);
    }

    // GET /api/v1/genres/{genre}/books/{book}/reviews/{review}  (public)
    public function showInBook($genre, $book, $review)
    {
        return $this->show($this->reviewInBookOrFail($genre, $book, $review)->id);
    }

    // POST /api/v1/genres/{genre}/books/{book}/reviews  (authenticated; book_id from the URL)
    public function storeInBook(Request $request, $genre, $book)
    {
        $request->merge(['book_id' => $this->bookInGenreOrFail($genre, $book)->id]);

        return $this->store($request);
    }

    // PUT /api/v1/genres/{genre}/books/{book}/reviews/{review}  (owner only)
    public function updateInBook(Request $request, $genre, $book, $review)
    {
        return $this->update($request, $this->reviewInBookOrFail($genre, $book, $review)->id);
    }

    // DELETE /api/v1/genres/{genre}/books/{book}/reviews/{review}  (owner, moderator, admin)
    public function destroyInBook($genre, $book, $review)
    {
        return $this->destroy($this->reviewInBookOrFail($genre, $book, $review)->id);
    }

    // ------------------------------------------------------------------

    private function reviewInBookOrFail($genreId, $bookId, $reviewId): Review
    {
        $book = $this->bookInGenreOrFail($genreId, $bookId);

        return Review::where('book_id', $book->id)->find($reviewId) ?? abort(404, 'Review not found');
    }

    private function listReviews(Request $request, ?int $bookId = null)
    {
        $request->validate([
            'book_id' => ['sometimes', 'integer'],
            'user_id' => ['sometimes', 'integer'],
            'sort' => ['sometimes', 'string', 'in:latest,oldest'],
        ]);

        // ?sort=latest – naujausi pirmi (numatyta: seniausi pirmi)
        $query = Review::with(['user:id,name', 'book']);
        $request->query('sort') === 'latest'
            ? $query->orderByDesc('created_at')->orderByDesc('id')
            : $query->orderBy('id');

        if ($bookId !== null) {
            $query->where('book_id', $bookId);
        } elseif ($request->filled('book_id')) {
            $query->where('book_id', $request->query('book_id'));
        }

        if ($request->filled('user_id')) {
            $query->where('user_id', $request->query('user_id'));
        }

        return ApiResponse::paginated(
            $query,
            $request,
            fn (Review $review) => ApiResponse::item($review, Hateoas::review($review))
        );
    }

    private function ratingRules(): array
    {
        return [
            'required',
            'numeric',
            'min:1',
            'max:5',
            function ($attribute, $value, $fail) {
                if (fmod((float) $value, 0.5) !== 0.0) {
                    $fail('The rating must be in 0.5 increments.');
                }
            },
        ];
    }
}
