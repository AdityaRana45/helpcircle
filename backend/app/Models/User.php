<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'phone',
        'neighborhood',
        'city',
        'pincode',
        'bio',
        'latitude',
        'longitude',
        'password',
        'rating_avg',
        'rating_count',
        'completed_tasks_count',
        'is_admin',
        'is_blocked',
        'terms_accepted_at',
    ];

    /**
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'latitude' => 'float',
            'longitude' => 'float',
            'rating_avg' => 'float',
            'rating_count' => 'integer',
            'completed_tasks_count' => 'integer',
            'is_admin' => 'boolean',
            'is_blocked' => 'boolean',
            'terms_accepted_at' => 'datetime',
        ];
    }

    public function postedTasks(): HasMany
    {
        return $this->hasMany(Task::class, 'customer_id');
    }

    public function assignedTasks(): HasMany
    {
        return $this->hasMany(Task::class, 'selected_helper_id');
    }

    public function offers(): HasMany
    {
        return $this->hasMany(Offer::class, 'helper_id');
    }

    public function receivedRatings(): HasMany
    {
        return $this->hasMany(Rating::class, 'ratee_id');
    }

    public function givenRatings(): HasMany
    {
        return $this->hasMany(Rating::class, 'rater_id');
    }

    public function refreshRatingStats(): void
    {
        $stats = $this->receivedRatings()
            ->selectRaw('COUNT(*) as total, COALESCE(AVG(stars), 0) as avg_stars')
            ->first();

        $this->rating_count = (int) ($stats->total ?? 0);
        $this->rating_avg = round((float) ($stats->avg_stars ?? 0), 2);
        $this->save();
    }
}
