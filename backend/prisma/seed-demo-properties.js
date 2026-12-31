import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../.env") });

const { prisma } = await import("../db.js");

const PLACEHOLDER_TITLES = [
  "modelm",
  "modelrn",
  "aa",
  "small house",
  "this is title",
  "demo",
];

const DEMO_PROPERTIES = [
  {
    title: "Modern 4-Bedroom Villa with Compound",
    propertyType: "villa",
    status: "sale",
    listingIntent: "sale",
    city: "Dire Dawa",
    area: "Sabian",
    subcity: "Sabian",
    locality: "Sabian",
    pincode: "3000",
    streetAddress: "Sabian Residential Area, Dire Dawa",
    fullAddress: "Sabian, Dire Dawa, Ethiopia",
    price: 14500000,
    areaSize: 320,
    bhk: "4",
    bedrooms: 4,
    bathrooms: 3,
    floors: 2,
    buildingStructure: "G+1",
    parking: true,
    garden: true,
    compound: true,
    balcony: true,
    kitchen: true,
    livingRoom: true,
    waterAvailable: true,
    electricityAvailable: true,
    amenities: ["Wi-Fi", "Air Conditioning", "Parking", "Garden", "Compound", "Water", "Electricity", "16m × 20m"],
    description:
      "Spacious G+1 modern family villa located in a quiet residential compound in Sabian, Dire Dawa. Features a bright living and dining area, fitted kitchen, master suite with balcony, shaded courtyard, 2-car parking, split AC units, high-speed fiber Wi-Fi, and 24/7 water tank backup.",
    images: [
      "https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80",
    ],
  },
  {
    title: "Executive 2-Bedroom Furnished Apartment",
    propertyType: "apartment",
    status: "rent",
    listingIntent: "rent",
    city: "Dire Dawa",
    area: "Kezira",
    subcity: "Kezira",
    locality: "Kezira",
    pincode: "3000",
    streetAddress: "Kezira Railway District, Dire Dawa",
    fullAddress: "Kezira, Dire Dawa, Ethiopia",
    price: 28000,
    monthlyRent: 28000,
    securityDeposit: 28000,
    areaSize: 110,
    bhk: "2",
    bedrooms: 2,
    bathrooms: 2,
    floors: 1,
    buildingStructure: "G+3",
    parking: false,
    garden: false,
    compound: true,
    balcony: true,
    kitchen: true,
    livingRoom: true,
    waterAvailable: true,
    electricityAvailable: true,
    amenities: ["Wi-Fi", "Air Conditioning", "Balcony", "Security", "Backup Generator / Solar", "Water", "Electricity", "10m × 11m"],
    description:
      "Move-in ready 2-bedroom apartment in the heart of Kezira, walking distance from cafes, banks, and the historic railway district. Includes air-conditioned bedrooms, private balcony, modern open kitchen, high-speed Wi-Fi, backup generator, and gated security.",
    images: [
      "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=80",
    ],
  },
  {
    title: "3-Bedroom Family House Near Main Road",
    propertyType: "house",
    status: "rent",
    listingIntent: "rent",
    city: "Dire Dawa",
    area: "Gendekore",
    subcity: "Gendekore",
    locality: "Gendekore",
    pincode: "3000",
    streetAddress: "Gendekore Main Road, Dire Dawa",
    fullAddress: "Gendekore, Dire Dawa, Ethiopia",
    price: 22000,
    monthlyRent: 22000,
    securityDeposit: 22000,
    areaSize: 180,
    bhk: "3",
    bedrooms: 3,
    bathrooms: 2,
    floors: 1,
    buildingStructure: "Ground Floor",
    parking: true,
    garden: false,
    compound: true,
    balcony: false,
    kitchen: true,
    livingRoom: true,
    waterAvailable: true,
    electricityAvailable: true,
    amenities: ["Parking", "Compound", "Kitchen", "Road Access", "Water", "Electricity", "12m × 15m"],
    description:
      "Well-maintained single-story family house in Gendekore with easy asphalt road access. Offers three comfortable bedrooms, a spacious living room, traditional and modern kitchens, private gated compound with parking, and reliable municipal water and electricity.",
    images: [
      "https://images.unsplash.com/photo-1568605114967-8130f3a36994?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1570129477492-45c003edd2be?auto=format&fit=crop&w=1200&q=80",
    ],
  },
  {
    title: "Prime Commercial Office & Retail Space",
    propertyType: "commercial",
    status: "rent",
    listingIntent: "rent",
    city: "Dire Dawa",
    area: "Megala",
    subcity: "Megala",
    locality: "Megala",
    pincode: "3000",
    streetAddress: "Megala Main Avenue, Dire Dawa",
    fullAddress: "Megala, Dire Dawa, Ethiopia",
    price: 45000,
    monthlyRent: 45000,
    securityDeposit: 45000,
    areaSize: 140,
    bhk: "0",
    bedrooms: 0,
    bathrooms: 2,
    floors: 1,
    buildingStructure: "G+2",
    parking: true,
    garden: false,
    compound: false,
    balcony: false,
    kitchen: false,
    livingRoom: false,
    waterAvailable: true,
    electricityAvailable: true,
    amenities: ["Wi-Fi", "Air Conditioning", "Parking", "Backup Generator / Solar", "Road Access", "Water", "Electricity", "10m × 14m"],
    description:
      "High-visibility commercial office and showroom space on a busy main avenue in Megala, Dire Dawa. Ideal for banks, clinics, tech offices, or retail showrooms, equipped with air conditioning, fiber Wi-Fi readiness, backup power, and customer parking.",
    images: [
      "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=1200&q=80",
    ],
  },
  {
    title: "Residential & Mixed-Use Corner Plot",
    propertyType: "land",
    status: "sale",
    listingIntent: "sale",
    city: "Dire Dawa",
    area: "Lagahar",
    subcity: "Lagahar",
    locality: "Lagahar",
    pincode: "3000",
    streetAddress: "Lagahar Developing Zone, Dire Dawa",
    fullAddress: "Lagahar, Dire Dawa, Ethiopia",
    price: 6800000,
    areaSize: 250,
    bhk: null,
    bedrooms: 0,
    bathrooms: 0,
    floors: 0,
    buildingStructure: null,
    parking: false,
    garden: false,
    compound: false,
    balcony: false,
    kitchen: false,
    livingRoom: false,
    waterAvailable: true,
    electricityAvailable: true,
    amenities: ["Water", "Electricity", "Road Access", "12.5m × 20m"],
    description:
      "Cleared, flat 250 m² corner plot in a rapidly developing neighborhood of Lagahar, Dire Dawa. Complete with verified title deed (Carta), direct road frontage, and immediate access to municipal water and three-phase electricity—ready for residential or G+2 mixed-use construction.",
    images: [
      "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=80",
    ],
  },
  {
    title: "Luxury 3-Bedroom Penthouse Suite",
    propertyType: "apartment",
    status: "sale",
    listingIntent: "sale",
    city: "Dire Dawa",
    area: "Kezira",
    subcity: "Kezira",
    locality: "Kezira",
    pincode: "3000",
    streetAddress: "Kezira Skyline Residence, Dire Dawa",
    fullAddress: "Kezira, Dire Dawa, Ethiopia",
    price: 9200000,
    areaSize: 195,
    bhk: "3",
    bedrooms: 3,
    bathrooms: 3,
    floors: 1,
    buildingStructure: "G+3",
    parking: true,
    garden: false,
    compound: true,
    balcony: true,
    kitchen: true,
    livingRoom: true,
    waterAvailable: true,
    electricityAvailable: true,
    amenities: ["Wi-Fi", "Air Conditioning", "Balcony", "Parking", "Backup Generator / Solar", "Water", "Electricity", "13m × 15m"],
    description:
      "Top-floor 3-bedroom penthouse offering panoramic views over Dire Dawa. Features an expansive wrap-around terrace, floor-to-ceiling windows, central air conditioning, modern cabinetry, high-speed Wi-Fi, elevator access with backup generator, and reserved covered parking.",
    images: [
      "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&w=1200&q=80",
    ],
  },
];

