<?php

namespace App\Http\Controllers\Api;

use App\Models\Book;
use App\Models\Genre;

/**
 * Apimties valdymas per URL: /genres/{genre}/books/{book}/reviews/{review}.
 * Jei grandinė neteisinga (pvz. knyga nepriklauso žanrui) – 404.
 */
trait ResolvesHierarchy
{
    protected function genreOrFail($genreId): Genre
    {
        return Genre::find($genreId) ?? abort(404, 'Genre not found');
    }

    protected function bookInGenreOrFail($genreId, $bookId): Book
    {
        $genre = $this->genreOrFail($genreId);

        return Book::where('genre_id', $genre->id)->find($bookId) ?? abort(404, 'Book not found');
    }
}
