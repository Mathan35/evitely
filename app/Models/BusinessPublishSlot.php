<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $user_id
 * @property string $source
 * @property int|null $source_id
 * @property int $remaining
 * @property int $live_days
 * @property Carbon|null $expires_at
 */
class BusinessPublishSlot extends Model
{
    protected $fillable = [
        'user_id',
        'source',
        'source_id',
        'remaining',
        'live_days',
        'expires_at',
    ];

    protected function casts(): array
    {
        return [
            'remaining' => 'integer',
            'live_days' => 'integer',
            'expires_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function isAvailable(): bool
    {
        return $this->remaining > 0 && ($this->expires_at === null || $this->expires_at->isFuture());
    }
}
