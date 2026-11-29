<?php

namespace App\Models;

use App\Models\Concerns\HasPublicId;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Transaction extends Model
{
    use HasFactory;
    use HasPublicId;

    protected $fillable = [
        'user_id',
        'order_id',
        'type',
        'amount_xaf',
        'balance_after_xaf',
        'reference',
    ];

    protected function casts(): array
    {
        return [
            'amount_xaf' => 'integer',
            'balance_after_xaf' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }
}
