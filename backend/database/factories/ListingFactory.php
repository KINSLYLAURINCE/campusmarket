<?php

namespace Database\Factories;

use App\Models\Listing;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Listing> */
class ListingFactory extends Factory
{
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'title' => fake()->sentence(4),
            'description' => fake()->paragraph(),
            'price_xaf' => fake()->numberBetween(1000, 250000),
            'category' => fake()->randomElement(['Electronics', 'Books', 'Furniture', 'Fashion']),
            'condition' => fake()->randomElement(['New', 'Like new', 'Good', 'Fair']),
            'status' => 'active',
            'quantity' => 1,
            'quantity_sold' => 0,
        ];
    }
}
