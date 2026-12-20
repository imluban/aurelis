"use client";

import { useMemo, useState } from "react";
import { Plus, Trash2, X, Check, Layers3 } from "lucide-react";

export type VariantOptionGroup = {
  id: string;
  name: string;
  values: string[];
};

export type ProductVariantDraft = {
  id?: string;
  variant_name: string;
  option_values: Record<string, string>;
  sku: string;
  price: string;
  compareAtPrice: string;
  stock_quantity: string;
  image_url: string;
  is_active: boolean;
  sort_order: number;
};

type Props = {
  groups: VariantOptionGroup[];
  variants: ProductVariantDraft[];
  onGroupsChange: (groups: VariantOptionGroup[]) => void;
  onVariantsChange: (variants: ProductVariantDraft[]) => void;
  baseSku: string;
};

const inputClass =
  "w-full min-w-0 rounded-lg border border-[#470d20]/15 bg-[#f8f4ed] px-3 py-2.5 text-xs text-[#350817] outline-none transition-colors placeholder:text-[#806d66] focus:border-[#470d20] focus:ring-2 focus:ring-[#470d20]/10";

const labelClass =
  "mb-2 block font-mono text-[9px] tracking-wider text-[#470d20]";

function makeId() {
  return crypto.randomUUID();
}

function createCombinations(
  groups: VariantOptionGroup[],
): Record<string, string>[] {
  const validGroups = groups
    .map((group) => ({
      ...group,
      name: group.name.trim(),
      values: group.values.map((value) => value.trim()).filter(Boolean),
    }))
    .filter((group) => group.name && group.values.length > 0);

  if (validGroups.length === 0) return [];

  return validGroups.reduce<Record<string, string>[]>(
    (combinations, group) =>
      combinations.flatMap((combination) =>
        group.values.map((value) => ({
          ...combination,
          [group.name]: value,
        })),
      ),
    [{}],
  );
}

