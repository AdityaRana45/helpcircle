<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Task extends Model
{
    use HasFactory;

    public const STATUS_OPEN = 'open';
    public const STATUS_ASSIGNED = 'assigned';
    public const STATUS_COMPLETED = 'completed';
    public const STATUS_CLOSED = 'closed';
    public const STATUS_CANCELLED = 'cancelled';

    public const CATEGORIES = [
        'Delivery',
        'Cleaning',
        'Moving',
        'Shopping',
        'Tech Help',
        'Other',
    ];

    protected $fillable = [
        'customer_id',
        'selected_helper_id',
        'accepted_offer_id',
        'title',
        'description',
        'category',
        'budget',
        'agreed_amount',
        'location_name',
        'address',
        'landmark',
        'latitude',
        'longitude',
        'map_url',
        'scheduled_for',
        'status',
        'payment_note',
        'completed_at',
        'closed_at',
    ];

    protected function casts(): array
    {
        return [
            'budget' => 'float',
            'agreed_amount' => 'float',
            'latitude' => 'float',
            'longitude' => 'float',
            'scheduled_for' => 'datetime',
            'completed_at' => 'datetime',
            'closed_at' => 'datetime',
        ];
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'customer_id');
    }

    public function selectedHelper(): BelongsTo
    {
        return $this->belongsTo(User::class, 'selected_helper_id');
    }

    public function acceptedOffer(): BelongsTo
    {
        return $this->belongsTo(Offer::class, 'accepted_offer_id');
    }

    public function offers(): HasMany
    {
        return $this->hasMany(Offer::class)->orderByDesc('created_at');
    }

    public function messages(): HasMany
    {
        return $this->hasMany(Message::class)->orderBy('id');
    }

    public function ratings(): HasMany
    {
        return $this->hasMany(Rating::class);
    }

    public function isParticipant(?User $user): bool
    {
        if (! $user) {
            return false;
        }

        return $this->customer_id === $user->id || $this->selected_helper_id === $user->id;
    }

    public function allowsContactSharing(): bool
    {
        return in_array($this->status, [
            self::STATUS_ASSIGNED,
            self::STATUS_COMPLETED,
        ], true);
    }

    public function allowsChatHistory(): bool
    {
        return in_array($this->status, [
            self::STATUS_ASSIGNED,
            self::STATUS_COMPLETED,
            self::STATUS_CLOSED,
        ], true);
    }

    public static function buildGoogleMapsUrl(
        ?float $lat,
        ?float $lng,
        ?string $address = null,
        ?string $landmark = null,
        ?string $locationName = null
    ): ?string {
        if ($lat !== null && $lng !== null) {
            return 'https://www.google.com/maps/search/?api=1&query='.rawurlencode("{$lat},{$lng}");
        }

        $parts = array_filter([$address, $landmark, $locationName], fn ($v) => is_string($v) && trim($v) !== '');
        if ($parts === []) {
            return null;
        }

        return 'https://www.google.com/maps/search/?api=1&query='.rawurlencode(implode(', ', $parts));
    }
}
