const { database, readBody, respondError, send, verify } = require('../../lib/backend');

module.exports = async function handler(req, res) {
    try {
        await verify(req, 'admin');
        if (req.method === 'GET') {
            const settings = await database(
                'app_settings',
                'id=eq.1&select=registration_enabled&limit=1'
            );
            if (!settings.length) throw new Error('De registratie-instelling ontbreekt. Voer het Supabase-schema opnieuw uit.');
            return send(res, 200, { enabled: settings[0].registration_enabled });
        }
        if (req.method === 'PATCH') {
            const body = readBody(req);
            if (typeof body.enabled !== 'boolean') {
                return send(res, 400, { error: 'Geef aan of registreren aan of uit moet staan.' });
            }
            const settings = await database('app_settings', 'id=eq.1&select=registration_enabled', {
                method: 'PATCH',
                prefer: 'return=representation',
                body: { registration_enabled: body.enabled }
            });
            if (!settings.length) throw new Error('De registratie-instelling ontbreekt. Voer het Supabase-schema opnieuw uit.');
            return send(res, 200, { enabled: settings[0].registration_enabled });
        }
        res.setHeader('Allow', 'GET, PATCH');
        return send(res, 405, { error: 'Deze methode wordt niet ondersteund.' });
    } catch (error) {
        return respondError(res, error);
    }
};
