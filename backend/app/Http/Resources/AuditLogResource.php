<?php

namespace App\Http\Resources;

use App\Support\AuditTargets;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AuditLogResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'public_id' => $this->public_id,
            'action' => $this->action,
            'actor_id' => $this->actor_id,
            'actor_public_id' => $this->actor?->public_id,
            'actor' => $this->actor?->name ?? 'System',
            'target_type' => $this->target_type,
            'target_id' => $this->target_id,
            'target_public_id' => AuditTargets::publicId($this->target_type, $this->target_id),
            'target' => trim($this->target_type.' '.$this->target_id),
            'meta' => $this->meta,
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}
