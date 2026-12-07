<?php

namespace App\Support;

use App\Models\Book;
use App\Models\Genre;
use App\Models\Review;
use App\Models\User;

/**
 * Hypermedia (HATEOAS): kiekvienas atsakymas gauna "links" objektą su nuorodomis
 * į pačią esybę, susijusias esybes ir kolekciją.
 * Hierarchija: Genre -> Book -> Review.
 */
class Hateoas
{
    private static function base(): string
    {
        return url('/api/v1');
    }

    public static function genre(Genre $genre): array
    {
        $b = self::base();

        return [
            'self' => "$b/genres/{$genre->id}",
            'books' => "$b/genres/{$genre->id}/books",
            'collection' => "$b/genres",
        ];
    }

    public static function book(Book $book): array
    {
        $b = self::base();
        $path = "$b/genres/{$book->genre_id}/books/{$book->id}";

        return [
            'self' => $path,
            'genre' => "$b/genres/{$book->genre_id}",
            'reviews' => "$path/reviews",
            'collection' => "$b/genres/{$book->genre_id}/books",
        ];
    }

    public static function review(Review $review, ?int $genreId = null): array
    {
        $b = self::base();
        $genreId ??= $review->relationLoaded('book') ? $review->book?->genre_id : null;

        if ($genreId) {
            $book = "$b/genres/$genreId/books/{$review->book_id}";

            return [
                'self' => "$book/reviews/{$review->id}",
                'book' => $book,
                'user' => "$b/users/{$review->user_id}",
                'collection' => "$book/reviews",
            ];
        }

        return [
            'self' => "$b/reviews/{$review->id}",
            'user' => "$b/users/{$review->user_id}",
            'collection' => "$b/reviews",
        ];
    }

    public static function user(User $user): array
    {
        $b = self::base();

        return [
            'self' => "$b/users/{$user->id}",
            'reviews' => "$b/reviews?user_id={$user->id}",
        ];
    }
}
