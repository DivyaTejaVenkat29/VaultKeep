type ClaimItem = {
  invoiceImageUrl?: string | null;
  serialStickerImageUrl?: string | null;
  serialNumber: string;
  purchaseDate: string;
  purchaseDateVerified?: boolean;
  brand: string;
  modelNumber: string;
  coverages: { isEstimate?: boolean; startDate?: string; endDate?: string }[];
};
export function claimReadiness(item: ClaimItem) {
  return [
    {
      key: "invoice",
      label: "Invoice attached",
      ready: Boolean(item.invoiceImageUrl),
      action: "Attach invoice",
    },
    {
      key: "identity",
      label: "Brand and model recorded",
      ready: Boolean(item.brand.trim() && item.modelNumber.trim()),
      action: "Review product details",
    },
    {
      key: "date",
      label: "Purchase date verified",
      ready: Boolean(item.purchaseDate && item.purchaseDateVerified),
      action: "Verify purchase date",
    },
    {
      key: "serial",
      label: "Serial number recorded",
      ready: Boolean(item.serialNumber.trim()),
      action: "Add serial number",
    },
    {
      key: "sticker",
      label: "Serial sticker attached",
      ready: Boolean(item.serialStickerImageUrl),
      action: "Upload sticker",
    },
    {
      key: "coverage",
      label: "Warranty terms verified",
      ready:
        item.coverages.length > 0 &&
        item.coverages.every(
          (c) => c.isEstimate === false && Boolean(c.startDate && c.endDate),
        ),
      action: "Verify warranty terms",
    },
  ];
}
