import { createClient } from '@supabase/supabase-js';
import { Order, OrderStatus } from '../data/pickles';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim(); const supabaseUrl = rawUrl.startsWith('http') ? rawUrl : 'https://xbyeplhwaasqrmalshbl.supabase.co';
const rawKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim(); const supabaseAnonKey = (rawKey.startsWith('sb_') || rawKey.startsWith('eyJ')) ? rawKey : 'sb_publishable_ejqQz0kdUKNZkNMcaI3Oog_sgf4HyXB';

export const supabase =
  supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey) : null;

export interface StoreConfig {
  upiId?: string;
  prices?: Record<string, number>;
  outOfStock?: Record<string, boolean>;
  adminAccount?: any;
}

// Helper to map DB row (snake_case) to Order (camelCase)
export function mapOrderFromDb(row: any): Order {
  return {
    orderId: row.order_id,
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    pincode: row.pincode,
    deliveryAddress: row.delivery_address,
    items: row.items,
    total: row.total,
    paymentMethod: row.payment_method,
    codFee: row.cod_fee ?? undefined,
    status: row.status,
    createdAt: row.created_at,
  };
}

// Helper to map Order (camelCase) to DB row (snake_case)
export function mapOrderToDb(order: Order) {
  return {
    order_id: order.orderId,
    customer_name: order.customerName,
    customer_phone: order.customerPhone,
    pincode: order.pincode,
    delivery_address: order.deliveryAddress,
    items: order.items,
    total: order.total,
    payment_method: order.paymentMethod,
    cod_fee: order.codFee ?? null,
    status: order.status,
    created_at: order.createdAt || new Date().toISOString(),
  };
}

// Get store config with localStorage fallback
export async function getStoreConfig(): Promise<StoreConfig> {
  try {
    if (supabase) {
      const { data, error } = await supabase
        .from('store_config')
        .select('*')
        .eq('id', 'main')
        .single();
      if (!error && data) {
        return {
          upiId: (data.upi_id ?? localStorage.getItem('pavani_upi_id')) || 'pavanipickles@upi',
          prices: data.prices ?? JSON.parse(localStorage.getItem('pavani_pickle_overrides') || '{}'),
          outOfStock: data.out_of_stock ?? {},
          adminAccount: data.admin_account ?? null,
        };
      }
    }
  } catch (err) {
    console.warn('Supabase getStoreConfig failed, using localStorage fallback', err);
  }

  // Fallback to localStorage
  let prices: Record<string, number> = {};
  let outOfStock: Record<string, boolean> = {};
  try {
    const savedOverrides = localStorage.getItem('pavani_pickle_overrides');
    if (savedOverrides) {
      const parsed = JSON.parse(savedOverrides);
      for (const [k, v] of Object.entries(parsed)) {
        if (v && typeof v === 'object') {
          if ('price' in v && typeof (v as any).price === 'number') {
            prices[k] = (v as any).price;
          }
          if ('isOutOfStock' in v) {
            outOfStock[k] = Boolean((v as any).isOutOfStock);
          }
        }
      }
    }
  } catch {}

  return {
    upiId: localStorage.getItem('pavani_upi_id') || 'pavanipickles@upi',
    prices,
    outOfStock,
    adminAccount: null,
  };
}

// Save store config patch with localStorage fallback
export async function saveStoreConfig(patch: Partial<StoreConfig>): Promise<void> {
  try {
    if (patch.upiId !== undefined) {
      localStorage.setItem('pavani_upi_id', patch.upiId);
    }
    if (patch.prices || patch.outOfStock) {
      const currentOverrides: Record<string, { price?: number; isOutOfStock?: boolean }> = {};
      try {
        const existing = localStorage.getItem('pavani_pickle_overrides');
        if (existing) Object.assign(currentOverrides, JSON.parse(existing));
      } catch {}

      if (patch.prices) {
        for (const [k, v] of Object.entries(patch.prices)) {
          currentOverrides[k] = { ...currentOverrides[k], price: v };
        }
      }
      if (patch.outOfStock) {
        for (const [k, v] of Object.entries(patch.outOfStock)) {
          currentOverrides[k] = { ...currentOverrides[k], isOutOfStock: v };
        }
      }
      localStorage.setItem('pavani_pickle_overrides', JSON.stringify(currentOverrides));
    }
  } catch (err) {
    console.error('LocalStorage saveStoreConfig failed', err);
  }

  try {
    if (supabase) {
      const dbPatch: Record<string, any> = { id: 'main' };
      if (patch.upiId !== undefined) dbPatch.upi_id = patch.upiId;
      if (patch.prices !== undefined) dbPatch.prices = patch.prices;
      if (patch.outOfStock !== undefined) dbPatch.out_of_stock = patch.outOfStock;
      if (patch.adminAccount !== undefined) dbPatch.admin_account = patch.adminAccount;

      const { error } = await supabase
        .from('store_config')
        .upsert(dbPatch, { onConflict: 'id' });
      if (error) {
        console.error('Supabase saveStoreConfig error:', error);
      }
    }
  } catch (err) {
    console.warn('Supabase saveStoreConfig failed', err);
  }
}

