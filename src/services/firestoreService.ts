import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  DEFAULT_CATEGORIES,
  INITIAL_MENU,
  INITIAL_ORDERS,
  INITIAL_PROMOS,
  INITIAL_SETTINGS,
  INITIAL_TABLES,
} from '../data/seed';
import {
  AccessRequest,
  CartItem,
  CategoryItem,
  MenuItem,
  Order,
  OrderMode,
  OrderStatus,
  OutletSettings,
  PaymentMethod,
  PromoItem,
  TableItem,
  TeamMember,
  TeamRole,
} from '../types';

const SETTINGS_DOC_PATH = 'settings/outlet';

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  Object.keys(obj).forEach((key) => {
    const val = obj[key];
    if (val === undefined) return;
    if (Array.isArray(val)) {
      out[key] = val.map((entry) =>
        entry && typeof entry === 'object' && !Array.isArray(entry)
          ? stripUndefined(entry as Record<string, unknown>)
          : entry
      );
    } else if (
      val !== null &&
      typeof val === 'object' &&
      Object.getPrototypeOf(val) === Object.prototype
    ) {
      out[key] = stripUndefined(val as Record<string, unknown>);
    } else {
      out[key] = val;
    }
  });
  return out;
}

export function getTableDocId(table: Pick<TableItem, 'docId' | 'code'>): string {
  if (table.docId && /^[a-zA-Z0-9_-]+$/.test(table.docId)) return table.docId;
  const safeCode = table.code.replace(/[^a-zA-Z0-9_-]/g, '');
  return `table-${safeCode || '01'}`;
}

export function generateOrderDocId(): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `ord_${Date.now()}_${rand}`;
}

export function generateOrderDisplayId(): string {
  const digits = String(Date.now()).slice(-4);
  const tail = String(Math.floor(Math.random() * 90 + 10));
  return `#ORD-${digits}${tail}`;
}

function clampStr(val: string, max: number): string {
  return val.trim().slice(0, max);
}

/* ==================== SUBSCRIPTIONS ==================== */

export function subscribeOutletSettings(
  onData: (settings: OutletSettings | null) => void
): () => void {
  const ref = doc(db, 'settings', 'outlet');
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const data = snap.data() as Partial<OutletSettings>;
      onData({ ...INITIAL_SETTINGS, ...data });
    },
    (err) => {
      handleFirestoreError(err, OperationType.GET, SETTINGS_DOC_PATH);
    }
  );
}

export function subscribeTables(onData: (tables: TableItem[]) => void): () => void {
  const q = query(collection(db, 'tables'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const list: TableItem[] = snap.docs.map((d) => {
        const data = d.data() as TableItem;
        return {
          ...data,
          docId: d.id,
          orderId: data.orderId ?? null,
        };
      });
      list.sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }));
      onData(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, 'tables');
    }
  );
}

export function subscribeCategories(onData: (categories: CategoryItem[]) => void): () => void {
  const q = query(collection(db, 'categories'), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const list: CategoryItem[] = snap.docs.map((d) => {
        const data = d.data() as CategoryItem;
        return {
          id: data.id || d.id,
          label: data.label,
          order: typeof data.order === 'number' ? data.order : 10,
          isDrink: Boolean(data.isDrink),
          isDefault: false,
        };
      });
      list.sort((a, b) => a.order - b.order || a.label.localeCompare(b.label));
      onData(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, 'categories');
    }
  );
}

export function subscribeMenu(onData: (menu: MenuItem[]) => void): () => void {
  const q = query(collection(db, 'menu'), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      const list: MenuItem[] = snap.docs.map((d) => ({
        ...(d.data() as MenuItem),
        id: d.data().id || d.id,
      }));
      list.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || a.name.localeCompare(b.name));
      onData(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, 'menu');
    }
  );
}

