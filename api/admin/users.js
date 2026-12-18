const {
    codeHash,
    database,
    isRecord,
    randomBytes,
    readBody,
    respondError,
    sameSecret,
    send,
    verify
} = require('../../lib/backend');

module.exports = async function handler(req, res) {
    try {
        await verify(req, 'admin');
        if (req.method === 'GET') {
            const users = await database(
                'diary_users',
                'select=id,name,active,approved,created_at&order=created_at.desc'
            );
            return send(res, 200, { users });
        }
        if (req.method === 'POST') {
            const body = readBody(req);
            const name = typeof body.name === 'string' ? body.name.trim() : '';
            if (!name || name.length > 80) {
                return send(res, 400, { error: 'Vul een naam in van maximaal 80 tekens.' });
            }
            const code = randomBytes(24).toString('base64url');
            const rows = await database('diary_users', 'select=id,name,active,approved,created_at', {
                method: 'POST',
                prefer: 'return=representation',
                body: { name, code_hash: codeHash(code), active: true, approved: true }
            });
            return send(res, 201, { user: rows[0], code });
        }
        if (req.method === 'DELETE') {
            const id = typeof req.query.id === 'string' ? req.query.id : '';
            if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
                return send(res, 400, { error: 'Ongeldige gebruiker.' });
            }
            const current = await database('diary_users', `id=eq.${id}&select=id,active,token_version&limit=1`);
            if (!current.length) return send(res, 404, { error: 'Gebruiker niet gevonden.' });
            if (req.query.permanent === 'true') {
                if (current[0].active) {
                    return send(res, 409, { error: 'Trek de gebruiker eerst in voordat je deze definitief verwijdert.' });
                }
                const deleted = await database(
                    'diary_users',
                    `id=eq.${id}&active=eq.false&select=id`,
                    { method: 'DELETE', prefer: 'return=representation' }
                );
                if (!deleted.length) {
                    return send(res, 409, { error: 'De gebruiker is niet meer ingetrokken en kan niet worden verwijderd.' });
                }
                return send(res, 200, { deleted: true });
            }
            const rows = await database('diary_users', `id=eq.${id}&select=id,name,active,created_at`, {
                method: 'PATCH',
                prefer: 'return=representation',
                body: { active: false, token_version: current[0].token_version + 1 }
            });
            return send(res, 200, { user: rows[0] });
        }
        if (req.method === 'PATCH') {
            const id = typeof req.query.id === 'string' ? req.query.id : '';
            if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
                return send(res, 400, { error: 'Ongeldige gebruiker.' });
            }
            const body = readBody(req);
            const current = await database(
                'diary_users',
                `id=eq.${id}&select=id,active,token_version&limit=1`
            );
            if (!current.length) return send(res, 404, { error: 'Gebruiker niet gevonden.' });
            if (body.approved === true) {
                if (!current[0].active) {
                    return send(res, 400, { error: 'Een ingetrokken gebruiker kan niet worden goedgekeurd.' });
                }
                const rows = await database('diary_users', `id=eq.${id}&select=id,name,active,approved,created_at`, {
                    method: 'PATCH',
                    prefer: 'return=representation',
                    body: { approved: true, token_version: current[0].token_version + 1 }
                });
                return send(res, 200, { user: rows[0] });
            }
            if (body.regenerateCode === true || Object.hasOwn(body, 'code')) {
                if (!current[0].active) {
                    return send(res, 400, { error: 'De code van een ingetrokken gebruiker kan niet worden gewijzigd.' });
                }
                const code = body.regenerateCode === true
                    ? randomBytes(24).toString('base64url')
                    : typeof body.code === 'string' ? body.code.trim() : '';
                if (code.length < 8 || code.length > 80) {
                    return send(res, 400, { error: 'De login code moet minimaal 8 en maximaal 80 tekens bevatten.' });
                }
                if (process.env.ADMIN_CODE && sameSecret(code, process.env.ADMIN_CODE)) {
                    return send(res, 409, { error: 'De login code mag niet gelijk zijn aan de beheerderscode.' });
                }
                const duplicate = await database(
                    'diary_users',
                    `code_hash=eq.${codeHash(code)}&id=neq.${id}&select=id&limit=1`
                );
                if (duplicate.length) {
                    return send(res, 409, { error: 'Deze code is al in gebruik. Kies een andere code.' });
                }
                const rows = await database('diary_users', `id=eq.${id}&select=id,name,active,approved,created_at,token_version`, {
                    method: 'PATCH',
                    prefer: 'return=representation',
                    body: { code_hash: codeHash(code), token_version: current[0].token_version + 1 }
                });
                return send(res, 200, { user: rows[0], code });
            }

            const name = typeof body.name === 'string' ? body.name.trim() : '';
            if (!name || name.length > 80) {
                return send(res, 400, { error: 'Vul een naam in van maximaal 80 tekens.' });
            }
            const rows = await database('diary_users', `id=eq.${id}&select=id,name,active,approved,created_at`, {
                method: 'PATCH',
                prefer: 'return=representation',
                body: { name }
            });
            return send(res, 200, { user: rows[0] });
        }
        res.setHeader('Allow', 'GET, POST, PATCH, DELETE');
        return send(res, 405, { error: 'Deze methode wordt niet ondersteund.' });
    } catch (error) {
        return respondError(res, error);
    }
};
