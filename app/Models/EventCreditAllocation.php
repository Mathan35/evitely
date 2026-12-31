<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $event_id
 * @property int $user_id
 * @property int $allocated
 * @property int $remaining
 */
class EventCreditAllocation extends Model
{
    protected $fillable = [
        'event_id',
        'user_id',
        'allocated',
        'remaining',
    ];

    protected function casts(): array
    {
        return [
            'allocated' => 'integer',
            'remaining' => 'integer',
        ];
    }

    public function event(): BelongsTo
    {
        return $this->belongsTo(Wedding::class, 'event_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
