import type { Address } from '@/lib/types';

export async function getCurrentAddress(): Promise<Partial<Address>> {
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

  let place: { address?: Record<string, string> };
  try {
    const { latitude, longitude } = position.coords;
    const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    place = await response.json();
    if (!place.address) throw new Error('No address');
  } catch {
    throw new Error('Đã lấy được vị trí nhưng không tìm được địa chỉ. Hãy thử lại hoặc nhập địa chỉ thủ công.');
  }

  const address = place.address!;
  return {
    province: address.state ?? address.city ?? '',
    district: address.city_district ?? address.county ?? '',
    ward: address.suburb ?? address.village ?? '',
    street: [address.house_number, address.road].filter(Boolean).join(' '),
  };
}
