/**
 * Samsara API 辅助函数
 * 在开发环境直接调用 Samsara API（可能有 CORS 问题）
 * 在生产环境通过 /api/samsara 代理调用
 */



export interface SamsaraVehicle {
  id: string;
  name: string;
  location: {
    latitude: number;
    longitude: number;
    speed?: number;
    heading?: number;
  };
  time?: string;
}

export interface SamsaraResponse {
  success: boolean;
  data: SamsaraVehicle[];
  error?: string;
  timestamp?: string;
}

import { fetchSamsaraData } from "@/actions/samsara";
import { supabase } from "@/integrations/supabase/client";

/**
 * 演示车辆：vehicles.samsara_id 以 "demo-" 开头的车不在 Samsara 里，
 * 位置取 driver_locations 里这辆车最新的一条，固定显示在地图上。
 * 没有演示车辆时返回空数组，不影响真实车辆。
 */
async function fetchDemoVehicleLocations(): Promise<SamsaraVehicle[]> {
  try {
    const { data: vehicles } = await supabase
      .from("vehicles")
      .select("id, name, samsara_id")
      .like("samsara_id", "demo-%");
    if (!vehicles?.length) return [];
    const { data: locs } = await (supabase.from as any)("driver_locations")
      .select("vehicle_id, lat, lng, speed_kmh, heading, recorded_at")
      .in("vehicle_id", vehicles.map((v: any) => v.id))
      .order("recorded_at", { ascending: false });
    const result: SamsaraVehicle[] = [];
    for (const v of vehicles as any[]) {
      const loc = (locs || []).find((l: any) => l.vehicle_id === v.id);
      if (!loc) continue;
      result.push({
        id: v.samsara_id,
        name: v.name,
        location: {
          latitude: Number(loc.lat),
          longitude: Number(loc.lng),
          speed: loc.speed_kmh ?? 0,
          heading: loc.heading ?? 0,
        },
        time: loc.recorded_at,
      });
    }
    return result;
  } catch {
    return [];
  }
}

/**
 * 获取 Samsara 车辆位置
 * 通过 TanStack Server Function 在服务端安全获取数据
 */
export async function fetchSamsaraVehicles(): Promise<SamsaraResponse> {
  const demo = await fetchDemoVehicleLocations();
  try {
    console.log('🔄 尝试通过 Server Function 获取 Samsara 数据...');
    const result = await fetchSamsaraData();

    if (result.success) {
      console.log('✅ Server Function 获取成功');
      // 关键修复：DispatchMapWidget 期望数据在 data 字段中，且包含位置信息
      return {
        success: true,
        data: [...((result as any).locations || []), ...demo],
        timestamp: new Date().toISOString()
      };
    } else {
      console.error('❌ Server Function 返回错误:', result.error);
      if (demo.length) return { success: true, data: demo, timestamp: new Date().toISOString() };
      return {
        success: false,
        data: [],
        error: (result as any).error
      };
    }
  } catch (error) {
    console.error('❌ Server Function 调用异常:', error);
    if (demo.length) return { success: true, data: demo, timestamp: new Date().toISOString() };
    return {
      success: false,
      data: [],
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}
