const {
    database,
    isRecord,
    readBody,
    respondError,
    send,
    verify
} = require('../lib/backend');

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

module.exports = async function handler(req, res) {
    try {
        const session = await verify(req);

        if (req.method === 'GET') {
            await verify(req, 'admin');
            const bugs = await database(
                'bug_reports',
                'select=id,user_id,reporter_name,title,description,page_url,user_agent,status,created_at,fixed_at&order=status.asc,created_at.desc&limit=500'
            );
            return send(res, 200, { bugs });
        }

        if (req.method === 'POST') {
            const body = readBody(req);
            if (!isRecord(body)) {
                return send(res, 400, { error: 'Vul een titel en beschrijving in.' });
            }
            const title = typeof body.title === 'string' ? body.title.trim() : '';
            const description = typeof body.description === 'string' ? body.description.trim() : '';
            if (!title || title.length > 120 || !description || description.length > 4000) {
                return send(res, 400, { error: 'Vul een titel (maximaal 120 tekens) en beschrijving (maximaal 4000 tekens) in.' });
            }

            const rows = await database('bug_reports', 'select=id,title,description,status,created_at', {
                method: 'POST',
                prefer: 'return=representation',
                body: {
                    user_id: session.role === 'user' ? session.sub : null,
                    reporter_name: (session.name || 'Beheerder').slice(0, 80),
                    title,
                    description,
                    page_url: typeof body.pageUrl === 'string' ? body.pageUrl.slice(0, 500) : '',
                    user_agent: typeof body.userAgent === 'string' ? body.userAgent.slice(0, 500) : ''
                }
            });
            return send(res, 201, { bug: rows[0] });
        }

        if (req.method === 'PATCH') {
            await verify(req, 'admin');
            const id = typeof req.query.id === 'string' ? req.query.id : '';
            const body = readBody(req);
            if (!uuidPattern.test(id) || !isRecord(body) || body.status !== 'fixed') {
                return send(res, 400, { error: 'Ongeldige melding.' });
            }
            const rows = await database(
                'bug_reports',
                `id=eq.${id}&select=id,status,fixed_at`,
                {
                    method: 'PATCH',
                    prefer: 'return=representation',
                    body: { status: 'fixed', fixed_at: new Date().toISOString() }
                }
            );
            if (!rows.length) return send(res, 404, { error: 'Bugmelding niet gevonden.' });
            return send(res, 200, { bug: rows[0] });
        }

        res.setHeader('Allow', 'GET, POST, PATCH');
        return send(res, 405, { error: 'Deze methode wordt niet ondersteund.' });
    } catch (error) {
        return respondError(res, error);
    }
};