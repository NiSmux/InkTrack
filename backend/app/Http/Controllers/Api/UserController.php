<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\ApiResponse;
use App\Support\Hateoas;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class UserController extends Controller
{
    // GET /api/v1/users  (admin only; ?page=, ?per_page=)
    public function index(Request $request)
    {
        $query = User::select('id', 'name', 'email', 'role', 'created_at')->orderBy('id');

        return ApiResponse::paginated(
            $query,
            $request,
            fn (User $user) => ApiResponse::item($user, Hateoas::user($user))
        );
    }

    // GET /api/v1/users/{id}  (public profile built from 3 entities: user + reviews + books; no email/password)
    public function show($id)
    {
        $user = User::with(['reviews.book:id,title,author,genre_id'])->find($id);

        if (!$user) {
            return response()->json(['message' => 'User not found'], 404);
        }

        return response()->json([
            'id' => $user->id,
            'name' => $user->name,
            'role' => $user->role,
            'created_at' => $user->created_at,
            'reviews' => $user->reviews->map(fn ($review) => [
                'id' => $review->id,
                'rating' => $review->rating,
                'comment' => $review->comment,
                'book' => $review->book ? [
                    'id' => $review->book->id,
                    'title' => $review->book->title,
                    'author' => $review->book->author,
                    'genre_id' => $review->book->genre_id,
                ] : null,
                'links' => Hateoas::review($review),
            ])->values(),
            'links' => Hateoas::user($user),
        ], 200);
    }

    // PUT /api/v1/users/{id}  (owner only)
    public function update(Request $request, $id)
    {
        $user = User::find($id);

        if (!$user) {
            return response()->json(['message' => 'User not found'], 404);
        }

        if ((int) auth('api')->user()->id !== (int) $user->id) {
            return response()->json(['message' => 'Forbidden. You can only edit your own profile.'], 403);
        }

        // Rolė čia nekeičiama: validuojami tik šie laukai
        $validated = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'email' => ['sometimes', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
            'password' => ['sometimes', 'string', 'min:8'],
        ]);

        $user->update($validated);

        return response()->json(ApiResponse::item($user->fresh(), Hateoas::user($user)), 200);
    }

    // PUT /api/v1/users/{id}/role  (admin only)
    public function updateRole(Request $request, $id)
    {
        $user = User::find($id);

        if (!$user) {
            return response()->json(['message' => 'User not found'], 404);
        }

        if ((int) auth('api')->user()->id === (int) $user->id) {
            return response()->json(['message' => 'Forbidden. Cannot change your own role.'], 403);
        }

        $validated = $request->validate([
            'role' => ['required', Rule::in(['user', 'moderator', 'admin'])],
        ]);

        $user->update(['role' => $validated['role']]);

        return response()->json(ApiResponse::item($user->fresh(), Hateoas::user($user)), 200);
    }

    // DELETE /api/v1/users/{id}  (admin only)
    public function destroy($id)
    {
        $user = User::find($id);

        if (!$user) {
            return response()->json(['message' => 'User not found'], 404);
        }

        if ((int) auth('api')->user()->id === (int) $user->id) {
            return response()->json(['message' => 'Forbidden. Cannot delete your own account.'], 403);
        }

        $user->delete();

        return response()->json(['message' => 'User deleted successfully'], 200);
    }
}
