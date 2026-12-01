import type { Config } from '@netlify/functions';
import { endpoint } from '../../src/server/http.ts';
import { meSeen } from '../../src/server/routes/away.ts';

export default endpoint('me.seen', meSeen);

export const config: Config = { path: '/api/v1/me/seen' };