function combinationKey(values: Record<string, string>) {
  return Object.entries(values)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}:${value}`)
    .join("|");
}

function makeVariantName(values: Record<string, string>) {
  return Object.values(values).join(" / ");
}

function calculateDiscountedPrice(original: string, discount: string) {
  const originalValue = Number(original);
  const discountValue = Number(discount);

  if (
    !original.trim() ||
    !Number.isFinite(originalValue) ||
    originalValue <= 0
  ) {
    return null;
  }

  if (
    !discount.trim() ||
    !Number.isFinite(discountValue) ||
    discountValue < 0 ||
    discountValue > 99.99
  ) {
    return originalValue;
  }

  return Math.round(originalValue * (1 - discountValue / 100) * 100) / 100;
}

function getDiscountPercent(original: string, selling: string) {
  const originalValue = Number(original);
  const sellingValue = Number(selling);

  if (
    !Number.isFinite(originalValue) ||
    !Number.isFinite(sellingValue) ||
    originalValue <= 0 ||
    sellingValue < 0 ||
    sellingValue >= originalValue
  ) {
    return 0;
  }

  return Math.round(((originalValue - sellingValue) / originalValue) * 100);
}

function formatBDT(value: number) {
  return `৳${value.toLocaleString("en-BD", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

export default function ProductVariantsEditor({
  groups,
  variants,
  onGroupsChange,
  onVariantsChange,
  baseSku,
}: Props) {
  const [newGroupName, setNewGroupName] = useState("");
  const [newValues, setNewValues] = useState<Record<string, string>>({});

  const combinations = useMemo(() => createCombinations(groups), [groups]);

  const activeCount = variants.filter((variant) => variant.is_active).length;

  function addGroup() {
    const name = newGroupName.trim();

    if (!name) return;

    if (
      groups.some(
        (group) => group.name.trim().toLowerCase() === name.toLowerCase(),
      )
    ) {
      return;
    }

    onGroupsChange([
      ...groups,
      {
        id: makeId(),
        name,
        values: [],
      },
    ]);

    setNewGroupName("");
  }

  function removeGroup(groupId: string) {
    onGroupsChange(groups.filter((group) => group.id !== groupId));
  }

  function updateGroupName(groupId: string, name: string) {
    onGroupsChange(
      groups.map((group) =>
        group.id === groupId ? { ...group, name } : group,
      ),
    );
  }

  function addGroupValue(groupId: string) {
    const value = (newValues[groupId] ?? "").trim();

    if (!value) return;

    onGroupsChange(
      groups.map((group) => {
        if (group.id !== groupId) return group;

        if (
          group.values.some(
            (existing) => existing.toLowerCase() === value.toLowerCase(),
          )
        ) {
          return group;
        }

        return {
          ...group,
          values: [...group.values, value],
        };
      }),
    );

    setNewValues((current) => ({
      ...current,
      [groupId]: "",
    }));
  }

  function removeGroupValue(groupId: string, value: string) {
    onGroupsChange(
      groups.map((group) =>
        group.id === groupId
          ? {
              ...group,
              values: group.values.filter((item) => item !== value),
            }
          : group,
      ),
    );
  }

  function generateVariants() {
    if (combinations.length === 0) return;

    const existing = new Map(
      variants.map((variant) => [
        combinationKey(variant.option_values),
        variant,
      ]),
    );

    const generated = combinations.map((optionValues, index) => {
      const key = combinationKey(optionValues);
      const previous = existing.get(key);

      if (previous) {
        return {
          ...previous,
          variant_name: makeVariantName(optionValues),
          option_values: optionValues,
          sort_order: index,
        };
      }

      const sequence = String(index + 1).padStart(3, "0");

      return {
        id: makeId(),
        variant_name: makeVariantName(optionValues),
        option_values: optionValues,
        sku: baseSku.trim() ? `${baseSku.trim()}-${sequence}` : "",
        price: "",
        compareAtPrice: "",
        stock_quantity: "0",
        image_url: "",
        is_active: true,
        sort_order: index,
      };
    });

    onVariantsChange(generated);
  }

  function updateVariant(
    index: number,
    field: keyof ProductVariantDraft,
    value: string | boolean,
  ) {
    onVariantsChange(
      variants.map((variant, variantIndex) =>
        variantIndex === index ? { ...variant, [field]: value } : variant,
      ),
    );
  }

  function removeVariant(index: number) {
    onVariantsChange(variants.filter((_, itemIndex) => itemIndex !== index));
  }

  function updateVariantDiscount(index: number, discount: string) {
    onVariantsChange(
      variants.map((variant, variantIndex) => {
        if (variantIndex !== index) return variant;

        const original = Number(variant.compareAtPrice);
        const percent = Number(discount);

        if (
          !variant.compareAtPrice.trim() ||
          !Number.isFinite(original) ||
          original <= 0 ||
          !discount.trim() ||
          !Number.isFinite(percent) ||
          percent < 0 ||
          percent > 99.99
        ) {
          return {
            ...variant,
            price: "",
          };
        }

        const selling = Math.round(original * (1 - percent / 100) * 100) / 100;

        return {
          ...variant,
          price: selling.toFixed(2),
        };
      }),
    );
  }

  return (
    <div>
      <div className="mb-7">
        <p className="font-mono text-[9px] tracking-[0.2em] text-[#9b806b]">
          05 / PRODUCT VARIANTS
        </p>

        <h2 className="mt-2 font-serif text-3xl text-[#350817]">
          Options & variations
        </h2>

        <p className="mt-2 text-xs leading-5 text-[#350817]/50">
          Create options such as size and colour. Each generated combination
          keeps its own SKU, pricing and stock quantity.
        </p>
      </div>

      <div className="space-y-5">
        <div className="border border-[#470d20]/10 bg-[#f8f4ed] p-5">
          <div className="mb-4 flex items-center gap-2">
            <Layers3 size={16} className="text-[#470d20]" />

            <h3 className="font-serif text-xl text-[#350817]">Option groups</h3>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              value={newGroupName}
              onChange={(event) => setNewGroupName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  addGroup();
                }
              }}
              placeholder="e.g. Size, Colour, Material"
              className={inputClass}
            />

            <button
              type="button"
              onClick={addGroup}
              disabled={!newGroupName.trim()}
              className="inline-flex shrink-0 items-center justify-center gap-2 bg-[#470d20] px-5 py-3 font-mono text-[9px] tracking-wider text-[#f1e8d8] transition-colors hover:bg-[#64152f] disabled:opacity-40"
            >
              <Plus size={14} />
              ADD OPTION
            </button>
          </div>

          {groups.length > 0 && (
            <div className="mt-5 space-y-4">
              {groups.map((group) => (
                <div
                  key={group.id}
                  className="border border-[#470d20]/10 bg-white p-4"
                >
                  <div className="flex items-center gap-3">
                    <input
                      value={group.name}
                      onChange={(event) =>
                        updateGroupName(group.id, event.target.value)
                      }
                      className={`${inputClass} font-medium`}
                      aria-label="Option group name"
                    />

                    <button
                      type="button"
                      onClick={() => removeGroup(group.id)}
                      aria-label={`Remove ${group.name} option`}
                      className="flex h-10 w-10 shrink-0 items-center justify-center text-[#806c59] transition-colors hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {group.values.map((value) => (
                      <span
                        key={value}
                        className="inline-flex items-center gap-2 border border-[#470d20]/15 bg-[#f8f4ed] px-3 py-2 text-xs text-[#350817]"
                      >
                        {value}

                        <button
                          type="button"
                          onClick={() => removeGroupValue(group.id, value)}
                          aria-label={`Remove ${value}`}
                          className="text-[#806c59] hover:text-red-700"
                        >
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                  </div>

                  <div className="mt-3 flex gap-2">
                    <input
                      value={newValues[group.id] ?? ""}
                      onChange={(event) =>
                        setNewValues((current) => ({
                          ...current,
                          [group.id]: event.target.value,
                        }))
                      }
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          event.preventDefault();
                          addGroupValue(group.id);
                        }
                      }}
                      placeholder={`Add ${group.name.toLowerCase()} value`}
                      className={inputClass}
                    />

                    <button
                      type="button"
                      onClick={() => addGroupValue(group.id)}
                      disabled={!(newValues[group.id] ?? "").trim()}
                      className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#470d20]/20 text-[#470d20] transition-colors hover:bg-[#470d20] hover:text-[#f1e8d8] disabled:opacity-40"
                      aria-label="Add option value"
                    >
                      <Plus size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {groups.length > 0 && (
          <div className="flex flex-col gap-3 border border-[#470d20]/10 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-[#350817]">
                {combinations.length} possible combinations
              </p>

              <p className="mt-1 text-[11px] text-[#350817]/50">
                Generate combinations from your option groups.
              </p>
            </div>

            <button
              type="button"
              onClick={generateVariants}
              disabled={combinations.length === 0}
              className="inline-flex items-center justify-center gap-2 bg-[#470d20] px-5 py-3 font-mono text-[9px] tracking-wider text-[#f1e8d8] transition-colors hover:bg-[#64152f] disabled:opacity-40"
            >
              <Layers3 size={14} />
              GENERATE VARIANTS
            </button>
          </div>
        )}

        {variants.length > 0 && (
          <div>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-serif text-2xl text-[#350817]">
                  Variant inventory
                </h3>

                <p className="mt-1 text-[11px] text-[#350817]/50">
                  {variants.length} variants · {activeCount} active
                </p>
              </div>

              <span className="bg-[#470d20]/5 px-3 py-2 font-mono text-[9px] tracking-wider text-[#470d20]">
                {variants.length} COMBINATIONS
              </span>
            </div>

            <div className="space-y-5">
              {variants.map((variant, index) => {
                const discount = getDiscountPercent(
                  variant.compareAtPrice,
                  variant.price,
                );

                const calculatedPrice = calculateDiscountedPrice(
                  variant.compareAtPrice,
                  discount.toString(),
                );

                return (
                  <div
                    key={variant.id ?? `${variant.variant_name}-${index}`}
                    className={`border bg-white p-4 sm:p-5 ${
                      variant.is_active
                        ? "border-[#470d20]/15"
                        : "border-[#470d20]/5 opacity-60"
                    }`}
                  >
                    <div className="mb-5 flex items-start justify-between gap-3">
                      <div>
                        <p className="font-mono text-[9px] tracking-wider text-[#9b806b]">
                          VARIANT {String(index + 1).padStart(2, "0")}
                        </p>

                        <h4 className="mt-1 font-serif text-xl text-[#350817]">
                          {variant.variant_name || "Unnamed variant"}
                        </h4>

                        <p className="mt-1 text-[10px] text-[#350817]/45">
                          {Object.entries(variant.option_values)
                            .map(([key, value]) => `${key}: ${value}`)
                            .join(" · ")}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeVariant(index)}
                        aria-label={`Remove ${variant.variant_name}`}
                        className="flex h-9 w-9 shrink-0 items-center justify-center text-[#806c59] transition-colors hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className={labelClass}>SKU / VARIANT CODE</label>

                        <input
                          value={variant.sku}
                          onChange={(event) =>
                            updateVariant(index, "sku", event.target.value)
                          }
                          placeholder="Auto-generated SKU"
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label className={labelClass}>STOCK QUANTITY *</label>

                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={variant.stock_quantity}
                          onChange={(event) =>
                            updateVariant(
                              index,
                              "stock_quantity",
                              event.target.value,
                            )
                          }
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label className={labelClass}>
                          ORIGINAL PRICE (BDT)
                        </label>

                        <input
                          type="number"
                          min="0.01"
                          step="0.01"
                          value={variant.compareAtPrice}
                          onChange={(event) => {
                            const original = event.target.value;

                            onVariantsChange(
                              variants.map((item, itemIndex) =>
                                itemIndex === index
                                  ? {
                                      ...item,
                                      compareAtPrice: original,
                                      price: "",
                                    }
                                  : item,
                              ),
                            );
                          }}
                          placeholder="Leave blank to inherit product price"
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label className={labelClass}>DISCOUNT (%)</label>

                        <input
                          type="number"
                          min="0"
                          max="99.99"
                          step="0.01"
                          value={
                            variant.compareAtPrice &&
                            variant.price &&
                            discount > 0
                              ? discount
                              : ""
                          }
                          onChange={(event) =>
                            updateVariantDiscount(index, event.target.value)
                          }
                          placeholder="0"
                          disabled={!variant.compareAtPrice.trim()}
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div className="mt-4 border border-[#470d20]/10 bg-[#f8f4ed] p-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="font-mono text-[9px] tracking-wider text-[#806c59]">
                            CALCULATED VARIANT PRICE
                          </p>

                          <p className="mt-1 font-serif text-2xl text-[#470d20]">
                            {variant.price
                              ? formatBDT(Number(variant.price))
                              : "Inherits product price"}
                          </p>
                        </div>

                        {variant.price &&
                          Number(variant.compareAtPrice) >
                            Number(variant.price) && (
                            <div className="text-right">
                              <p className="text-xs text-[#806c59] line-through">
                                {formatBDT(Number(variant.compareAtPrice))}
                              </p>

                              <span className="mt-1 inline-block bg-[#470d20] px-2 py-1 font-mono text-[9px] text-[#f1e8d8]">
                                {discount}% OFF
                              </span>
                            </div>
                          )}
                      </div>

                      {variant.compareAtPrice &&
                        calculatedPrice !== null &&
                        discount === 0 && (
                          <p className="mt-2 text-[10px] text-[#806c59]">
                            Enter a discount percentage to calculate a variant
                            price below its original price.
                          </p>
                        )}
                    </div>

                    <div className="mt-4">
                      <label className={labelClass}>VARIANT IMAGE URL</label>

                      <input
                        value={variant.image_url}
                        onChange={(event) =>
                          updateVariant(index, "image_url", event.target.value)
                        }
                        placeholder="Optional image URL"
                        className={inputClass}
                      />
                    </div>

                    <label className="mt-5 flex cursor-pointer items-center gap-3 border-t border-[#470d20]/10 pt-4">
                      <input
                        type="checkbox"
                        checked={variant.is_active}
                        onChange={(event) =>
                          updateVariant(
                            index,
                            "is_active",
                            event.target.checked,
                          )
                        }
                        className="h-4 w-4 accent-[#470d20]"
                      />

                      <span className="text-xs text-[#350817]">
                        Active and available for purchase
                      </span>

                      {variant.is_active && (
                        <Check size={14} className="ml-auto text-[#470d20]" />
                      )}
                    </label>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {groups.length === 0 && (
          <div className="border border-dashed border-[#470d20]/20 bg-[#f8f4ed] px-5 py-8 text-center">
            <Layers3
              size={25}
              strokeWidth={1.2}
              className="mx-auto text-[#9b806b]"
            />

            <p className="mt-3 font-serif text-xl text-[#350817]">
              No variants yet
            </p>

            <p className="mt-1 text-xs text-[#350817]/50">
              Add an option group above if this product comes in different
              sizes, colours or other variations.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
