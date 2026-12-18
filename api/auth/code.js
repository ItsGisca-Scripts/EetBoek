const {
    codeHash,
    createSession,
    database,
    readBody,
    respondError,
    sameSecret,
    send,
    verify
} = require('../../lib/backend');

module.exports = async function handler(req, res) {
    if (req.method !== 'PATCH') {
        res.setHeader('Allow', 'PATCH');
        return send(res, 405, { error: 'Deze methode wordt niet ondersteund.' });
    }
    try {
        const session = await verify(req, 'user');
        const body = readBody(req);
        const code = typeof body.code === 'string' ? body.code.trim() : '';
        if (code.length < 8 || code.length > 80) {
            return send(res, 400, { error: 'Je persoonlijke code moet minimaal 8 en maximaal 80 tekens bevatten.' });
        }
        if (process.env.ADMIN_CODE && sameSecret(code, process.env.ADMIN_CODE)) {
            return send(res, 409, { error: 'Je persoonlijke code mag niet gelijk zijn aan de beheerderscode.' });
        }

        const id = encodeURIComponent(session.sub);
        const hash = codeHash(code);
        const existing = await database(
            'diary_users',
            `code_hash=eq.${hash}&id=neq.${id}&select=id&limit=1`
        );
        if (existing.length) {
            return send(res, 409, { error: 'Deze code is al in gebruik. Kies een andere code.' });
        }

        const rows = await database(
            'diary_users',
            `id=eq.${id}&token_version=eq.${session.ver}&select=id,name,active,token_version`,
            {
                method: 'PATCH',
                prefer: 'return=representation',
                body: { code_hash: hash, token_version: session.ver + 1 }
            }
        );
        if (!rows.length) {
            return send(res, 401, { error: 'Je sessie is verlopen. Log opnieuw in.' });
        }
        return send(res, 200, { token: createSession('user', rows[0]) });
    } catch (error) {
        return respondError(res, error);
    }
};
