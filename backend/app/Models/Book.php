<?php

namespace App\Models;

use App\Models\Review;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Book extends Model
{
    use HasFactory;

    protected $fillable = [
        'genre_id',
        'title',
        'author',
        'description',
        'cover_image',
    ];

    // Įkelti viršeliai saugomi kaip kelias (covers/xxx.jpg); API grąžina pilną URL.
    // Išorinės nuorodos (http/https) grąžinamos nepakeistos.
    public function getCoverImageAttribute($value)
    {
        if ($value === null || preg_match('#^https?://#i', $value)) {
            return $value;
        }

        return url('storage/' . ltrim($value, '/'));
    }

    public function genre()
    {
        return $this->belongsTo(Genre::class);
    }

    public function reviews()
    {
        return $this->hasMany(Review::class);
    }
}