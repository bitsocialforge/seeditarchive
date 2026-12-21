import { cookies } from 'next/headers';
import { cache } from 'react';

export const interfaceCookie = 'seeditarchive-ui';

export const isOldInterface = cache(async () => (await cookies()).get(interfaceCookie)?.value === 'old');
