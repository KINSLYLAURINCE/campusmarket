@component('mail::message')
# Hello {{ $name }} / Bonjour {{ $name }}

An admin sign-in was requested for your CampusMarket account. Use the verification code below to finish signing in.

Une connexion administrateur a été demandée pour votre compte CampusMarket. Utilisez le code de vérification ci-dessous pour terminer la connexion.

@component('mail::panel')
## {{ $otp }}
@endcomponent

This code expires in **{{ $expiresInMinutes }} minutes**. Never share it with anyone.

Ce code expire dans **{{ $expiresInMinutes }} minutes**. Ne le partagez avec personne.

If you did not try to sign in, you can ignore this email and change your password.

Si vous n'avez pas tenté de vous connecter, vous pouvez ignorer cet e-mail et modifier votre mot de passe.

Thanks / Merci,<br>
{{ config('app.name') }}
@endcomponent
