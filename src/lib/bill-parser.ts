import { date } from "./validation";
import { brands } from "./brands";
export function parseBillText(text: string) {
  const labeled = (pattern: string) =>
    text
      .match(
        new RegExp(
          `(?:^|\\n)\\s*(?:${pattern})\\s*[:#=\\-]?\\s*([^\\n]+)`,
          "i",
        ),
      )?.[1]
      .trim() || "";
  const serial = labeled("serial(?:\\s*(?:number|no\\.?))?|s\\s*[/\\\\]\\s*n");
  const model = labeled("model(?:\\s*(?:number|no\\.?))?");
  const brand =
    labeled("brand") ||
    Object.keys(brands).find((b) => new RegExp(`\\b${b}\\b`, "i").test(text)) ||
    "";
  const dateText = labeled(
    "purchase\\s*date|invoice\\s*date|bill\\s*date|date",
  );
  let purchaseDate: string | null = null;
  const iso = dateText.match(/\b(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})\b/);
  const numeric = dateText.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})\b/);
  const named = dateText.match(
    /\b(\d{1,2})[\s/-]+([A-Za-z]{3,9})[\s,/-]+(\d{4})\b/,
  );
  if (iso)
    purchaseDate = `${iso[1]}-${iso[2].padStart(2, "0")}-${iso[3].padStart(2, "0")}`;
  else if (numeric)
    purchaseDate = `${numeric[3]}-${numeric[2].padStart(2, "0")}-${numeric[1].padStart(2, "0")}`;
  else if (named) {
    const month =
      [
        "jan",
        "feb",
        "mar",
        "apr",
        "may",
        "jun",
        "jul",
        "aug",
        "sep",
        "oct",
        "nov",
        "dec",
      ].indexOf(named[2].slice(0, 3).toLowerCase()) + 1;
    if (month)
      purchaseDate = `${named[3]}-${String(month).padStart(2, "0")}-${named[1].padStart(2, "0")}`;
  }
  if (!date.safeParse(purchaseDate).success) purchaseDate = null;
  const amount =
    labeled(
      "grand\\s*total|total\\s*(?:invoice\\s*)?(?:amount|value)|amount\\s*(?:paid|payable|due)|net\\s*(?:amount|payable)|purchase\\s*price",
    ) || labeled("total");
  const amountMatch = amount.match(
    /(?:INR|Rs\.?|USD|EUR|GBP|AED|[₹$€£])?\s*([\d,]+(?:\.\d{1,2})?)/i,
  );
  const purchasePrice = amountMatch
    ? Number(amountMatch[1].replaceAll(",", ""))
    : null;
  const currency = /\bUSD\b|\$/.test(amount)
    ? "USD"
    : /\bEUR\b|€/.test(amount)
      ? "EUR"
      : /\bGBP\b|£/.test(amount)
        ? "GBP"
        : /\bAED\b/.test(amount)
          ? "AED"
          : "INR";
  const retailerName =
    labeled("retailer(?:\\s*name)?|sold\\s*by|seller(?:\\s*name)?") ||
    [
      "Croma",
      "Reliance Digital",
      "Vijay Sales",
      "Amazon",
      "Flipkart",
      "Bajaj Electronics",
      "Electronics Mart India",
    ].find((name) => text.toLowerCase().includes(name.toLowerCase())) ||
    "";
  const category = /\b(?:voltage\s+)?stabili[sz]er\b/i.test(text)
    ? "STABILIZER"
    : /\b(?:ceiling|pedestal|table|exhaust|bldc)\s+fan\b/i.test(text)
      ? "FAN"
      : /washing\s*machine|front[ -]load/i.test(text)
        ? "WASHING_MACHINE"
        : /water\s*purifier|\bRO\s*\+?\s*UV\b/i.test(text)
          ? "WATER_PURIFIER"
          : /air\s*conditioner|split\s*AC|inverter\s*AC/i.test(text)
            ? "AC"
            : /refrigerator|fridge/i.test(text)
              ? "REFRIGERATOR"
              : /television|bravia|\boled\b|smart\s*tv/i.test(text)
                ? "TV"
                : /dishwasher|kettle|microwave/i.test(text)
                  ? "KITCHEN"
                  : /laptop|macbook|computer|smartphone|iphone/i.test(text)
                    ? "ELECTRONICS"
                    : "OTHER";
  return {
    brand,
    category,
    modelNumber: model,
    serialNumber: serial,
    purchaseDate,
    purchasePrice:
      purchasePrice !== null && Number.isFinite(purchasePrice)
        ? purchasePrice
        : null,
    currency,
    retailerName,
  };
}
