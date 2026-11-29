<?php

namespace Tests\Feature;

use Symfony\Component\Mailer\Exception\UnsupportedSchemeException;
use Symfony\Component\Mailer\Transport\Smtp\EsmtpTransport;
use Tests\TestCase;

class MailTransportConfigTest extends TestCase
{
    public function test_it_ships_a_supported_smtp_scheme(): void
    {
        $this->assertSame('smtp', config('mail.mailers.smtp.scheme'));
    }

    public function test_it_resolves_an_smtp_transport_without_connecting(): void
    {
        config([
            'mail.default' => 'smtp',
            'mail.mailers.smtp.scheme' => 'smtp',
            'mail.mailers.smtp.host' => '127.0.0.1',
            'mail.mailers.smtp.port' => 587,
        ]);

        app('mail.manager')->forgetMailers();

        $transport = app('mail.manager')->mailer('smtp')->getSymfonyTransport();

        $this->assertInstanceOf(EsmtpTransport::class, $transport);
    }

    public function test_it_rejects_the_unsupported_tls_scheme(): void
    {
        config([
            'mail.default' => 'smtp',
            'mail.mailers.smtp.scheme' => 'tls',
            'mail.mailers.smtp.host' => '127.0.0.1',
            'mail.mailers.smtp.port' => 587,
        ]);

        app('mail.manager')->forgetMailers();

        $this->expectException(UnsupportedSchemeException::class);

        app('mail.manager')->mailer('smtp')->getSymfonyTransport();
    }
}