export function subscribePromos(
  isOwner: boolean,
  onData: (promos: PromoItem[]) => void
): () => void {
  const q = isOwner
    ? query(collection(db, 'promos'), limit(50))
    : query(collection(db, 'promos'), where('active', '==', true), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const list: PromoItem[] = snap.docs.map((d) => ({
        ...(d.data() as PromoItem),
        id: d.data().id || d.id,
      }));
      onData(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, 'promos');
    }
  );
}

export function subscribeOrders(onData: (orders: Order[]) => void): () => void {
  const q = query(
    collection(db, 'orders'),
    orderBy('createdAtServer', 'desc'),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: Order[] = snap.docs.map((d) => {
        const data = d.data() as Order;
        return {
          ...data,
          docId: d.id,
        };
      });
      onData(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, 'orders');
    }
  );
}

export function subscribeSingleOrder(
  orderDocId: string,
  onData: (order: Order | null) => void
): () => void {
  if (!orderDocId || !/^[a-zA-Z0-9_-]+$/.test(orderDocId)) {
    onData(null);
    return () => {};
  }
  const ref = doc(db, 'orders', orderDocId);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData({
        ...(snap.data() as Order),
        docId: snap.id,
      });
    },
    (err) => {
      console.warn('Unable to track order:', err);
      onData(null);
    }
  );
}

/* ==================== SETTINGS MUTATIONS ==================== */

export async function saveOutletSettings(settings: OutletSettings): Promise<void> {
  try {
    const payload = stripUndefined({
      brandName: clampStr(settings.brandName || 'ScanMakan', 80),
      outletName: clampStr(settings.outletName || 'Rasa Minang — Kemang', 120),
      ownerName: clampStr(settings.ownerName || 'Pemilik Usaha', 80),
      ownerRole: clampStr(settings.ownerRole || 'Owner', 80),
      address: clampStr(settings.address || '', 240),
      openHours: clampStr(settings.openHours || '10:00 - 22:00', 40),
      taxEnabled: Boolean(settings.taxEnabled),
      taxRate: Math.max(0, Math.min(30, Number(settings.taxRate) || 0)),
      autoConfirmQr: Boolean(settings.autoConfirmQr),
      darkMode: Boolean(settings.darkMode),
      qrisImage: settings.qrisImage ? settings.qrisImage.slice(0, 250000) : null,
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'settings', 'outlet'), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, SETTINGS_DOC_PATH);
  }
}

/* ==================== TABLE MUTATIONS ==================== */

export async function addTablesBatch(newTables: TableItem[]): Promise<void> {
  if (newTables.length === 0) return;
  try {
    const batch = writeBatch(db);
    newTables.forEach((t) => {
      const docId = getTableDocId(t);
      const data = stripUndefined({
        id: t.id,
        name: clampStr(t.name, 60),
        code: clampStr(t.code.replace(/[^a-zA-Z0-9_-]/g, ''), 20),
        area: clampStr(t.area, 60),
        seats: Math.max(1, Math.min(50, Math.round(t.seats))),
        mode: t.mode,
        active: Boolean(t.active),
        occupied: Boolean(t.occupied),
        orderId: t.orderId ? clampStr(t.orderId, 64) : null,
        scans: Math.max(0, Math.round(t.scans)),
      });
      batch.set(doc(db, 'tables', docId), data);
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'tables');
  }
}

export async function toggleTableActiveInDb(table: TableItem): Promise<void> {
  const docId = getTableDocId(table);
  try {
    await updateDoc(doc(db, 'tables', docId), { active: !table.active });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `tables/${docId}`);
  }
}

export async function clearTableOccupancyInDb(table: TableItem): Promise<void> {
  const docId = getTableDocId(table);
  try {
    await updateDoc(doc(db, 'tables', docId), { occupied: false, orderId: null });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `tables/${docId}`);
  }
}

