@component('mail::message')
# Hello {{ $name }} / Bonjour {{ $name }}

We received a request to reset your CampusMarket password. Use the verification code below to continue.

Nous avons reçu une demande de réinitialisation de votre mot de passe CampusMarket. Utilisez le code de vérification ci-dessous pour continuer.

@component('mail::panel')
## {{ $otp }}
@endcomponent

This code expires in **{{ $expiresInMinutes }} minutes**. Never share it with anyone.

Ce code expire dans **{{ $expiresInMinutes }} minutes**. Ne le partagez avec personne.

@component('mail::button', ['url' => $resetUrl])
Reset password / Réinitialiser le mot de passe
@endcomponent

If you did not request a password reset, you can ignore this email.

Si vous n'avez pas demandé de réinitialisation, vous pouvez ignorer cet e-mail.

Thanks / Merci,<br>
{{ config('app.name') }}
@endcomponent
