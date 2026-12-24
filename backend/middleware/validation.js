export function parseStringArray(value, fieldName) {
  if (value === undefined || value === null || value === "") return [];
  if (Array.isArray(value)) return value.map(String);

  let parsed;
  try {
    parsed = JSON.parse(value);
  } catch {
    if (typeof value === "string") {
      return value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
    }
    throw new Error(`${fieldName} must be an array.`);
  }

  if (Array.isArray(parsed)) return parsed.map(String);
  throw new Error(`${fieldName} must be a JSON array or comma-separated string.`);
}

export function parseOptionalNumber(value, fieldName, { integer = false } = {}) {
  if (value === undefined || value === null || value === "") return null;
  const number = Number(value);
  if (!Number.isFinite(number) || (integer && !Number.isInteger(number))) {
    throw new Error(`${fieldName} must be a valid ${integer ? "integer" : "number"}.`);
  }
  return number;
}

export function normalizePhoneNumber(value) {
  const phone = String(value ?? "").trim();
  const digits = phone.replace(/\D/g, "");
  if (!/^\+?[0-9\s().-]+$/.test(phone) || digits.length < 7 || digits.length > 15) {
    throw new Error("Enter a valid phone number with 7 to 15 digits.");
  }
  return phone.replace(/[^\d+]/g, "");
}

export function normalizeUsername(value) {
  const username = String(value ?? "").trim().toLowerCase();
  if (!/^[a-z0-9._-]{3,40}$/.test(username)) {
    throw new Error("Username must be 3 to 40 characters and use only letters, numbers, dots, underscores, or hyphens.");
  }
  return username;
}

export function publicUser(user) {
  return {
    _id: user.id,
    id: user.id,
    name: user.name,
    username: user.username,
    email: user.email,
    role: user.role,
    phone: user.phone,
    address: user.address,
    profilePic: user.profilePic,
    status: user.status,
    emailVerified: user.emailVerified,
  };
}

export function publicProperty(row) {
  return {
    _id: row.id,
    id: row.id,
    title: row.title,
    description: row.description,
    price: Number(row.price),
    securityDeposit:
      row.securityDeposit === null ? null : Number(row.securityDeposit),
    maintenance: row.maintenance === null ? null : Number(row.maintenance),
    city: row.city,
    area: row.area,
    locality: row.area,
    pincode: row.pincode,
    propertyType: row.propertyType,
    bhk: row.bhk,
    bathrooms: row.bathrooms,
    areaSize: row.areaSize === null ? null : Number(row.areaSize),
    furnishing: row.furnishing,
    amenities: row.amenities,
    status: row.status,
    listingIntent:
      row.listingIntent || (["sale", "rent"].includes(row.status) ? row.status : "sale"),
    images: row.images,
    isVerified: row.isVerified,
    verificationStatus: row.verificationStatus,
    subcity: row.subcity,
    locality: row.locality || row.area,
    streetAddress: row.streetAddress,
    fullAddress: row.fullAddress,
    latitude: row.latitude === null || row.latitude === undefined ? null : Number(row.latitude),
    longitude: row.longitude === null || row.longitude === undefined ? null : Number(row.longitude),
    bedrooms: row.bedrooms,
    floors: row.floors,
    buildingStructure: row.buildingStructure,
    yearBuilt: row.yearBuilt,
    parking: row.parking,
    garden: row.garden,
    compound: row.compound,
    balcony: row.balcony,
    kitchen: row.kitchen,
    livingRoom: row.livingRoom,
    waterAvailable: row.waterAvailable,
    electricityAvailable: row.electricityAvailable,
    monthlyRent: row.monthlyRent === null || row.monthlyRent === undefined ? null : Number(row.monthlyRent),
    media: row.media,
    rooms: row.rooms,
    documents: row.documents ? row.documents.map((document) => ({
      id: document.id,
      documentType: document.documentType,
      fileName: document.fileName,
      referenceNumber: document.referenceNumber,
      createdAt: document.createdAt,
    })) : undefined,
    verification: row.verification,
    views: row.views,
    sellerId: row.sellerId,
    seller: {
      _id: row.seller.id,
      name: row.seller.name,
      email: row.seller.email,
      phone: row.seller.phone,
      profilePic: row.seller.profilePic,
      role: row.seller.role,
    },
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}