export async function deleteTableInDb(table: TableItem): Promise<void> {
  const docId = getTableDocId(table);
  try {
    await deleteDoc(doc(db, 'tables', docId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `tables/${docId}`);
  }
}

export async function incrementTableScanInDb(table: TableItem): Promise<void> {
  const docId = getTableDocId(table);
  try {
    await updateDoc(doc(db, 'tables', docId), { scans: increment(1) });
  } catch (err) {
    // Do not crash customer catalog if a scan counter fails
    console.warn('Scan counter update skipped:', err);
  }
}

/* ==================== CATEGORY MUTATIONS ==================== */

export async function addCategoryInDb(cat: CategoryItem): Promise<void> {
  const docId = cat.id.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 40);
  if (!docId) return;
  try {
    await setDoc(
      doc(db, 'categories', docId),
      stripUndefined({
        id: docId,
        label: clampStr(cat.label, 40),
        order: Math.max(0, Math.min(1000, Math.round(cat.order))),
        isDrink: Boolean(cat.isDrink),
      })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `categories/${docId}`);
  }
}

export async function deleteCategoryInDb(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'categories', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `categories/${id}`);
  }
}

/* ==================== MENU MUTATIONS ==================== */

function sanitizeMenuPayload(item: MenuItem): Record<string, unknown> {
  return stripUndefined({
    id: clampStr(item.id.replace(/[^a-zA-Z0-9_-]/g, ''), 80),
    name: clampStr(item.name, 120),
    shortName: clampStr(item.shortName || item.name, 60),
    category: clampStr(item.category.toLowerCase().replace(/[^a-z0-9_-]/g, ''), 40) || 'lauk',
    price: Math.max(0, Math.min(10000000, Math.round(item.price))),
    description: clampStr(item.description || '', 400),
    shortMeta: clampStr(item.shortMeta || '', 80),
    allergen: item.allergen ? clampStr(item.allergen, 200) : undefined,
    image: item.image ? item.image.slice(0, 200000) : undefined,
    available: Boolean(item.available),
    tags: item.tags.slice(0, 10),
    featured: item.featured,
    soldToday: Math.max(0, Math.round(item.soldToday)),
    variants: item.variants.slice(0, 15),
    spiceLevels: item.spiceLevels.slice(0, 10),
    addons: item.addons.slice(0, 20),
    quickNotes: item.quickNotes.slice(0, 15),
  });
}

export async function addMenuInDb(item: MenuItem): Promise<void> {
  const docId = item.id.replace(/[^a-zA-Z0-9_-]/g, '') || `menu-${Date.now()}`;
  try {
    await setDoc(doc(db, 'menu', docId), sanitizeMenuPayload({ ...item, id: docId }));
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `menu/${docId}`);
  }
}

export async function toggleMenuAvailabilityInDb(item: MenuItem): Promise<void> {
  try {
    await updateDoc(doc(db, 'menu', item.id), { available: !item.available });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `menu/${item.id}`);
  }
}

export async function updateMenuPriceInDb(id: string, price: number): Promise<void> {
  const safePrice = Math.max(0, Math.min(10000000, Math.round(price)));
  try {
    await updateDoc(doc(db, 'menu', id), { price: safePrice });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `menu/${id}`);
  }
}

export async function deleteMenuInDb(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'menu', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `menu/${id}`);
  }
}

/* ==================== PROMO MUTATIONS ==================== */

export async function addPromoInDb(promo: PromoItem): Promise<void> {
  const docId = promo.id.replace(/[^a-zA-Z0-9_-]/g, '') || `promo-${Date.now()}`;
  const cleanCode = promo.code.toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 32);
  try {
    await setDoc(
      doc(db, 'promos', docId),
      stripUndefined({
        id: docId,
        code: cleanCode,
        title: clampStr(promo.title, 100),
        description: clampStr(promo.description, 240),
        type: promo.type,
        value:
          promo.type === 'percent'
            ? Math.max(1, Math.min(100, Math.round(promo.value)))
            : Math.max(1, Math.min(10000000, Math.round(promo.value))),
        minOrder: Math.max(0, Math.min(10000000, Math.round(promo.minOrder))),
        active: Boolean(promo.active),
        usedCount: Math.max(0, Math.round(promo.usedCount)),
      })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `promos/${docId}`);
  }
}

