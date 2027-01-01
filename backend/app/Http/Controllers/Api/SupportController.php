<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SupportMessage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SupportController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:150'],
            'phone' => ['required', 'digits:10'],
            'message' => ['required', 'string', 'min:5', 'max:2000'],
        ], [
            'phone.digits' => 'Phone number must be exactly 10 digits (without +91).',
            'message.min' => 'Please enter your query or complaint (at least 5 characters).',
        ]);

        $support = SupportMessage::create([
            'user_id' => $request->user('sanctum')?->id,
            'email' => strtolower(trim($validated['email'])),
            'phone' => $validated['phone'],
            'message' => trim($validated['message']),
            'status' => SupportMessage::STATUS_OPEN,
        ]);

        return response()->json([
            'message' => 'Your query has been sent to HelpCircle Support.',
            'support_message' => [
                'id' => $support->id,
                'email' => $support->email,
                'phone' => $support->phone,
                'message' => $support->message,
                'status' => $support->status,
            ],
        ], 201);
    }
}
