import type { Address } from '@/lib/types';

type LocatedAddress = { address: Partial<Address>; approximate: boolean };

export async function getCurrentAddress(): Promise<LocatedAddress> {
  if (!navigator.geolocation) {
    throw new Error('Trình duyệt này không hỗ trợ lấy vị trí. Hãy nhập địa chỉ thủ công.');
  }

  const position = await new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      timeout: 10_000,
      maximumAge: 60_000,
    });
  }).catch((error: GeolocationPositionError) => {
    if (error.code === 1) {
      throw new Error('Quyền vị trí bị từ chối. Hãy cho phép Vị trí cho trang này trong Chrome và kiểm tra Dịch vụ định vị trên máy.');
    }
    if (error.code === 3) {
      throw new Error('Lấy vị trí quá lâu. Hãy thử lại hoặc nhập địa chỉ thủ công.');
    }
    throw new Error('Thiết bị chưa xác định được vị trí. Hãy thử lại hoặc nhập địa chỉ thủ công.');
  });

  const { latitude, longitude } = position.coords;
  let primary: Partial<Address> = {};
  try {
    const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&addressdetails=1&accept-language=vi&lat=${latitude}&lon=${longitude}`, {
      signal: AbortSignal.timeout(5_000),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const place: { address?: Record<string, string> } = await response.json();
    if (!place.address) throw new Error('No address');
    const address = place.address;
    primary = {
      province: address.state ?? address.city ?? '',
      district: address.city_district ?? address.county ?? '',
      ward: address.suburb ?? address.village ?? '',
      street: [address.house_number, address.road].filter(Boolean).join(' '),
    };
    if (primary.district && primary.street) return { approximate: false, address: primary };
  } catch {
    // Continue with the other providers when Nominatim is unavailable.
  }
  // Both services are called from the device that obtained GPS permission.
    const [localityResult, streetResult] = await Promise.allSettled([
      fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=vi`, {
        signal: AbortSignal.timeout(8_000),
      }).then(async (response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json() as Promise<{
          principalSubdivision?: string;
          city?: string;
          locality?: string;
          localityInfo?: {
            administrative?: Array<{ name?: string; adminLevel?: number }>;
            informative?: Array<{ name?: string }>;
          };
        }>;
      }),
      fetch(`https://photon.komoot.io/reverse?lat=${latitude}&lon=${longitude}&lang=default&limit=5`, {
        signal: AbortSignal.timeout(8_000),
      }).then(async (response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json() as Promise<{
          features?: Array<{ properties?: { type?: string; name?: string; street?: string; county?: string; district?: string; city?: string; state?: string }; geometry?: { coordinates?: number[] } }>;
        }>;
      }),
    ]);

    const locality = localityResult.status === 'fulfilled' ? localityResult.value : undefined;
    const nearby = streetResult.status === 'fulfilled' ? streetResult.value.features ?? [] : [];
    const province = locality?.principalSubdivision ?? nearby[0]?.properties?.state ?? nearby[0]?.properties?.city ?? '';
    const ward = locality?.localityInfo?.administrative?.findLast((item) => item.adminLevel !== undefined && item.adminLevel > 4)?.name ?? locality?.locality ?? '';
    const oldDistrict = locality?.localityInfo?.informative?.find((item) => /^(Quận|Huyện|Thị xã)\s/i.test(item.name ?? ''))?.name;
    const photonDistrict = nearby.map((item) => item.properties?.county).find((name) => name && name !== province && name !== ward);
    const district = oldDistrict ?? photonDistrict ?? (locality?.city && locality.city !== province && locality.city !== ward ? locality.city : '');
    const road = nearby.find((item) => {
      const coordinates = item.geometry?.coordinates;
      if (!coordinates || !item.properties?.street && !(item.properties?.type === 'street' && item.properties.name)) return false;
      const meters = Math.hypot((coordinates[0] - longitude) * 109_000 * Math.cos(latitude * Math.PI / 180), (coordinates[1] - latitude) * 111_000);
      return meters <= 150;
    })?.properties;
    const street = road?.street ?? (road?.type === 'street' ? road.name : '') ?? '';
    if (!primary.province && !primary.district && !primary.ward && !primary.street && !province && !district && !ward && !street) {
      throw new Error('Đã lấy được vị trí nhưng các dịch vụ tìm địa chỉ đều không phản hồi. Hãy thử lại hoặc nhập địa chỉ thủ công.');
    }
    return { approximate: true, address: {
      province: primary.province || province,
      district: primary.district || district,
      ward: primary.ward || ward,
      street: primary.street || street,
    } };
}
