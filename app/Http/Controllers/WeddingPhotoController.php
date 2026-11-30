<?php

namespace App\Http\Controllers;

use App\Http\Requests\Weddings\StorePhotoRequest;
use App\Models\Wedding;
use App\Models\WeddingPhoto;
use App\Services\ImageUploadService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;

class WeddingPhotoController extends Controller
{
    public function store(StorePhotoRequest $request, Wedding $wedding, ImageUploadService $images): RedirectResponse
    {
        $path = $images->store($request->file('photo'), 'weddings/'.$wedding->id);
        $isFirst = ! $wedding->photos()->exists();

        $photo = $wedding->photos()->create([
            'path' => $path,
            'caption' => $request->validated('caption'),
            'sort_order' => (int) $wedding->photos()->max('sort_order') + 1,
            'is_cover' => $isFirst,
        ]);

        if ($isFirst && $wedding->cover_image === null) {
            $wedding->cover_image = $path;
            $wedding->save();
        }

        $url = $photo->url();

        if ($request->boolean('as_hero')) {
            $wedding->loadMissing('setting');
            $setting = $wedding->setting()->firstOrCreate([]);
            $details = is_array($setting->details) ? $setting->details : [];
            $details['hero_image'] = $url;
            $setting->details = $details;
            $setting->save();
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Photo added.']);
        Inertia::flash('uploaded_photo', [
            'id' => $photo->id,
            'url' => $url,
        ]);

        return back();
    }

    public function update(Request $request, Wedding $wedding, WeddingPhoto $photo): RedirectResponse
    {
        abort_unless($photo->event_id === $wedding->id, 404);
        Gate::authorize('update', $photo);

        $data = $request->validate([
            'caption' => ['nullable', 'string', 'max:180'],
        ]);

        $photo->update($data);

        return back();
    }

    public function cover(Wedding $wedding, WeddingPhoto $photo): RedirectResponse
    {
        abort_unless($photo->event_id === $wedding->id, 404);
        Gate::authorize('update', $photo);

        $wedding->photos()->update(['is_cover' => false]);
        $photo->is_cover = true;
        $photo->save();
        $wedding->cover_image = $photo->path;
        $wedding->save();

        return back();
    }

    public function reorder(Request $request, Wedding $wedding): RedirectResponse
    {
        Gate::authorize('update', $wedding);

        $ids = $request->validate([
            'ids' => ['required', 'array'],
            'ids.*' => ['integer'],
        ])['ids'];

        foreach (array_values($ids) as $index => $id) {
            $wedding->photos()->whereKey($id)->update(['sort_order' => $index + 1]);
        }

        return back();
    }

    public function destroy(Wedding $wedding, WeddingPhoto $photo): RedirectResponse
    {
        abort_unless($photo->event_id === $wedding->id, 404);
        Gate::authorize('delete', $photo);
        $photo->delete();

        if ($wedding->cover_image === $photo->path) {
            $next = $wedding->photos()->first();
            $wedding->cover_image = $next?->path;
            $wedding->save();
            if ($next) {
                $next->is_cover = true;
                $next->save();
            }
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Photo removed.']);

        return back();
    }

    public function storeOwnCard(Request $request, Wedding $wedding, ImageUploadService $images): RedirectResponse|JsonResponse
    {
        Gate::authorize('update', $wedding);

        $request->validate([
            'photo' => ['nullable', 'file', 'mimes:jpg,jpeg,png,webp', 'max:15360'],
            'photos' => ['nullable', 'array', 'max:4'],
            'photos.*' => ['file', 'mimes:jpg,jpeg,png,webp', 'max:15360'],
        ], [
            'photo.mimes' => 'Upload a JPEG, PNG, or WebP image. PDF and other files are not allowed.',
            'photos.*.mimes' => 'Upload JPEG, PNG, or WebP images. PDF and other files are not allowed.',
            'photo.max' => 'Each card image must be 15 MB or smaller.',
            'photos.*.max' => 'Each card image must be 15 MB or smaller.',
        ]);

        $files = array_values(array_filter([
            ...($request->file('photos') ?? []),
            $request->file('photo'),
        ]));

        if ($files === []) {
            throw \Illuminate\Validation\ValidationException::withMessages([
                'photo' => 'Choose at least one image.',
            ]);
        }

        $current = $this->ownCardImages($wedding);
        $room = 4 - count($current);
        if ($room <= 0) {
            throw \Illuminate\Validation\ValidationException::withMessages([
                'photo' => 'You can upload up to 4 card images.',
            ]);
        }

        foreach (array_slice($files, 0, $room) as $file) {
            $current[] = $this->storeOwnCardFile($file, 'weddings/'.$wedding->id.'/own-card');
        }
        $saved = $this->writeOwnCardImages($wedding, $current);

        if ($request->expectsJson()) {
            return response()->json(['images' => $saved]);
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Card image added.']);
        Inertia::flash('own_card_images', $saved);

        return back();
    }

    public function destroyOwnCard(Request $request, Wedding $wedding): RedirectResponse|JsonResponse
    {
        Gate::authorize('update', $wedding);

        $data = $request->validate([
            'index' => ['nullable', 'integer', 'min:0', 'max:3'],
            'url' => ['nullable', 'string', 'max:2000'],
        ]);

        $current = $this->ownCardImages($wedding);
        $url = trim((string) ($data['url'] ?? ''));
        if ($url !== '') {
            $current = array_values(array_filter($current, fn (string $item) => $item !== $url));
        } elseif (isset($data['index']) && array_key_exists((int) $data['index'], $current)) {
            array_splice($current, (int) $data['index'], 1);
        }
        $saved = $this->writeOwnCardImages($wedding, $current);

        if ($request->expectsJson()) {
            return response()->json(['images' => $saved]);
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Card image removed.']);
        Inertia::flash('own_card_images', $saved);

        return back();
    }

    /**
     * Phone photos are often larger than the shared gallery limit and must load
     * on the same host the guest is viewing, so the URL stays root-relative.
     */
    private function storeOwnCardFile(\Illuminate\Http\UploadedFile $file, string $directory): string
    {
        $mime = (string) $file->getMimeType();
        $allowed = [
            'image/jpeg' => 'jpg',
            'image/jpg' => 'jpg',
            'image/pjpeg' => 'jpg',
            'image/png' => 'png',
            'image/webp' => 'webp',
        ];
        if (! isset($allowed[$mime])) {
            throw \Illuminate\Validation\ValidationException::withMessages([
                'photo' => 'Upload a JPEG, PNG, or WebP image. PDF and other files are not allowed.',
            ]);
        }
        if ($file->getSize() > 15 * 1024 * 1024) {
            throw \Illuminate\Validation\ValidationException::withMessages([
                'photo' => 'Each card image must be 15 MB or smaller.',
            ]);
        }

        $name = \Illuminate\Support\Str::uuid()->toString().'.'.$allowed[$mime];
        $path = $file->storeAs($directory, $name, 'public');

        return '/storage/'.ltrim((string) $path, '/');
    }

    /**
     * @return list<string>
     */
    private function ownCardImages(Wedding $wedding): array
    {
        $wedding->loadMissing('setting');
        $details = is_array($wedding->setting?->details) ? $wedding->setting->details : [];
        $raw = $details['own_card_images'] ?? '[]';
        $parsed = is_string($raw) ? json_decode($raw, true) : $raw;
        if (! is_array($parsed)) {
            return [];
        }

        return array_values(array_slice(array_filter($parsed, fn ($item) => is_string($item) && $item !== ''), 0, 4));
    }

    /**
     * @param  list<string>  $images
     * @return list<string>
     */
    private function writeOwnCardImages(Wedding $wedding, array $images): array
    {
        $images = array_values(array_slice($images, 0, 4));
        $setting = $wedding->setting()->firstOrCreate([]);
        $details = is_array($setting->details) ? $setting->details : [];
        $details['own_card_images'] = json_encode($images);
        $setting->details = $details;
        $setting->save();

        return $images;
    }
}
