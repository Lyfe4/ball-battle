import type { Config } from '@netlify/functions';
import { endpoint } from '../../src/server/http.ts';
import { meAway } from '../../src/server/routes/away.ts';

export default endpoint('me.away', meAway);

export const config: Config = { path: '/api/v1/me/away' };
