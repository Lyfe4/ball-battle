import type { Config } from '@netlify/functions';
import { endpoint } from '../../src/server/http.ts';
import { meRoutes } from '../../src/server/routes/me.ts';

export default endpoint('me', meRoutes);

export const config: Config = { path: ['/api/v1/me', '/api/v1/me/progress'] };
