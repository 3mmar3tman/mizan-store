
"use client";

import { Search, SlidersHorizontal, X } from "lucide-react";
import type {
  ProductCategory,
  ProductSort,
} from "@/services/product.service";

export type ProductFiltersState = {
  search: string;
  category: ProductCategory | "";
  minPrice: string;
  maxPrice: string;
  sort: ProductSort;
};

type ProductsFiltersProps = {
  filters: ProductFiltersState;
  onChange: (filters: ProductFiltersState) => void;
};

export default function ProductsFilters({
  filters,
  onChange,
}: ProductsFiltersProps) {
  const updateFilter = <K extends keyof ProductFiltersState>(
    key: K,
    value: ProductFiltersState[K]
  ) => {
    onChange({
      ...filters,
      [key]: value,
    });
  };

  const resetFilters = () => {
    onChange({
      search: "",
      category: "",
      minPrice: "",
      maxPrice: "",
      sort: "newest",
    });
  };

  const hasActiveFilters =
    filters.search ||
    filters.category ||
    filters.minPrice ||
    filters.maxPrice ||
    filters.sort !== "newest";

  return (
    <section className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <div className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <SlidersHorizontal size={19} className="text-secondary" />
          <h2 className="font-semibold text-primary">
            Filters
          </h2>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="flex items-center gap-1 text-sm text-secondary transition hover:text-primary"
          >
            <X size={15} />
            Clear all
          </button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {/* Search */}
        <div className="sm:col-span-2 lg:col-span-2">
          <label
            htmlFor="product-search"
            className="mb-2 block text-sm font-medium text-primary"
          >
            Search products
          </label>

          <div className="flex h-11 items-center gap-2 rounded-xl border border-border px-3 transition focus-within:border-secondary">
            <Search size={17} className="shrink-0 text-foreground/40" />

            <input
              id="product-search"
              type="search"
              value={filters.search}
              onChange={(event) =>
                updateFilter("search", event.target.value)
              }
              placeholder="Search..."
              className="w-full bg-transparent text-base text-primary sm:text-sm outline-none placeholder:text-foreground/40"
            />
          </div>
        </div>

        {/* Category */}
        <div>
          <label
            htmlFor="product-category"
            className="mb-2 block text-sm font-medium text-primary"
          >
            Category
          </label>

          <select
            id="product-category"
            value={filters.category}
            onChange={(event) =>
              updateFilter(
                "category",
                event.target.value as ProductCategory | ""
              )
            }
            className="h-11 w-full rounded-xl border border-border bg-background px-3 text-base text-primary sm:text-sm outline-none focus:border-secondary"
          >
            <option value="">All Categories</option>
            <option value="coffee">Coffee</option>
            <option value="matcha">Matcha</option>
            <option value="equipment">Equipment</option>
          </select>
        </div>

        {/* Minimum Price */}
        <div>
          <label
            htmlFor="min-price"
            className="mb-2 block text-sm font-medium text-primary"
          >
            Min Price (EGP)
          </label>

          <input
            id="min-price"
            type="number"
            min="0"
            value={filters.minPrice}
            onChange={(event) =>
              updateFilter("minPrice", event.target.value)
            }
            placeholder="Min"
            className="h-11 w-full rounded-xl border border-border bg-background px-3 text-base text-primary sm:text-sm outline-none focus:border-secondary"
          />
        </div>

        {/* Maximum Price */}
        <div>
          <label
            htmlFor="max-price"
            className="mb-2 block text-sm font-medium text-primary"
          >
            Max Price (EGP)
          </label>

          <input
            id="max-price"
            type="number"
            min="0"
            value={filters.maxPrice}
            onChange={(event) =>
              updateFilter("maxPrice", event.target.value)
            }
            placeholder="Max"
            className="h-11 w-full rounded-xl border border-border bg-background px-3 text-base text-primary sm:text-sm outline-none focus:border-secondary"
          />
        </div>

        {/* Sorting */}
        <div className="sm:col-span-2 lg:col-span-2">
          <label
            htmlFor="product-sort"
            className="mb-2 block text-sm font-medium text-primary"
          >
            Sort By
          </label>

          <select
            id="product-sort"
            value={filters.sort}
            onChange={(event) =>
              updateFilter("sort", event.target.value as ProductSort)
            }
            className="h-11 w-full rounded-xl border border-border bg-background px-3 text-base text-primary sm:text-sm outline-none focus:border-secondary"
          >
            <option value="newest">Newest Arrivals</option>
            <option value="oldest">Oldest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>
    </section>
  );
}
