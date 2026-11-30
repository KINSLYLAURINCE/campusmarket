<?php

namespace App\Http\Resources\Admin;

use App\Support\Audit;
use App\Support\AuditTargets;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AdminAuditLogResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'public_id' => $this->public_id,
            'action' => $this->action,
            'actor_id' => $this->actor_id,
            'actor_public_id' => $this->actor?->public_id,
            'actor_name' => $this->whenLoaded('actor', fn () => $this->actor->name),
            'target_type' => $this->target_type,
            'target_id' => $this->target_id,
            'target_public_id' => AuditTargets::publicId($this->target_type, $this->target_id),
            'meta' => Audit::sanitizeMeta(is_array($this->meta) ? $this->meta : []),
            'ip' => $this->ip,
            'user_agent' => $this->user_agent,
            'created_at' => $this->created_at,
        ];
    }
}
