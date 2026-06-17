import { getToken } from "@/services/authService";

const GATEWAY_PRODUCTS_BASE = "https://gateway-yuvr.onrender.com/api";

function isLocalHostRuntime(): boolean {
  if (typeof window === "undefined") return false;
  const host = window.location.hostname;
  return host === "localhost" || host === "127.0.0.1";
}

const API_BASE = isLocalHostRuntime()
  ? "/api"
  : (import.meta.env.VITE_API_BASE_URL ?? "/api");

function authHeaders(): Record<string, string> {
  const token = getToken();
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function publicHeaders(): Record<string, string> {
  return {
    "Content-Type": "application/json",
  };
}

export interface Product {
  id: string;
  nombre: string;
  vendedor: string;
  precio: string;
  estado: "Activo" | "Sin stock" | "Deshabilitado";
}

export interface GetProductsResponse {
  products: Product[];
  total: number;
  page: number;
  totalPages: number;
}

type ProductApiState = "ENABLE" | "DISABLE" | "WHITOUT_STOCK" | "NULL";

interface ProductApiDTO {
  id: number;
  sellerId: number;
  title: string;
  description: string;
  price: number;
  stock: number;
  categoryId: number;
  state: ProductApiState;
  pictures: string[];
  views: number;
  createdAt: string;
  updatedAt: string;
  category?: {
    id?: number;
    title?: string;
  };
  categoryTitle?: string;
}

interface CategoryApiDTO {
  id?: number;
  categoryId?: number;
  title?: string;
}

interface CategoriesApiResponse {
  categories?: CategoryApiDTO[];
  items?: CategoryApiDTO[];
  content?: CategoryApiDTO[];
}

type ProductStateChangeResponse = {
  state?: ProductApiState;
};

interface PagedProductsApiResponse {
  products?: ProductApiDTO[];
  items?: ProductApiDTO[];
  content?: ProductApiDTO[];
  total?: number;
  totalElements?: number;
  page?: number;
  number?: number;
  totalPages?: number;
}

function mapApiStateToUi(state: ProductApiState): Product["estado"] {
  if (state === "WHITOUT_STOCK") return "Sin stock";
  if (state === "ENABLE") return "Activo";
  return "Deshabilitado";
}

function formatPrice(price: number): string {
  return `$${new Intl.NumberFormat("es-AR").format(price)}`;
}

function mapApiProductToUi(product: ProductApiDTO): Product {
  return {
    id: String(product.id),
    nombre: product.title,
    vendedor: `Vendedor #${product.sellerId}`,
    precio: formatPrice(product.price),
    estado: mapApiStateToUi(product.state),
  };
}

function mapProductImageToUrl(image: string): string {
  if (/^https?:\/\//i.test(image)) return image;
  return `${API_BASE}/products/images/${encodeURIComponent(image)}`;
}

function resolveCategoryTitleFromProduct(product: ProductApiDTO): string | null {
  const categoryTitle =
    product.category?.title?.trim() ?? product.categoryTitle?.trim();

  if (categoryTitle) return categoryTitle;
  return null;
}

async function fetchCategoryTitleById(categoryId: number): Promise<string | null> {
  try {
    const res = await fetch(`${API_BASE}/category`, { headers: authHeaders() });
    if (!res.ok) return null;

    const data = (await res.json()) as CategoryApiDTO[] | CategoriesApiResponse;
    const categories = Array.isArray(data)
      ? data
      : data.categories ?? data.items ?? data.content ?? [];

    const category = categories.find((item) => {
      const id = item.id ?? item.categoryId;
      return id !== undefined && String(id) === String(categoryId);
    });

    return category?.title?.trim() || null;
  } catch {
    return null;
  }
}

async function resolveCategoryTitle(product: ProductApiDTO): Promise<string> {
  const fromProduct = resolveCategoryTitleFromProduct(product);
  if (fromProduct) return fromProduct;

  const fromCategoryEndpoint = await fetchCategoryTitleById(product.categoryId);
  if (fromCategoryEndpoint) return fromCategoryEndpoint;

  return `Categoria #${product.categoryId}`;
}

export async function getProducts(): Promise<GetProductsResponse> {
  const candidates = [`${API_BASE}/products`];

  let res: Response | null = null;
  let lastStatus: number | null = null;

  for (const url of candidates) {
    try {
      const current = await fetch(url, { headers: authHeaders() });
      if (current.ok) {
        res = current;
        break;
      }

      lastStatus = current.status;

      if (current.status >= 400 && current.status < 500 && current.status !== 401 && current.status !== 403) {
        res = current;
        break;
      }
    } catch {
      // network error — try next candidate if any
    }
  }

  if (!res || !res.ok) {
    const msg = lastStatus
      ? `Error al obtener productos (${lastStatus})`
      : "No se pudo conectar con el servidor. Verificá tu conexión o intentá de nuevo.";
    throw new Error(msg);
  }

  const data = (await res.json()) as ProductApiDTO[] | PagedProductsApiResponse;

  if (Array.isArray(data)) {
    return {
      products: data.map(mapApiProductToUi),
      total: data.length,
      page: 1,
      totalPages: 1,
    };
  }

  const rawProducts = data.products ?? data.items ?? data.content ?? [];
  const resolvedTotal = data.total ?? data.totalElements ?? rawProducts.length;
  const resolvedPage = (data.page ?? data.number ?? 0) + 1;
  const resolvedTotalPages = data.totalPages ?? 1;

  return {
    products: rawProducts.map(mapApiProductToUi),
    total: resolvedTotal,
    page: resolvedPage,
    totalPages: resolvedTotalPages,
  };
}

export interface StatusHistoryEntry {
  label: string;
  fecha: string;
  bold?: boolean;
  orange?: boolean;
}

export interface ProductDetail extends Product {
  stock: number;
  vendedorNombre: string;
  vendedorAvatar?: string;
  descripcion: string;
  categoria: string;
  imagenes: string[];
  historialEstados: StatusHistoryEntry[];
}

export async function getProductById(productId: string): Promise<ProductDetail> {
  const res = await fetch(`${API_BASE}/products/${productId}`, { headers: authHeaders() });
  if (!res.ok) throw new Error("Error al obtener producto");

  const data = (await res.json()) as ProductApiDTO;
  const categoria = await resolveCategoryTitle(data);

  return {
    ...mapApiProductToUi(data),
    stock: data.stock,
    vendedorNombre: `Vendedor #${data.sellerId}`,
    descripcion: data.description,
    categoria,
    imagenes: data.pictures.map(mapProductImageToUrl),
    historialEstados: [],
  };
}

async function toggleProductState(productId: string): Promise<Product["estado"]> {
  const endpoint = `${API_BASE}/products/${productId}/state`;
  const localProxyEndpoint = `/api/products/${productId}/state`;

  let res = await fetch(endpoint, {
    method: "PATCH",
    headers: publicHeaders(),
  });

  if (res.status === 401 || res.status === 403) {
    res = await fetch(endpoint, {
      method: "PATCH",
      headers: authHeaders(),
    });
  }

  if (
    !res.ok &&
    res.status === 403 &&
    endpoint !== localProxyEndpoint
  ) {
    const errorBody = await res.text().catch(() => "");
    if (errorBody.toLowerCase().includes("cors")) {
      res = await fetch(localProxyEndpoint, {
        method: "PATCH",
      });
    }
  }

  if (!res.ok) {
    const errorBody = await res.text().catch(() => "");
    const details = errorBody ? `: ${errorBody}` : "";
    throw new Error(`Error al cambiar estado del producto (${res.status})${details}`);
  }

  const payload = (await res.json().catch(() => ({}))) as ProductStateChangeResponse;
  if (payload.state) {
    return mapApiStateToUi(payload.state);
  }

  throw new Error("Respuesta invalida al cambiar estado del producto");
}

export async function disableProduct(productId: string): Promise<Product["estado"]> {
  return toggleProductState(productId);
}

export async function enableProduct(productId: string): Promise<Product["estado"]> {
  return toggleProductState(productId);
}
