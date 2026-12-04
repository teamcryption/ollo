import {
  getCurrentAuthContextAsyncLocalStorage,
  getCurrentDBAdapterAsyncLocalStorage,
  getRequestStateAsyncLocalStorage,
} from '@better-auth/core/context';

// Resolve Better Auth's lazy node:async_hooks import and context stores at Worker startup, so a
// cancelled request never owns this shared initialization (better-auth/better-auth#10315).
// Same as clyro's worker/auth-runtime.ts.
await Promise.all([
  getCurrentAuthContextAsyncLocalStorage(),
  getCurrentDBAdapterAsyncLocalStorage(),
  getRequestStateAsyncLocalStorage(),
]);
