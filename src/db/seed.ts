import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "./index";
import {
  users,
  households,
  members,
  appliances,
  coverages,
  serviceLogs,
} from "./schema";
import { addMonths, warrantyStatus } from "../lib/warranty";
import { brandSupport } from "../lib/brands";
export async function seed() {
  if (
    db.select().from(users).where(eq(users.email, "demo@vaultkeep.local")).get()
  )
    return;
  const now = new Date(),
    today = now.toISOString().slice(0, 10);
  const date = (offset: number) =>
    new Date(now.getTime() + offset * 86400000).toISOString().slice(0, 10);
  const uid = randomUUID(),
    hid = randomUUID();
  const samples = [
    {
      id: "daikin",
      name: "Living Room Split AC",
      brand: "Daikin",
      category: "AC",
      room: "Living Room",
      model: "FTKM50U",
      serial: "DKN-2025-8A4721",
      price: 48990,
      purchase: addMonths(date(18), -12),
      components: [
        ["Comprehensive Unit", 12],
        ["PCB", 60],
        ["Inverter Compressor", 120],
      ],
    },
    {
      id: "lg",
      name: "Front-Load Washing Machine",
      brand: "LG",
      category: "WASHING_MACHINE",
      room: "Utility Room",
      model: "FHM1408BDL",
      serial: "LG-WM-4082-9716",
      price: 36990,
      purchase: addMonths(today, -8),
      components: [
        ["Comprehensive Unit", 24],
        ["Direct Drive Motor", 120],
      ],
    },
    {
      id: "kent",
      name: "Grand Plus Water Purifier",
      brand: "Kent",
      category: "WATER_PURIFIER",
      room: "Kitchen",
      model: "Grand Plus RO+UV",
      serial: "KNT-RO-9347-2261",
      price: 18900,
      purchase: addMonths(date(-20), -12),
      components: [
        ["Comprehensive Unit", 12],
        ["Extended AMC", 24],
      ],
    },
    {
      id: "sony",
      name: "Bravia OLED TV",
      brand: "Sony",
      category: "TV",
      room: "Living Room",
      model: "XR-55A80L",
      serial: "SNY-A80L-719204",
      price: 139990,
      purchase: addMonths(today, -6),
      components: [
        ["Comprehensive Unit", 24],
        ["Display Panel", 36],
      ],
    },
    {
      id: "bosch",
      name: "Serie 6 Dishwasher",
      brand: "Bosch",
      category: "KITCHEN",
      room: "Kitchen",
      model: "SMS6HVI00I",
      serial: "BSH-DW-6208-1147",
      price: 56990,
      purchase: addMonths(today, -10),
      components: [
        ["Comprehensive Unit", 24],
        ["Inner Tub", 120],
      ],
    },
    {
      id: "apple",
      name: "MacBook Pro 14-inch",
      brand: "Apple",
      category: "ELECTRONICS",
      room: "Study",
      model: "MacBook Pro M4",
      serial: "APL-M4-29X7K3",
      price: 169900,
      purchase: addMonths(today, -3),
      components: [
        ["Limited Warranty", 12],
        ["AppleCare+ (sample)", 36],
      ],
    },
  ];
  db.transaction((tx) => {
    tx.insert(users)
      .values({
        id: uid,
        name: "Alex Morgan",
        email: "demo@vaultkeep.local",
        planTier: "FREE",
        vaultToken: randomUUID(),
        createdAt: now.toISOString(),
      })
      .run();
    tx.insert(households)
      .values({
        id: hid,
        name: "Home · Hyderabad",
        ownerId: uid,
        inviteCode: randomUUID(),
      })
      .run();
    tx.insert(members)
      .values({
        id: randomUUID(),
        userId: uid,
        householdId: hid,
        role: "OWNER",
        joinedAt: now.toISOString(),
      })
      .run();
    for (const s of samples) {
      const id = randomUUID(),
        support = brandSupport(s.brand);
      tx.insert(appliances)
        .values({
          id,
          householdId: hid,
          createdById: uid,
          name: s.name,
          brand: s.brand,
          category: s.category,
          roomLocation: s.room,
          modelNumber: s.model,
          serialNumber: s.serial,
          purchasePrice: s.price,
          purchaseDate: s.purchase,
          purchaseDateVerified: true,
          currency: "INR",
          retailerName: s.id === "apple" ? "Apple Store" : "Croma · Hyderabad",
          invoiceImageUrl: `/samples/${s.id}-invoice.svg`,
          serialStickerImageUrl: `/samples/${s.id}-serial.svg`,
          productImageUrl: `/samples/${s.id}.svg`,
          brandSupportUrl: support?.url || "",
          brandSupportPhone: support?.phone || "",
          brandSupportEmail: support?.email || "",
          notes:
            "Demo record. Documents, serial numbers, prices and coverage are illustrative, not proof of purchase.",
          createdAt: now.toISOString(),
          updatedAt: now.toISOString(),
        })
        .run();
      for (const [name, months] of s.components) {
        const end = addMonths(s.purchase, Number(months));
        tx.insert(coverages)
          .values({
            id: randomUUID(),
            applianceId: id,
            componentName: String(name),
            durationMonths: Number(months),
            startDate: s.purchase,
            endDate: end,
            status: warrantyStatus(end),
            isEstimate: false,
          })
          .run();
      }
      if (s.id === "kent") {
        tx.insert(serviceLogs)
          .values({
            id: randomUUID(),
            applianceId: id,
            serviceDate: date(-75),
            serviceType: "ROUTINE_SERVICE",
            technicianOrVendor: "Kent authorised service · Ramesh",
            cost: 1450,
            notes: "Sediment and carbon filters replaced. TDS checked: 85 ppm.",
            nextServiceDate: date(15),
          })
          .run();
        tx.insert(serviceLogs)
          .values({
            id: randomUUID(),
            applianceId: id,
            serviceDate: date(-160),
            serviceType: "AMC_RENEWAL",
            technicianOrVendor: "Kent Care",
            cost: 3200,
            notes:
              "Annual maintenance plan renewed; two routine visits included.",
          })
          .run();
      }
    }
  });
  console.log("Seeded six appliances in the demo household.");
}