export async function togglePromoInDb(promo: PromoItem): Promise<void> {
  try {
    await updateDoc(doc(db, 'promos', promo.id), { active: !promo.active });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `promos/${promo.id}`);
  }
}

export async function deletePromoInDb(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'promos', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `promos/${id}`);
  }
}

/* ==================== ORDER MUTATIONS ==================== */

export interface PlaceOrderInput {
  cart: CartItem[];
  tables: TableItem[];
  menu: MenuItem[];
  promos: PromoItem[];
  settings: OutletSettings;
  settingsLoadedFromDb: boolean;
  activeTableCode: string;
  orderMode: OrderMode;
  customerName: string;
  paymentMethod: PaymentMethod;
  promoCode?: string;
  discount: number;
  subtotal: number;
  tax: number;
  total: number;
}

export async function submitCustomerOrder(
  input: PlaceOrderInput
): Promise<{ orderDocId: string; displayId: string }> {
  const orderDocId = generateOrderDocId();
  const displayId = generateOrderDisplayId();
  const tableObj = input.tables.find((t) => t.code === input.activeTableCode);
  const tableName =
    input.orderMode === 'takeaway'
      ? 'Takeaway'
      : tableObj?.name ?? `Meja ${input.activeTableCode}`;

  const safeSubtotal = Math.max(0, Math.round(input.subtotal));
  const safeDiscount = Math.max(0, Math.min(safeSubtotal, Math.round(input.discount)));
  const safeTax = Math.max(0, Math.round(input.tax));
  const safeTotal = Math.max(0, Math.round(input.total));
  const initialStatus: OrderStatus =
    input.settingsLoadedFromDb && input.settings.autoConfirmQr ? 'diproses' : 'baru';

  const orderData = stripUndefined({
    id: clampStr(displayId, 40),
    tableCode: clampStr(input.orderMode === 'takeaway' ? '00' : input.activeTableCode, 20),
    tableName: clampStr(tableName, 60),
    mode: input.orderMode,
    customerName: clampStr(input.customerName || 'Tamu', 80),
    paymentMethod: input.paymentMethod,
    status: initialStatus,
    items: input.cart.slice(0, 30).map((c) => {
      const addonSum = c.addons.reduce((a, b) => a + b.priceAdd, 0);
      return stripUndefined({
        name: clampStr(c.name, 120),
        variantLabel: clampStr(c.variantLabel, 80),
        spiceLevel: c.spiceLevel ? clampStr(c.spiceLevel, 40) : undefined,
        addons: c.addons.map((a) => clampStr(a.label, 60)),
        note: c.note ? clampStr(c.note, 200) : undefined,
        qty: Math.max(1, Math.min(50, Math.round(c.qty))),
        unitTotal: Math.max(0, Math.round(c.basePrice + c.variantPrice + addonSum)),
      });
    }),
    subtotal: safeSubtotal,
    discount: safeDiscount,
    promoCode: input.promoCode ? clampStr(input.promoCode, 32) : undefined,
    tax: safeTax,
    total: safeTotal,
    createdAt: new Date().toISOString(),
    createdAtServer: serverTimestamp(),
  });

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'orders', orderDocId), orderData);

    // Sync active dine-in table occupancy if table exists and is active
    if (input.orderMode === 'dinein' && tableObj && tableObj.active) {
      batch.update(doc(db, 'tables', getTableDocId(tableObj)), {
        occupied: true,
        orderId: displayId,
      });
    }

    // Increment soldToday for each ordered menu item that is currently available
    const qtyByMenuId = new Map<string, number>();
    input.cart.forEach((c) => {
      qtyByMenuId.set(c.menuId, (qtyByMenuId.get(c.menuId) ?? 0) + c.qty);
    });
    qtyByMenuId.forEach((qty, menuId) => {
      const menuItem = input.menu.find((m) => m.id === menuId);
      if (menuItem && menuItem.available && qty > 0 && qty <= 50) {
        batch.update(doc(db, 'menu', menuId), {
          soldToday: increment(qty),
        });
      }
    });

    // Increment usedCount on applied active promo
    if (input.promoCode) {
      const promoObj = input.promos.find(
        (p) => p.code === input.promoCode && p.active
      );
      if (promoObj) {
        batch.update(doc(db, 'promos', promoObj.id), {
          usedCount: increment(1),
        });
      }
    }

    await batch.commit();
    return { orderDocId, displayId };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `orders/${orderDocId}`);
  }
}

