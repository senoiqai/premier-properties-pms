export interface PostcodeLookupResult {
  postcode: string;
  outcode: string;
  incode: string;
  adminDistrict: string | null;
  region: string | null;
  country: string;
  latitude: number | null;
  longitude: number | null;
}

/**
 * UK Postcode lookup helper using postcodes.io (Requirement Clarification #04).
 */
export async function lookupUkPostcode(rawPostcode: string): Promise<PostcodeLookupResult> {
  const cleaned = rawPostcode.trim().toUpperCase().replace(/\s+/g, "");
  const res = await fetch(`https://api.postcodes.io/postcodes/${encodeURIComponent(cleaned)}`, {
    next: { revalidate: 86400 },
  });

  if (!res.ok) {
    throw new Error(`Postcode lookup failed (${res.status}) for ${rawPostcode}`);
  }

  const data = (await res.json()) as {
    status: number;
    result?: {
      postcode: string;
      outcode: string;
      incode: string;
      admin_district?: string;
      region?: string;
      country?: string;
      latitude?: number;
      longitude?: number;
    };
  };

  if (!data.result) {
    throw new Error(`Postcode ${rawPostcode} was not found`);
  }

  return {
    postcode: data.result.postcode,
    outcode: data.result.outcode,
    incode: data.result.incode,
    adminDistrict: data.result.admin_district ?? null,
    region: data.result.region ?? null,
    country: data.result.country ?? "United Kingdom",
    latitude: data.result.latitude ?? null,
    longitude: data.result.longitude ?? null,
  };
}