// Create order: insert into orders and append order.orderId to localStorage (pavani_my_order_ids)
export async function createOrder(order: Order): Promise<void> {
  try {
    const existingRaw = localStorage.getItem('pavani_orders');
    const existingOrders: Order[] = existingRaw ? JSON.parse(existingRaw) : [];
    const filtered = existingOrders.filter((o) => o.orderId !== order.orderId);
    localStorage.setItem('pavani_orders', JSON.stringify([order, ...filtered]));

    const myIdsRaw = localStorage.getItem('pavani_my_order_ids');
    const myIds: string[] = myIdsRaw ? JSON.parse(myIdsRaw) : [];
    if (!myIds.includes(order.orderId)) {
      myIds.unshift(order.orderId);
      localStorage.setItem('pavani_my_order_ids', JSON.stringify(myIds));
    }
  } catch (err) {
    console.error('LocalStorage createOrder failed', err);
  }

  try {
    if (supabase) {
      const { error } = await supabase.from('orders').insert([mapOrderToDb(order)]);
      if (error) {
        console.error('Supabase createOrder error:', error);
      }
    }
  } catch (err) {
    console.warn('Supabase createOrder failed', err);
  }
}

// Get customer orders matching orderIds or phone, ordered by created_at desc
export async function getCustomerOrders(orderIds: string[], phone?: string): Promise<Order[]> {
  let orders: Order[] = [];
  try {
    if (supabase) {
      let query = supabase.from('orders').select('*');
      if (orderIds && orderIds.length > 0) {
        query = query.in('order_id', orderIds);
      } else if (phone) {
        query = query.eq('customer_phone', phone);
      } else {
        return [];
      }
      const { data, error } = await query.order('created_at', { ascending: false });
      if (!error && data) {
        orders = data.map(mapOrderFromDb);
      }
    }
  } catch (err) {
    console.warn('Supabase getCustomerOrders failed, checking localStorage', err);
  }

  if (orders.length === 0) {
    try {
      const saved = localStorage.getItem('pavani_orders');
      if (saved) {
        const allOrders: Order[] = JSON.parse(saved);
        orders = allOrders.filter(
          (o) =>
            (orderIds && orderIds.includes(o.orderId)) || (phone && o.customerPhone === phone)
        );
      }
    } catch {}
  }

  return orders;
}

// Get all orders for AdminPortal
export async function getAllOrders(): Promise<Order[]> {
  let orders: Order[] = [];
  try {
    if (supabase) {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false });
      if (!error && data) {
        orders = data.map(mapOrderFromDb);
      }
    }
  } catch (err) {
    console.warn('Supabase getAllOrders failed, checking localStorage', err);
  }

  if (orders.length === 0) {
    try {
      const saved = localStorage.getItem('pavani_orders');
      if (saved) {
        orders = JSON.parse(saved);
      }
    } catch {}
  }

  return orders;
}

// Update order status for AdminPortal
export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<void> {
  try {
    const saved = localStorage.getItem('pavani_orders');
    if (saved) {
      const orders: Order[] = JSON.parse(saved);
      const updated = orders.map((o) => (o.orderId === orderId ? { ...o, status } : o));
      localStorage.setItem('pavani_orders', JSON.stringify(updated));
    }
  } catch (err) {
    console.error('LocalStorage updateOrderStatus failed', err);
  }

  try {
    if (supabase) {
      const { error } = await supabase
        .from('orders')
        .update({ status })
        .eq('order_id', orderId);
      if (error) {
        console.error('Supabase updateOrderStatus error:', error);
      }
    }
  } catch (err) {
    console.warn('Supabase updateOrderStatus failed', err);
  }
}
