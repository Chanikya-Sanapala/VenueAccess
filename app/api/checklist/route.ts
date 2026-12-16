import { checklist, InputError } from '../../../lib/memory';
export const runtime = 'nodejs';
export async function POST(request: Request) {
  if (process.env.ACCESSLOOP_AUTH==='google') return Response.json({error:'Use the signed-in event operations workspace.'},{status:403});
  const host = request.headers.get('host') || '';
  const origin = request.headers.get('origin');
  const localHost = /^(?:127\.0\.0\.1|localhost|\[::1\])(?::\d{1,5})?$/i.test(host);
  if (!localHost || (origin !== null && origin !== 'http://' + host.toLowerCase())) {
    return Response.json({error:'Open the AccessLoop dashboard at its local address and try again.'},{status:403});
  }
  if (!request.headers.get('content-type')?.startsWith('application/json')) return Response.json({error:'Expected JSON.'},{status:415});
  try {
    const text = await request.text();
    if (text.length > 8000) return Response.json({error:'Input is too long.'},{status:413});
    let payload: unknown;
    try { payload=JSON.parse(text); } catch { throw new InputError('Invalid JSON.'); }
    return Response.json(await checklist(payload), {status:200,headers:{'Cache-Control':'no-store'}});
  } catch (err) {
    if (err instanceof InputError) return Response.json({error:err.message},{status:400});
    console.error('AccessLoop request failed:',err instanceof Error ? err.message : 'unknown');
    return Response.json({error:err instanceof Error && err.message.startsWith('Hindsight') ? err.message : 'Could not complete the request. Check the server configuration and try again.'},{status:502});
  }
}
