<?php

namespace App\Http\Requests\Weddings;

use App\Concerns\WeddingValidationRules;
use App\Models\Wedding;
use App\Services\GuestStudioService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;

class UpdateWeddingRequest extends FormRequest
{
    use WeddingValidationRules;

    public function authorize(): bool
    {
        $wedding = $this->route('wedding');
        if (! $wedding instanceof Wedding) {
            return false;
        }

        if ($this->user() === null) {
            return false;
        }

        // Guest draft claim happens in the controller after plan checks.
        if ($wedding->user_id === null) {
            return app(GuestStudioService::class)->matches($this, $wedding);
        }

        return Gate::allows('update', $wedding);
    }

    protected function prepareForValidation(): void
    {
        $this->prepareWeddingBooleans();
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return $this->weddingRules(false);
    }
}