export async function updateOrderStatusInDb(
  order: Order,
  nextStatus: OrderStatus,
  tables: TableItem[]
): Promise<void> {
  const orderDocId = order.docId;
  if (!orderDocId) return;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'orders', orderDocId), {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
    if (nextStatus === 'selesai') {
      const matchingTables = tables.filter((t) => t.orderId === order.id);
      matchingTables.forEach((t) => {
        batch.update(doc(db, 'tables', getTableDocId(t)), {
          occupied: false,
          orderId: null,
        });
      });
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `orders/${orderDocId}`);
  }
}

/* ==================== RESET & EXPLICIT DEMO SEED ==================== */

async function deleteCollectionInChunks(collectionName: string): Promise<void> {
  const snap = await getDocs(collection(db, collectionName));
  const docs = snap.docs;
  for (let i = 0; i < docs.length; i += 400) {
    const batch = writeBatch(db);
    docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }
}

export async function resetSystemInFirestore(
  resetProfile: boolean,
  currentSettings: OutletSettings
): Promise<void> {
  try {
    await deleteCollectionInChunks('tables');
    await deleteCollectionInChunks('menu');
    await deleteCollectionInChunks('categories');
    await deleteCollectionInChunks('orders');
    await deleteCollectionInChunks('promos');
    if (resetProfile) {
      await saveOutletSettings(INITIAL_SETTINGS);
    } else {
      await saveOutletSettings(currentSettings);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, 'system-reset');
  }
}

export async function seedDemoDataInFirestore(): Promise<void> {
  try {
    const batch = writeBatch(db);

    batch.set(
      doc(db, 'settings', 'outlet'),
      stripUndefined({
        ...INITIAL_SETTINGS,
        updatedAt: serverTimestamp(),
      })
    );

    INITIAL_TABLES.forEach((t) => {
      batch.set(
        doc(db, 'tables', getTableDocId(t)),
        stripUndefined({
          id: t.id,
          name: t.name,
          code: t.code,
          area: t.area,
          seats: t.seats,
          mode: t.mode,
          active: t.active,
          occupied: t.occupied,
          orderId: t.orderId ?? null,
          scans: t.scans,
        })
      );
    });

    DEFAULT_CATEGORIES.forEach((c) => {
      batch.set(
        doc(db, 'categories', c.id),
        stripUndefined({
          id: c.id,
          label: c.label,
          order: c.order,
          isDrink: Boolean(c.isDrink),
        })
      );
    });

    INITIAL_MENU.forEach((m) => {
      batch.set(doc(db, 'menu', m.id), sanitizeMenuPayload(m));
    });

    INITIAL_PROMOS.forEach((p) => {
      batch.set(
        doc(db, 'promos', p.id),
        stripUndefined({
          id: p.id,
          code: p.code,
          title: p.title,
          description: p.description,
          type: p.type,
          value: p.value,
          minOrder: p.minOrder,
          active: p.active,
          usedCount: p.usedCount,
        })
      );
    });

    INITIAL_ORDERS.forEach((o, idx) => {
      const safeDocId = `ord_seed_${String(idx + 1).padStart(2, '0')}`;
      batch.set(
        doc(db, 'orders', safeDocId),
        stripUndefined({
          id: o.id,
          tableCode: o.tableCode,
          tableName: o.tableName,
          mode: o.mode,
          customerName: o.customerName,
          paymentMethod: o.paymentMethod,
          status: o.status,
          items: o.items,
          subtotal: o.subtotal,
          discount: o.discount,
          promoCode: o.promoCode,
          tax: o.tax,
          total: o.total,
          createdAt: o.createdAt,
          createdAtServer: serverTimestamp(),
        })
      );
    });

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'demo-seed');
  }
}

