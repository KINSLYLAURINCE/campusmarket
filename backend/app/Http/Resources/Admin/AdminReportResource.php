<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AdminReportResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'public_id' => $this->public_id,
            'listing_id' => $this->listing_id,
            'listing_public_id' => $this->listing?->public_id,
            'listing_title' => $this->whenLoaded('listing', fn () => $this->listing->title),
            'reporter_id' => $this->reporter_id,
            'reporter_public_id' => $this->reporter?->public_id,
            'reporter_name' => $this->whenLoaded('reporter', fn () => $this->reporter->name),
            'reason' => $this->reason,
            'status' => $this->status,
            'resolved_by' => $this->resolved_by,
            'resolved_by_public_id' => $this->resolver?->public_id,
            'resolved_at' => $this->resolved_at,
            'resolution_note' => $this->resolution_note,
            'created_at' => $this->created_at,
        ];
    }
}
