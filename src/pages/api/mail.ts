import { readPages } from '../../lib/studio/pages';
import { dubaiDay } from '../../lib/conversions';
import { captureEnquiry } from '../../lib/shop/demand';
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { handleForm } from '../../lib/formHandlers';
export const prerender = false;
export const POST: APIRoute = ({ request }) =>
  handleForm(
    request,
    env,
    fetch,
    async (ref, ids, date, studio) => {
      // Record acceptance separately so a failed lead insert can be reconciled with the inbox.
      await env.SHOP_DB.prepare('INSERT OR IGNORE INTO accepted_forms(reference,received) VALUES(?,?)')
        .bind(ref, dubaiDay())
        .run()
        .catch(() => console.error('Enquiry receipt unavailable', ref));
      const path = studio && (await readPages(false, [studio])).has(studio) ? studio : null;
      await captureEnquiry(env.SHOP_DB, ref, ids, date, path);
    },
    async (ref) => {
      const receipt = await env.SHOP_DB.prepare(
        "SELECT 1 FROM accepted_forms WHERE reference = ?1 UNION ALL SELECT 1 FROM enquiries WHERE reference = ?1 AND source = 'form' LIMIT 1",
      )
        .bind(ref)
        .first();
      return receipt !== null;
    },
  );
