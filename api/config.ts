import { sendJson, type ApiRequest, type ApiResponse } from './_lib/http.js';

export default function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  const checkoutUrl =
    process.env.LEMON_SQUEEZY_CHECKOUT_URL?.trim() ||
    process.env.VITE_LEMON_SQUEEZY_CHECKOUT_URL?.trim() ||
    '';

  sendJson(res, 200, {
    lemonSqueezyCheckoutUrl: checkoutUrl,
    hasGeminiKey: Boolean(
      process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
    ),
  });
}
