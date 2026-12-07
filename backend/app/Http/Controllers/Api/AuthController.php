<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\RefreshToken;
use App\Models\User;
use Illuminate\Http\Request;
use Tymon\JWTAuth\Facades\JWTAuth;

class AuthController extends Controller
{
    // POST /api/v1/auth/register
    public function register(Request $request)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8'],
        ]);

        // Rolė visada 'user', nepriklausomai nuo užklausos turinio
        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => $validated['password'],
            'role' => 'user',
        ]);

        return response()->json($this->issueTokens($user), 201);
    }

    // POST /api/v1/auth/login
    public function login(Request $request)
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        if (!auth('api')->attempt($credentials)) {
            return response()->json(['message' => 'Invalid credentials.'], 401);
        }

        return response()->json($this->issueTokens(auth('api')->user()), 200);
    }

    // POST /api/v1/auth/refresh  (public; naudoja refresh žetoną, o ne access)
    public function refresh(Request $request)
    {
        $validated = $request->validate([
            'refresh_token' => ['required', 'string'],
        ]);

        $stored = RefreshToken::where('token_hash', hash('sha256', $validated['refresh_token']))->first();

        if (!$stored) {
            return response()->json(['message' => 'Invalid refresh token.'], 401);
        }

        // Jau panaudotas / atšauktas žetonas pakartotinai pateiktas: įtartina, atšaukiame visus to naudotojo
        if ($stored->revoked_at !== null) {
            RefreshToken::where('user_id', $stored->user_id)
                ->whereNull('revoked_at')
                ->update(['revoked_at' => now()]);

            return response()->json(['message' => 'Refresh token has already been used or revoked.'], 401);
        }

        if ($stored->expires_at->isPast()) {
            return response()->json(['message' => 'Refresh token has expired.'], 401);
        }

        $user = $stored->user;

        if (!$user) {
            return response()->json(['message' => 'Invalid refresh token.'], 401);
        }

        // Rotacija: senas refresh žetonas nebegalioja, išduodama nauja pora.
        // Nauja access žetono rolė paimama iš DB, todėl rolės pakeitimas įsigalioja čia.
        $stored->update(['revoked_at' => now()]);

        return response()->json($this->issueTokens($user), 200);
    }

    // GET /api/v1/auth/me  (requires access token)
    public function me()
    {
        return response()->json(auth('api')->user(), 200);
    }

    // POST /api/v1/auth/logout  (requires access token; optional body: refresh_token)
    public function logout(Request $request)
    {
        $user = auth('api')->user();

        // Be refresh_token atšaukiami visi naudotojo refresh žetonai, su juo – tik tas
        $query = RefreshToken::where('user_id', $user->id)->whereNull('revoked_at');

        if ($request->filled('refresh_token')) {
            $query->where('token_hash', hash('sha256', (string) $request->input('refresh_token')));
        }

        $query->update(['revoked_at' => now()]);

        // Access žetonas patenka į blacklist'ą (cache)
        auth('api')->logout();

        return response()->json(['message' => 'Successfully logged out.'], 200);
    }

    // Access JWT (trumpas, su rolė claim'u) + refresh žetonas (atsitiktinis, DB saugomas tik hash'as)
    private function issueTokens(User $user): array
    {
        $refreshMinutes = (int) config('jwt.refresh_token_ttl');
        $plainRefresh = bin2hex(random_bytes(32));

        RefreshToken::create([
            'user_id' => $user->id,
            'token_hash' => hash('sha256', $plainRefresh),
            'expires_at' => now()->addMinutes($refreshMinutes),
        ]);

        return [
            'access_token' => JWTAuth::fromUser($user),
            'refresh_token' => $plainRefresh,
            'token_type' => 'Bearer',
            'expires_in' => (int) config('jwt.ttl') * 60,
            'refresh_expires_in' => $refreshMinutes * 60,
            'user' => $user,
        ];
    }
}
