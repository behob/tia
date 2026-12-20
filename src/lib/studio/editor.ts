import { env } from 'cloudflare:workers';
import { identity, protect } from '../shop/access';
import { readPages, paths } from './pages';
export async function loadEditor(request: Request, headers: Headers) {
  protect(headers);
  if (!(await identity(request, env)))
    return new Response('Sign in through Cloudflare Access.', { status: 403, headers });
  try {
    return await readPages(false, paths, true);
  } catch {
    return new Response('Page storage unavailable. Check studio migrations.', { status: 503, headers });
  }
}
