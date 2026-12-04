type PaymentReleaseEnvironment = {
  PAYMENT_RELEASE_ORIGIN?: string;
  PAYMENT_RELEASE_ASSET_PREFIX?: string;
  PAYMENT_RELEASE_ENABLED?: string;
};

export function routePaymentRelease(
  request: Request,
  env: PaymentReleaseEnvironment,
  fetchAsset?: (request: Request) => Promise<Response>,
): Promise<Response | null>;
