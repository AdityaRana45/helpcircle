<?php

namespace App\Support;

use App\Models\Message;
use App\Models\Offer;
use App\Models\Rating;
use App\Models\Task;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class HelpCircleFormatter
{
    public static function likeOperator(): string
    {
        return DB::connection()->getDriverName() === 'pgsql' ? 'ilike' : 'like';
    }
    public static function user(User $user, bool $includePrivate = false, bool $includePhone = false): array
    {
        $data = [
            'id' => $user->id,
            'name' => $user->name,
            'neighborhood' => $user->neighborhood,
            'city' => $user->city,
            'pincode' => $user->pincode,
            'bio' => $user->bio,
            'rating_avg' => (float) $user->rating_avg,
            'rating_count' => (int) $user->rating_count,
            'completed_tasks_count' => (int) $user->completed_tasks_count,
        ];

        if ($includePrivate || $includePhone) {
            $data['phone'] = $user->phone;
        }

        if ($includePrivate) {
            $data['email'] = $user->email;
            $data['latitude'] = $user->latitude;
            $data['longitude'] = $user->longitude;
        }

        return $data;
    }

    public static function offer(Offer $offer, bool $includePhone = false): array
    {
        $offer->loadMissing('helper');

        return [
            'id' => $offer->id,
            'task_id' => $offer->task_id,
            'helper_id' => $offer->helper_id,
            'amount' => (float) $offer->amount,
            'message' => $offer->message,
            'status' => $offer->status,
            'created_at' => $offer->created_at?->toIso8601String(),
            'helper' => $offer->helper ? self::user($offer->helper, false, $includePhone) : null,
        ];
    }

    public static function message(Message $message): array
    {
        $message->loadMissing('sender');

        return [
            'id' => $message->id,
            'task_id' => $message->task_id,
            'sender_id' => $message->sender_id,
            'sender_name' => $message->sender?->name,
            'body' => $message->body,
            'read_at' => $message->read_at?->toIso8601String(),
            'created_at' => $message->created_at?->toIso8601String(),
        ];
    }

    public static function rating(Rating $rating): array
    {
        $rating->loadMissing(['rater', 'ratee']);

        return [
            'id' => $rating->id,
            'task_id' => $rating->task_id,
            'rater_id' => $rating->rater_id,
            'ratee_id' => $rating->ratee_id,
            'rater_name' => $rating->rater?->name,
            'ratee_name' => $rating->ratee?->name,
            'stars' => (int) $rating->stars,
            'comment' => $rating->comment,
            'created_at' => $rating->created_at?->toIso8601String(),
        ];
    }

    public static function task(
        Task $task,
        User $viewer,
        bool $includeOffers = false,
        ?float $distanceKm = null
    ): array {
        $task->loadMissing(['customer', 'selectedHelper', 'offers.helper', 'ratings.rater', 'ratings.ratee']);

        $isCustomer = $task->customer_id === $viewer->id;
        $isSelectedHelper = $task->selected_helper_id === $viewer->id;
        $sharePhone = $task->allowsContactSharing() && ($isCustomer || $isSelectedHelper);

        $myOffer = $task->offers->firstWhere('helper_id', $viewer->id);
        $hasRated = $task->ratings->contains('rater_id', $viewer->id);

        $data = [
            'id' => $task->id,
            'customer_id' => $task->customer_id,
            'selected_helper_id' => $task->selected_helper_id,
            'accepted_offer_id' => $task->accepted_offer_id,
            'title' => $task->title,
            'description' => $task->description,
            'category' => $task->category,
            'budget' => (float) $task->budget,
            'agreed_amount' => $task->agreed_amount !== null ? (float) $task->agreed_amount : null,
            'location_name' => $task->location_name,
            'address' => $task->address,
            'landmark' => $task->landmark,
            'latitude' => $task->latitude,
            'longitude' => $task->longitude,
            'map_url' => $task->map_url,
            'distance_km' => $distanceKm !== null ? round($distanceKm, 2) : null,
            'scheduled_for' => $task->scheduled_for?->toIso8601String(),
            'status' => $task->status,
            'payment_note' => $task->payment_note,
            'offers_count' => $task->offers_count ?? $task->offers->count(),
            'pending_offers_count' => $task->pending_offers_count
                ?? $task->offers->where('status', Offer::STATUS_PENDING)->count(),
            'completed_at' => $task->completed_at?->toIso8601String(),
            'closed_at' => $task->closed_at?->toIso8601String(),
            'created_at' => $task->created_at?->toIso8601String(),
            'customer' => $task->customer ? self::user($task->customer, false, $sharePhone && $isSelectedHelper) : null,
            'selected_helper' => $task->selectedHelper ? self::user($task->selectedHelper, false, $sharePhone && $isCustomer) : null,
            'my_offer' => $myOffer ? self::offer($myOffer) : null,
            'permissions' => [
                'is_customer' => $isCustomer,
                'is_selected_helper' => $isSelectedHelper,
                'can_send_offer' => ! $isCustomer && $task->status === Task::STATUS_OPEN && ! $myOffer,
                'can_chat' => ($isCustomer || $isSelectedHelper) && $task->allowsContactSharing(),
                'can_call' => $sharePhone,
                'can_complete' => $isCustomer && $task->status === Task::STATUS_ASSIGNED,
                'can_cancel' => $isCustomer && in_array($task->status, [Task::STATUS_OPEN, Task::STATUS_ASSIGNED], true),
                'can_rate' => ($isCustomer || $isSelectedHelper)
                    && in_array($task->status, [Task::STATUS_COMPLETED, Task::STATUS_CLOSED], true)
                    && ! $hasRated,
                'has_rated' => $hasRated,
            ],
        ];

        if ($includeOffers) {
            $data['offers'] = $isCustomer
                ? $task->offers->map(fn (Offer $offer) => self::offer(
                    $offer,
                    $sharePhone && $offer->id === $task->accepted_offer_id
                ))->values()->all()
                : ($myOffer ? [self::offer($myOffer)] : []);

            $data['ratings'] = $task->ratings->map(fn (Rating $rating) => self::rating($rating))->values()->all();
        }

        return $data;
    }

    public static function haversineKm(?float $lat1, ?float $lon1, ?float $lat2, ?float $lon2): ?float
    {
        if ($lat1 === null || $lon1 === null || $lat2 === null || $lon2 === null) {
            return null;
        }

        $earthRadiusKm = 6371.0;
        $dLat = deg2rad($lat2 - $lat1);
        $dLon = deg2rad($lon2 - $lon1);

        $a = sin($dLat / 2) * sin($dLat / 2)
            + cos(deg2rad($lat1)) * cos(deg2rad($lat2))
            * sin($dLon / 2) * sin($dLon / 2);

        $c = 2 * atan2(sqrt($a), sqrt(1 - $a));

        return $earthRadiusKm * $c;
    }
}
