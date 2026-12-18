const {
    codeHash,
    database,
    isRecord,
    readBody,
    respondError,
    sameSecret,
    send
} = require('../../lib/backend');

async function registrationEnabled() {
    const settings = await database(
        'app_settings',
        'id=eq.1&select=registration_enabled&limit=1'
    );
    if (!settings.length) throw new Error('De registratie-instelling ontbreekt. Voer het Supabase-schema opnieuw uit.');
    return settings[0].registration_enabled === true;
}

module.exports = async function handler(req, res) {
    try {
        if (req.method === 'GET') {
            return send(res, 200, { enabled: await registrationEnabled() });
        }
        if (req.method !== 'POST') {
            res.setHeader('Allow', 'GET, POST');
            return send(res, 405, { error: 'Deze methode wordt niet ondersteund.' });
        }
        if (!await registrationEnabled()) {
            return send(res, 403, { error: 'Registreren is op dit moment niet mogelijk.' });
        }

        const body = readBody(req);
        if (!isRecord(body)) return send(res, 400, { error: 'Ongeldige registratie.' });
        const name = typeof body.name === 'string' ? body.name.trim() : '';
        const code = typeof body.code === 'string' ? body.code.trim() : '';
        if (!name || name.length > 80) {
            return send(res, 400, { error: 'Vul een naam in van maximaal 80 tekens.' });
        }
        if (code.length < 8 || code.length > 80) {
            return send(res, 400, { error: 'Je login code moet minimaal 8 en maximaal 80 tekens bevatten.' });
        }
        if (process.env.ADMIN_CODE && sameSecret(code, process.env.ADMIN_CODE)) {
            return send(res, 409, { error: 'Je login code mag niet gelijk zijn aan de beheerderscode.' });
        }

        const hash = codeHash(code);
        const existing = await database('diary_users', `code_hash=eq.${hash}&select=id&limit=1`);
        if (existing.length) {
            return send(res, 409, { error: 'Deze login code is al in gebruik. Kies een andere code.' });
        }

        await database('diary_users', '', {
            method: 'POST',
            body: { name, code_hash: hash, active: true, approved: false }
        });
        return send(res, 201, {
            message: 'Je registratie is ontvangen en wacht op goedkeuring van een beheerder.'
        });
    } catch (error) {
        return respondError(res, error);
    }
};