/* ==================== MULTI-USER TEAM & ACCESS REQUESTS ==================== */

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function subscribeOwnAuthorization(
  email: string,
  onData: (member: TeamMember | null) => void
): () => void {
  const safeEmail = normalizeEmail(email);
  if (!safeEmail || !safeEmail.includes('@')) {
    onData(null);
    return () => {};
  }
  return onSnapshot(
    doc(db, 'authorized_emails', safeEmail),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const data = snap.data() as Partial<TeamMember>;
      onData({
        email: data.email || safeEmail,
        name: data.name || safeEmail.split('@')[0],
        role: (data.role as TeamRole) || 'kasir',
      });
    },
    (err) => {
      console.warn('Authorization check failed:', err);
      onData(null);
    }
  );
}

export function subscribeOwnAccessRequest(
  uid: string,
  onData: (req: AccessRequest | null) => void
): () => void {
  if (!uid) {
    onData(null);
    return () => {};
  }
  return onSnapshot(
    doc(db, 'access_requests', uid),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(snap.data() as AccessRequest);
    },
    (err) => {
      console.warn('Access request listener failed:', err);
      onData(null);
    }
  );
}

export function subscribeTeamMembers(
  onData: (members: TeamMember[]) => void
): () => void {
  const q = query(collection(db, 'authorized_emails'), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const list: TeamMember[] = snap.docs.map((d) => {
        const data = d.data() as Partial<TeamMember>;
        return {
          email: data.email || d.id,
          name: data.name || d.id,
          role: (data.role as TeamRole) || 'kasir',
        };
      });
      list.sort((a, b) => a.email.localeCompare(b.email));
      onData(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, 'authorized_emails');
    }
  );
}

export function subscribeAccessRequests(
  onData: (requests: AccessRequest[]) => void
): () => void {
  const q = query(collection(db, 'access_requests'), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const list: AccessRequest[] = snap.docs.map((d) => d.data() as AccessRequest);
      onData(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, 'access_requests');
    }
  );
}

export async function addTeamMemberInDb(member: TeamMember): Promise<void> {
  const safeEmail = normalizeEmail(member.email);
  if (!safeEmail || !/^[^/]+@[^/]+\.[^/]+$/.test(safeEmail)) {
    throw new Error('Format email tidak valid.');
  }
  try {
    await setDoc(doc(db, 'authorized_emails', safeEmail), {
      email: safeEmail,
      name: clampStr(member.name || safeEmail.split('@')[0], 80),
      role: member.role,
      addedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `authorized_emails/${safeEmail}`);
  }
}

export async function removeTeamMemberInDb(email: string): Promise<void> {
  const safeEmail = normalizeEmail(email);
  try {
    await deleteDoc(doc(db, 'authorized_emails', safeEmail));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `authorized_emails/${safeEmail}`);
  }
}

export async function submitAccessRequestInDb(params: {
  uid: string;
  email: string;
  displayName: string;
}): Promise<void> {
  const safeEmail = normalizeEmail(params.email);
  try {
    await setDoc(doc(db, 'access_requests', params.uid), {
      uid: params.uid,
      email: safeEmail,
      displayName: clampStr(params.displayName || safeEmail.split('@')[0], 80),
      status: 'pending',
      requestedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `access_requests/${params.uid}`);
  }
}

export async function approveAccessRequestInDb(
  request: AccessRequest,
  role: TeamRole
): Promise<void> {
  const safeEmail = normalizeEmail(request.email);
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'authorized_emails', safeEmail), {
      email: safeEmail,
      name: clampStr(request.displayName || safeEmail.split('@')[0], 80),
      role,
      addedAt: serverTimestamp(),
    });
    batch.delete(doc(db, 'access_requests', request.uid));
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `access_requests/${request.uid}`);
  }
}

export async function rejectAccessRequestInDb(uid: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'access_requests', uid));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `access_requests/${uid}`);
  }
}

