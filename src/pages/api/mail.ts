import { markUncertain, reserveForm } from '../../lib/formReservations';
import { readPages } from '../../lib/studio/pages';
import { dubaiDay } from '../../lib/conversions';
import { captureEnquiry } from '../../lib/shop/requested-lines';
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { handleForm } from '../../lib/formHandlers';
export const prerender = false;
export const POST: APIRoute = ({ request }) =>
  handleForm(
    request,
    env,
    fetch,
    async (ref, lines, date, studio) => {
      // Record acceptance separately so a failed lead insert can be reconciled with the inbox.
      await env.SHOP_DB.prepare('INSERT OR IGNORE INTO accepted_forms(reference,received) VALUES(?,?)')
        .bind(ref, dubaiDay())
        .run()
        .catch(() => console.error('Enquiry receipt unavailable', ref));
      const path = studio && (await readPages(false, [studio])).has(studio) ? studio : null;
      await captureEnquiry(env.SHOP_DB, ref, lines, date, path);
    },
    (ref) => reserveForm(env.SHOP_DB, ref),
    (ref) => markUncertain(env.SHOP_DB, ref),
  );
