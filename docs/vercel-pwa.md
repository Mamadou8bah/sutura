# Deploy the three React Native apps as PWAs

These are the existing Expo apps exported for the browser, with the same screens and live API. Keep the existing Next.js Vercel project for the website and staff dashboards. Create three additional Vercel projects from `Mamadou8bah/sutura`:

| App | Production URL | Root Directory |
| --- | --- | --- |
| Customer | https://sutura-customer.vercel.app | `ui/sutura-app` |
| Agent | https://sutura-agent.vercel.app | `ui/sutura-agent` |
| Merchant | https://sutura-merchant.vercel.app | `ui/merchant-app` |

For each project:

1. Choose **Other** as the framework. The app's `vercel.json` supplies install command `npm ci`, build command `npm run build`, and output directory `dist`.
2. In Root Directory settings, enable **Include source files outside of the Root Directory in the Build Step**. All three apps use `ui/shared`; exporting only the app directory will fail.
3. Use Node.js 22 (22.13 or newer), 24 (24.3 or newer), or 26. Set the public environment variable `EXPO_PUBLIC_API_BASE_URL=https://suturagambia.onrender.com` for Production and Preview. The build also uses that URL as its default. Never add database, ModemPay, Sentinel, signing or Firebase admin secrets to Vercel frontend variables.
4. Deploy. Use the actual assigned production domain if a suggested name is unavailable.
5. Deploy the updated Sutura backend. Its production configuration includes the three confirmed origins above without replacing existing allowed origins. To override those PWA origins, set `SUTURA_PWA_ORIGINS` in Render; add other explicit browser origins through `SUTURA_CORS_ALLOWED_ORIGINS`. Use comma-separated HTTPS origins with no trailing slashes:

   ```env
   SUTURA_PWA_ORIGINS=https://sutura-customer.vercel.app,https://sutura-agent.vercel.app,https://sutura-merchant.vercel.app
   ```

   Redeploy the backend after changing its environment. Preview domains need their own explicit origin if you want to sign in there. Do not allow all Vercel domains or use `*`.

## Install

On iPhone or iPad, open the appropriate URL in Safari, select **Share → Add to Home Screen**, and open the installed icon. On Android, use Chrome's **Install app / Add to Home screen** option. A new installation shows the existing first-launch introduction; saved sign-in and appearance belong to that browser/device and app origin.

## Browser capabilities

- Customer merchant-QR scanning and agent customer-QR scanning use the browser camera over HTTPS. Camera permission is required. Cash-out still requires a valid rotating customer QR; PWA hosting does not bypass server rules.
- Native Face ID/fingerprint unlock and native SecureStore do not transfer to a PWA. Browser sessions use the existing browser storage; native-only unlock options remain unavailable. Browser storage can be cleared or evicted by the OS.
- Native phone contacts are unavailable on browsers that do not support that access. Manual phone entry remains available.
- Keep the PWA open/visible when confirming a payment. Mobile browsers may suspend background JavaScript; once the backend accepts a queued transfer, server processing continues. After returning, Activity refreshes its confirmed state. Do not resubmit an interrupted payment before checking Activity.
- KYC opens the hosted Sentinel capture page. Return to the PWA and refresh verification after completing it.
- ModemPay opens hosted checkout. For a PWA-first deployment, set the backend's `MODEMPAY_WALLET_RETURN_URL` to the customer PWA HTTPS URL. This is a global provider return URL and also affects native callers. Returning from checkout does not confirm payment: the signed webhook and ledger settlement still determine the balance.
- Push notifications are deferred.

## Offline and updates

The worker caches only exported public static assets and an offline page. API responses, tokens, balances and money writes never enter its cache. Opening the app without a network shows a connection page; no offline payments or background write replay are provided. Existing encrypted browser snapshots are separate from service-worker caching and are cleared through the existing account sign-out logic.

HTML is fetched from the network. New service workers wait for existing app windows to close, avoiding forced reloads during a payment. Close and reopen all windows of that app to activate an update. Each Vercel project redeploys from GitHub when its app or shared sources change; include `ui/shared` in the project's watched/build inputs.

## Verify before presenting

Run `npm run build` and `npx tsc --noEmit` in each app, and `node --test ui/shared/pwa.test.cjs` from the repository root. Check `/manifest.webmanifest`, `/sw.js`, and `/pwa/apple-touch-icon.png` on each deployed domain. Sign in, check balance and Activity, and test camera permission denied/retry, scanner decoding and offline reopening on a real iPhone. Desktop/mobile browser emulation does not prove iPhone camera, Safari installation or background behavior.

References: [Expo PWAs](https://docs.expo.dev/guides/progressive-web-apps/), [Expo web publishing](https://docs.expo.dev/guides/publishing-websites/).
