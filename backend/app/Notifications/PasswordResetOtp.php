<?php

namespace App\Notifications;

use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class PasswordResetOtp extends Notification
{
    public function __construct(
        public readonly string $otp,
        public readonly int $expiresInMinutes,
    ) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('Your CampusMarket password reset code')
            ->markdown('emails.password-reset-otp', [
                'name' => $notifiable->name,
                'otp' => $this->otp,
                'expiresInMinutes' => $this->expiresInMinutes,
                'resetUrl' => rtrim((string) config('app.frontend_url'), '/').'/reset-password',
            ]);
    }
}
