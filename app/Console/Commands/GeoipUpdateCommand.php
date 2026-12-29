<?php

namespace App\Console\Commands;

use GeoIp2\Database\Reader;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Http;

class GeoipUpdateCommand extends Command
{
    protected $signature = 'geoip:update';

    protected $description = 'Download the monthly IP-to-country file used to localize marketing pages';

    public function handle(): int
    {
        $target = (string) config('geoip.database');
        $temp = $target.'.'.getmypid().'.tmp';
        File::ensureDirectoryExists(dirname($target));

        // Early in a month the new file may not be published yet, so also try last month's.
        foreach ([now(), now()->subMonthNoOverflow()] as $date) {
            $url = str_replace('{month}', $date->format('Y-m'), (string) config('geoip.download_url'));

            try {
                $response = Http::timeout(90)->get($url);

                if (! $response->successful()) {
                    $this->warn("Not available ({$response->status()}): {$url}");

                    continue;
                }

                $body = $response->body();
                $data = str_starts_with($body, "\x1f\x8b") ? gzdecode($body) : $body;

                if (! is_string($data) || $data === '') {
                    throw new \RuntimeException('The download could not be unpacked.');
                }

                File::put($temp, $data);
                $this->verify($temp);

                // Keep the working file until its replacement has passed the check.
                if (! @rename($temp, $target)) {
                    throw new \RuntimeException("Could not write {$target}.");
                }

                $this->info('Country file updated ('.number_format(strlen($data) / 1048576, 1).' MB, '.$date->format('Y-m').').');

                return self::SUCCESS;
            } catch (\Throwable $e) {
                File::delete($temp);
                $this->warn($e->getMessage());
            }
        }

        $this->error('Country file was not updated. The previous file, if any, is still in use.');

        return self::FAILURE;
    }

    private function verify(string $path): void
    {
        $reader = new Reader($path);

        try {
            if ($reader->country('8.8.8.8')->country->isoCode !== 'US') {
                throw new \RuntimeException('The downloaded country file failed its check.');
            }
        } finally {
            $reader->close();
        }
    }
}