async function run() {
  const owner =
    (await prisma.user.findFirst({ where: { role: "seller" }, orderBy: { createdAt: "asc" } })) ||
    (await prisma.user.findFirst({ where: { role: "admin" }, orderBy: { createdAt: "asc" } }));

  if (!owner) {
    throw new Error("No seller or admin account found in database.");
  }
  console.log(`Using owner account: ${owner.name} (${owner.email}, role=${owner.role})`);

  // 1. Clean up placeholder test listings safely
  const candidates = await prisma.property.findMany({
    select: {
      id: true,
      title: true,
      _count: {
        select: {
          payments: true,
          leases: true,
          rentalApplications: true,
          tenantAppointments: true,
        },
      },
    },
  });

  let deletedCount = 0;
  let unpublishedCount = 0;
  for (const prop of candidates) {
    const normalized = prop.title.trim().toLowerCase();
    if (!PLACEHOLDER_TITLES.includes(normalized)) continue;

    const totalRelations =
      prop._count.payments +
      prop._count.leases +
      prop._count.rentalApplications +
      prop._count.tenantAppointments;

    if (totalRelations === 0) {
      await prisma.property.delete({ where: { id: prop.id } });
      deletedCount += 1;
      console.log(`Deleted placeholder: "${prop.title}"`);
    } else {
      await prisma.property.update({
        where: { id: prop.id },
        data: {
          isVerified: false,
          status: "pending",
          verificationStatus: "REJECTED",
        },
      });
      unpublishedCount += 1;
      console.log(`Unpublished placeholder (has ${totalRelations} linked record(s)): "${prop.title}"`);
    }
  }
  console.log(`Cleanup complete: ${deletedCount} deleted, ${unpublishedCount} unpublished.`);

  // 2. Idempotently upsert all 6 realistic Dire Dawa properties
  for (const data of DEMO_PROPERTIES) {
    const existing = await prisma.property.findFirst({
      where: { title: { equals: data.title, mode: "insensitive" } },
      select: { id: true },
    });

    if (existing) {
      await prisma.property.update({
        where: { id: existing.id },
        data: {
          ...data,
          isVerified: true,
          verificationStatus: "PUBLISHED",
          declarationsAccepted: true,
        },
      });
      console.log(`Updated: ${data.title}`);
    } else {
      await prisma.property.create({
        data: {
          ...data,
          sellerId: owner.id,
          isVerified: true,
          verificationStatus: "PUBLISHED",
          declarationsAccepted: true,
        },
      });
      console.log(`Created: ${data.title}`);
    }
  }

  // 3. Report live published category counts
  const published = await prisma.property.groupBy({
    by: ["propertyType"],
    where: { isVerified: true, status: { in: ["sale", "rent", "active"] } },
    _count: { _all: true },
  });
  console.log("Live published category counts:", JSON.stringify(published));
}

run()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
