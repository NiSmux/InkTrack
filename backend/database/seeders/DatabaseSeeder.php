<?php

namespace Database\Seeders;

use App\Models\Book;
use App\Models\Genre;
use App\Models\Review;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Naudotojai – visų slaptažodis: password123
        // Eilės tvarka svarbi: test@ = id 1, moderator@ = id 2, admin@ = id 3
        $users = collect([
            ['Test User', 'test@example.com', 'user'],
            ['Moderator User', 'moderator@example.com', 'moderator'],
            ['Admin User', 'admin@example.com', 'admin'],
            ['Reader One', 'reader1@example.com', 'user'],
            ['Reader Two', 'reader2@example.com', 'user'],
        ])->map(fn ($u) => User::firstOrCreate(
            ['email' => $u[1]],
            ['name' => $u[0], 'password' => 'password123', 'role' => $u[2]]
        ));

        // Žanrai – Fantasy turi būti id 1
        $genres = collect([
            'Fantasy' => 'Stories set in imaginary worlds with magic, mythical creatures and epic quests.',
            'Detective' => 'Crime fiction in which a detective investigates and solves a mystery.',
            'Romance' => 'Novels focused on love, relationships and emotional journeys.',
            'History' => 'Non-fiction and historical accounts of real events and people.',
            'Science Fiction' => 'Speculative fiction about science, technology, space and the future.',
            'Horror' => 'Fiction meant to frighten, unsettle and thrill the reader.',
        ])->map(fn ($description, $name) => Genre::firstOrCreate(
            ['name' => $name],
            ['description' => $description]
        ));

        // Knygos – The Hobbit turi būti id 1
        $books = collect([
            ['Fantasy', 'The Hobbit', 'J. R. R. Tolkien', 'A hobbit goes on an unexpected journey.'],
            ['Fantasy', 'Harry Potter and the Philosopher\'s Stone', 'J. K. Rowling', 'A boy discovers he is a wizard.'],
            ['Detective', 'The Hound of the Baskervilles', 'Arthur Conan Doyle', 'Sherlock Holmes investigates a legendary hound.'],
            ['Detective', 'Murder on the Orient Express', 'Agatha Christie', 'Poirot solves a murder on a snowbound train.'],
            ['Romance', 'Pride and Prejudice', 'Jane Austen', 'Elizabeth Bennet and Mr. Darcy navigate society.'],
            ['History', 'The Diary of a Young Girl', 'Anne Frank', 'Diary written during the Second World War.'],
            ['Science Fiction', 'Dune', 'Frank Herbert', 'A young noble fights for control of a desert planet.'],
            ['Science Fiction', 'Neuromancer', 'William Gibson', 'A washed-up hacker is pulled into one last job in cyberspace.'],
            ['Horror', 'Dracula', 'Bram Stoker', 'A Transylvanian count travels to England.'],
            ['Horror', 'Frankenstein', 'Mary Shelley', 'A scientist creates life and faces the consequences.'],
            ['Romance', 'Jane Eyre', 'Charlotte Bronte', 'An orphaned governess falls for her mysterious employer.'],
            ['History', 'Sapiens', 'Yuval Noah Harari', 'A brief history of humankind.'],
        ])->map(fn ($b) => Book::firstOrCreate(
            ['title' => $b[1], 'author' => $b[2]],
            ['genre_id' => $genres[$b[0]]->id, 'description' => $b[3], 'cover_image' => null]
        ));

        // Atsiliepimai – po vieną kiekvienam naudotojui ir knygai, įvertinimai kas 0.5
        $reviewData = [
            [0, 0, 5.0, 'Puiki knyga, skaičiau kelis kartus.'],
            [1, 1, 4.5, 'Labai įtraukianti.'],
            [2, 2, 4.0, 'Gera pradžia serijai.'],
            [3, 3, 4.5, 'Netikėta pabaiga.'],
            [4, 4, 3.5, 'Klasika, bet vietomis lėta.'],
            [0, 5, 5.0, 'Stipri ir jautri knyga.'],
            [3, 0, 4.5, 'Smagi nuotykių istorija.'],
            [4, 0, 4.0, 'Šiltas pasakojimas.'],
            [0, 6, 5.0, 'Pasaulio kūrimas nuostabus.'],
            [3, 6, 4.5, 'Sudėtinga, bet verta.'],
            [4, 7, 3.5, 'Įdomi idėja, sunkoka kalba.'],
            [0, 8, 4.0, 'Klasikinis siaubas.'],
            [3, 9, 4.5, 'Verčia susimąstyti.'],
            [4, 11, 4.0, 'Aiškiai ir įdomiai parašyta.'],
        ];

        foreach ($reviewData as [$u, $b, $rating, $comment]) {
            Review::firstOrCreate(
                ['user_id' => $users[$u]->id, 'book_id' => $books[$b]->id],
                ['rating' => $rating, 'comment' => $comment]
            );
        }
    }
}
