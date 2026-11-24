const CHAPA_API_URL = "https://api.chapa.co/v1";

export class ChapaApiError extends Error {
  constructor(message, status = 502, options = {}) {
    super(message, options);
    this.name = "ChapaApiError";
    this.status = status;
  }
}

export function isChapaConfigured() {
  return Boolean(process.env.CHAPA_SECRET_KEY?.trim());
}

async function chapaRequest(path, options = {}) {
  const secretKey = process.env.CHAPA_SECRET_KEY?.trim();
  if (!secretKey) {
    throw new ChapaApiError(
      "Chapa is not configured. Set CHAPA_SECRET_KEY in backend/.env, then restart the backend.",
      503,
    );
  }

  let response;
  try {
    response = await fetch(`${CHAPA_API_URL}${path}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
        ...options.headers,
      },
    });
  } catch (error) {
    throw new ChapaApiError("Unable to reach Chapa. Please try again.", 502, {
      cause: error,
    });
  }

  let result;
  try {
    result = await response.json();
  } catch (error) {
    throw new ChapaApiError("Chapa returned an invalid response.", 502, {
      cause: error,
    });
  }

  if (!response.ok || !result || typeof result !== "object") {
    if (response.status === 401) {
      throw new ChapaApiError(
        "Chapa rejected the API key. Replace CHAPA_SECRET_KEY with a valid key and ensure the Chapa account can accept payments.",
        502,
      );
    }

    const providerMessage =
      typeof result?.message === "string" ? result.message.trim() : "";
    throw new ChapaApiError(
      providerMessage
        ? `Chapa could not process the payment request: ${providerMessage}`
        : "Chapa could not process the payment request.",
      502,
    );
  }

  return result;
}

export async function initializeChapaPayment(details) {
  const result = await chapaRequest("/transaction/initialize", {
    method: "POST",
    body: JSON.stringify(details),
  });

  if (result.status !== "success" || !result.data?.checkout_url) {
    throw new ChapaApiError("Chapa could not start this payment.");
  }

  let checkoutUrl;
  try {
    checkoutUrl = new URL(result.data.checkout_url);
  } catch (error) {
    throw new ChapaApiError("Chapa returned an invalid checkout link.", 502, {
      cause: error,
    });
  }

  if (
    checkoutUrl.protocol !== "https:" ||
    (checkoutUrl.hostname !== "chapa.co" &&
      !checkoutUrl.hostname.endsWith(".chapa.co"))
  ) {
    throw new ChapaApiError("Chapa returned an invalid checkout link.");
  }

  return checkoutUrl.toString();
}

export async function verifyChapaPayment(txRef) {
  const result = await chapaRequest(
    `/transaction/verify/${encodeURIComponent(txRef)}`,
  );
  if (!result.data || typeof result.data !== "object") {
    throw new ChapaApiError("Chapa returned an invalid verification response.");
  }
  return result.data;
}
