/// <reference types="astro/client" />

type KVNamespace = import('@cloudflare/workers-types').KVNamespace;

declare namespace App {
  interface Locals {}
}

declare namespace Cloudflare {
  interface Env {
    SHOP_ACCESS_TEAM?: string;
    SHOP_ACCESS_AUD?: string;
    SHOP_TEST_PUBLIC_KEY?: string;
    CONTACT_EMAIL?: string;
    CONTACT_SENDER_EMAIL?: string;
    SENDER_EMAIL?: string;
    RESEND_API_KEY?: string;
    TURNSTILE_SECRET_KEY?: string;
    NEWSLETTER_ENABLED?: string;
  }
}

interface Env {
  NEWSLETTER_ENABLED?: string;
  SESSION: KVNamespace;
  CONTACT_EMAIL: string;
  CONTACT_SENDER_EMAIL: string;
  SENDER_EMAIL: string;
  RESEND_API_KEY: string;
  TURNSTILE_SECRET_KEY: string;
  PUBLIC_TURNSTILE_SITE_KEY: string;
}

declare namespace NodeJS {
  interface ProcessEnv {
    CONTACT_EMAIL?: string;
    CONTACT_SENDER_EMAIL?: string;
    SENDER_EMAIL?: string;
    RESEND_API_KEY?: string;
    TURNSTILE_SECRET_KEY?: string;
    PUBLIC_TURNSTILE_SITE_KEY?: string;
  }
}
