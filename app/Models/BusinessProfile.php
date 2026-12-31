<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $user_id
 * @property string $business_name
 * @property string|null $contact_phone
 * @property string|null $gstin
 * @property string|null $billing_name
 * @property string $status
 * @property string|null $plan_key
 * @property Carbon|null $plan_ends_at
 * @property int $included_publishes
 * @property int $included_live_days
 * @property array<string, mixed>|null $price_override
 * @property Carbon|null $approved_at
 * @property int|null $approved_by
 * @property string|null $rejection_reason
 */
class BusinessProfile extends Model
{
    protected $table = 'business_accounts';

    public const STATUS_PENDING = 'pending';

    public const STATUS_APPROVED = 'approved';

    public const STATUS_REJECTED = 'rejected';

    public const STATUS_SUSPENDED = 'suspended';

    protected $fillable = [
        'user_id',
        'business_name',
        'contact_phone',
        'gstin',
        'billing_name',
        'status',
        'plan_key',
        'plan_ends_at',
        'included_publishes',
        'included_live_days',
        'price_override',
        'approved_at',
        'approved_by',
        'rejection_reason',
    ];

    protected function casts(): array
    {
        return [
            'plan_ends_at' => 'datetime',
            'approved_at' => 'datetime',
            'included_publishes' => 'integer',
            'included_live_days' => 'integer',
            'price_override' => 'array',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function isApproved(): bool
    {
        if ($this->status !== self::STATUS_APPROVED) {
            return false;
        }

        return $this->plan_ends_at === null || $this->plan_ends_at->isFuture();
    }
}
