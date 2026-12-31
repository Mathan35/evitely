<?php

namespace App\Notifications;

use App\Notifications\Concerns\QueuesMail;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class BusinessLoginInvite extends Notification implements ShouldQueue
{
    use QueuesMail;

    public function __construct(
        public string $setPasswordUrl,
        public string $loginUrl,
        public string $businessName,
    ) {}

    /**
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $name = $notifiable->name ?? 'there';
        $email = $notifiable->email ?? '';

        return $this->withPreferredMailer(
            (new MailMessage)
                ->subject('Your Invidora business login')
                ->greeting('Hi '.$name.',')
                ->line('An Invidora admin created a business account for '.$this->businessName.'.')
                ->line('Login email: '.$email)
                ->line('Set your password with the button below, then sign in to the studio.')
                ->action('Set password and continue', $this->setPasswordUrl)
                ->line('After your password is saved, sign in at '.$this->loginUrl)
                ->line('This set-password link expires after a short time. Ask Invidora to send a new login if it expires.'),
        );
    }
}
