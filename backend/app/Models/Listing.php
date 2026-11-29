<?php

namespace App\Models;

use App\Models\Concerns\HasPublicId;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\URL;

class Listing extends Model
{
    use HasFactory;
    use HasPublicId;
    use SoftDeletes;

    protected $fillable = [
        'user_id',
        'title',
        'description',
        'price_xaf',
        'category',
        'condition',
        'status',
        'quantity',
        'quantity_sold',
        'image_path',
    ];

    protected function casts(): array
    {
        return [
            'price_xaf' => 'integer',
            'quantity' => 'integer',
            'quantity_sold' => 'integer',
            'reports_count' => 'integer',

        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function comments(): HasMany
    {
        return $this->hasMany(Comment::class);
    }

    public function orders(): HasMany
    {
        return $this->hasMany(Order::class);
    }

    public function reports(): HasMany
    {
        return $this->hasMany(Report::class);
    }

    public function scopeActive($query): void
    {
        $query->where('status', 'active');
    }

    public function getImageUrlAttribute(): ?string
    {
        if (! $this->image_path) {
            return null;
        }

        return URL::temporarySignedRoute(
            'api.listings.image',
            now()->addDay(),
            ['listing' => $this->public_id]
        );
    }
}
