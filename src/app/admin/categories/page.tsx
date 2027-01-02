"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Image as ImageIcon,
  ImagePlus,
  Layers3,
  LoaderCircle,
  Pencil,
  Plus,
  Save,
  Trash2,
  X,
} from "lucide-react";

type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  sort_order: number;
  is_active: boolean;
};

type CategoryForm = {
  name: string;
  slug: string;
  description: string;
  sort_order: string;
  is_active: boolean;
};

const emptyForm: CategoryForm = {
  name: "",
  slug: "",
  description: "",
  sort_order: "1",
  is_active: true,
};

const inputClass =
  "w-full rounded-xl border border-[#470d20]/15 bg-[#f8f4ed] px-4 py-3 text-sm text-[#350817] outline-none transition placeholder:text-[#350817]/35 focus:border-[#64152f]";

const labelClass =
  "mb-2 block font-mono text-[10px] tracking-[0.14em] text-[#9b806b]";

function createSlug(value: string) {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CategoryForm>(emptyForm);
  const [image, setImage] = useState<File | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imagePreviewFailed, setImagePreviewFailed] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function loadCategories() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/categories", {
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to load categories.");
      }

      setCategories(result.categories ?? []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load categories.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;

    async function initialLoad() {
      try {
        const response = await fetch("/api/admin/categories", {
          cache: "no-store",
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || "Unable to load categories.");
        }

        if (!cancelled) {
          setCategories(result.categories ?? []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Unable to load categories.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void initialLoad();

    return () => {
      cancelled = true;
    };
  }, []);

  function resetForm() {
    setEditingId(null);
    setForm(emptyForm);
    setImage(null);
    setRemoveImage(false);
    setImagePreview(null);
    setImagePreviewFailed(false);
    setError("");
    setSuccess("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function startCreate() {
    resetForm();

    setForm({
      ...emptyForm,
      sort_order: String(
        categories.length
          ? Math.max(...categories.map((category) => category.sort_order)) + 1
          : 1,
      ),
    });
  }

  function startEdit(category: Category) {
    setEditingId(category.id);

    setForm({
      name: category.name,
      slug: category.slug,
      description: category.description ?? "",
      sort_order: String(category.sort_order),
      is_active: category.is_active,
    });

    setImage(null);
    setRemoveImage(false);
    setImagePreviewFailed(false);
    setImagePreview(category.image_url);
    setError("");
    setSuccess("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function updateForm<K extends keyof CategoryForm>(
    key: K,
    value: CategoryForm[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function handleImageChange(file: File | null) {
    setError("");

    if (!file) {
      setImage(null);
      return;
    }

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Choose a JPG, PNG or WebP image.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be 5 MB or smaller.");
      return;
    }

    setImage(file);
    setImagePreview(URL.createObjectURL(file));
    setImagePreviewFailed(false);
    setRemoveImage(false);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const data = new FormData();

      data.append("name", form.name);
      data.append("slug", form.slug || createSlug(form.name));
      data.append("description", form.description);
      data.append("sort_order", form.sort_order);
      data.append("is_active", String(form.is_active));
      data.append("remove_image", String(removeImage));

      if (image) {
        data.append("image", image);
      }

      if (editingId) {
        data.append("id", editingId);
      }

      const response = await fetch("/api/admin/categories", {
        method: editingId ? "PATCH" : "POST",
        body: data,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to save category.");
      }

      const message = editingId ? "Category updated." : "Category created.";

      resetForm();
      await loadCategories();
      setSuccess(message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save category.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(category: Category) {
    setError("");
    setSuccess("");

    const data = new FormData();

    data.append("id", category.id);
    data.append("name", category.name);
    data.append("slug", category.slug);
    data.append("description", category.description ?? "");
    data.append("sort_order", String(category.sort_order));
    data.append("is_active", String(!category.is_active));

    try {
      const response = await fetch("/api/admin/categories", {
        method: "PATCH",
        body: data,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to update category.");
      }

      setCategories((current) =>
        current.map((item) =>
          item.id === category.id ? result.category : item,
        ),
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update category.",
      );
    }
  }

  async function deleteCategory(category: Category) {
    const confirmed = window.confirm(
      `Delete "${category.name}"? This cannot be undone.`,
    );

    if (!confirmed) return;

    setDeletingId(category.id);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/admin/categories", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id: category.id }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to delete category.");
      }

      setCategories((current) =>
        current.filter((item) => item.id !== category.id),
      );

      if (editingId === category.id) {
        resetForm();
      }

      setSuccess("Category deleted.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete category.",
      );
    } finally {
      setDeletingId(null);
    }
  }

  async function moveCategory(category: Category, direction: -1 | 1) {
    const ordered = [...categories].sort((a, b) => a.sort_order - b.sort_order);

    const index = ordered.findIndex((item) => item.id === category.id);
    const target = ordered[index + direction];

    if (!target) return;

    const firstOrder = category.sort_order;
    const secondOrder = target.sort_order;

    const updateOrder = async (
      item: Category,
      sortOrder: number,
    ): Promise<Category> => {
      const data = new FormData();

      data.append("id", item.id);
      data.append("name", item.name);
      data.append("slug", item.slug);
      data.append("description", item.description ?? "");
      data.append("sort_order", String(sortOrder));
      data.append("is_active", String(item.is_active));

      const response = await fetch("/api/admin/categories", {
        method: "PATCH",
        body: data,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to update category order.");
      }

      return result.category as Category;
    };

    try {
      const [updatedFirst, updatedSecond] = await Promise.all([
        updateOrder(category, secondOrder),
        updateOrder(target, firstOrder),
      ]);

      setCategories((current) =>
        current
          .map((item) => {
            if (item.id === updatedFirst.id) return updatedFirst;
            if (item.id === updatedSecond.id) return updatedSecond;
            return item;
          })
          .sort((a, b) => a.sort_order - b.sort_order),
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to reorder categories.",
      );

      await loadCategories();
    }
  }

  const activeCount = categories.filter(
    (category) => category.is_active,
  ).length;

  return (
    <main className="min-h-screen bg-[#f8f4ed] text-[#350817]">
      <header className="border-b border-[#470d20]/10 bg-[#350817] text-[#f1e8d8]">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between px-6 py-5 lg:px-10">
          <Link href="/admin" className="font-serif text-3xl tracking-[0.15em]">
            AURELIS
          </Link>

          <Link
            href="/admin"
            className="flex items-center gap-2 text-xs text-[#f1e8d8]/75 transition hover:text-white"
          >
            <ArrowLeft size={15} />
            Dashboard
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-[1200px] px-6 py-12 lg:px-10 lg:py-16">
        <div className="mb-10">
          <p className="font-mono text-[10px] tracking-[0.25em] text-[#9b806b]">
            AURELIS / STORE MANAGEMENT
          </p>

          <div className="mt-4 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <h1 className="font-serif text-5xl sm:text-6xl">
                Categories<span className="italic">.</span>
              </h1>

              <p className="mt-3 text-sm text-[#350817]/60">
                Organise the collections that shape your store.
              </p>
            </div>

            <button
              type="button"
              onClick={startCreate}
              className="flex items-center justify-center gap-2 rounded-xl bg-[#470d20] px-5 py-3 text-xs font-medium tracking-wide text-[#f1e8d8] transition hover:bg-[#64152f]"
            >
              <Plus size={16} />
              ADD CATEGORY
            </button>
          </div>
        </div>

        <section className="mb-8 grid gap-4 sm:grid-cols-3">
          {[
            {
              label: "TOTAL CATEGORIES",
              value: categories.length,
            },
            {
              label: "ACTIVE",
              value: activeCount,
            },
            {
              label: "INACTIVE",
              value: categories.length - activeCount,
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-[#470d20]/10 bg-white/65 p-6"
            >
              <p className="font-mono text-[9px] tracking-[0.15em] text-[#9b806b]">
                {stat.label}
              </p>

              <p className="mt-4 font-serif text-4xl">
                {loading ? "—" : stat.value}
              </p>
            </div>
          ))}
        </section>

        {(error || success) && (
          <div
            className={`mb-6 flex items-start justify-between gap-4 rounded-xl border px-4 py-3 text-sm ${
              error
                ? "border-red-300 bg-red-50 text-red-800"
                : "border-[#64152f]/20 bg-[#470d20]/5 text-[#470d20]"
            }`}
          >
            <p>{error || success}</p>

            <button
              type="button"
              onClick={() => {
                setError("");
                setSuccess("");
              }}
              aria-label="Dismiss message"
            >
              <X size={16} />
            </button>
          </div>
        )}

        <section className="mb-10 overflow-hidden rounded-2xl border border-[#470d20]/10 bg-white/75 shadow-sm">
          <div className="flex items-center justify-between border-b border-[#470d20]/10 px-6 py-5 sm:px-8">
            <div>
              <p className="font-mono text-[9px] tracking-[0.18em] text-[#9b806b]">
                {editingId ? "EDIT COLLECTION" : "NEW COLLECTION"}
              </p>

              <h2 className="mt-1 font-serif text-2xl">
                {editingId ? "Update category" : "Create a category"}
              </h2>
            </div>

            <Layers3 size={21} className="text-[#64152f]" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-6 p-6 sm:p-8">
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="category-name" className={labelClass}>
                  CATEGORY NAME *
                </label>

                <input
                  id="category-name"
                  required
                  maxLength={100}
                  value={form.name}
                  onChange={(event) => {
                    const name = event.target.value;

                    setForm((current) => ({
                      ...current,
                      name,
                      slug: current.slug ? current.slug : createSlug(name),
                    }));
                  }}
                  placeholder="Fashion & Accessories"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="category-slug" className={labelClass}>
                  URL SLUG *
                </label>

                <input
                  id="category-slug"
                  required
                  value={form.slug}
                  onChange={(event) =>
                    updateForm("slug", createSlug(event.target.value))
                  }
                  placeholder="fashion-accessories"
                  className={inputClass}
                />

                <p className="mt-2 text-[10px] text-[#350817]/45">
                  Storefront URL: /categories/
                  {form.slug || "your-category"}
                </p>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="category-description" className={labelClass}>
                  DESCRIPTION
                </label>

                <textarea
                  id="category-description"
                  rows={3}
                  maxLength={500}
                  value={form.description}
                  onChange={(event) =>
                    updateForm("description", event.target.value)
                  }
                  placeholder="A short introduction to this collection..."
                  className={`${inputClass} resize-y`}
                />
              </div>

              <div>
                <label htmlFor="category-order" className={labelClass}>
                  DISPLAY ORDER
                </label>

                <input
                  id="category-order"
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={form.sort_order}
                  onChange={(event) =>
                    updateForm("sort_order", event.target.value)
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>VISIBILITY</label>

                <button
                  type="button"
                  onClick={() => updateForm("is_active", !form.is_active)}
                  className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-sm transition ${
                    form.is_active
                      ? "border-[#64152f]/30 bg-[#470d20]/5 text-[#470d20]"
                      : "border-[#470d20]/15 bg-[#f8f4ed] text-[#350817]/55"
                  }`}
                >
                  <span>
                    {form.is_active ? "Active on storefront" : "Inactive"}
                  </span>

                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      form.is_active ? "bg-[#64152f]" : "bg-[#b9a58a]"
                    }`}
                  />
                </button>
              </div>
            </div>

            <div>
              <label className={labelClass}>CATEGORY COVER IMAGE</label>

              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <div className="flex h-32 w-full items-center justify-center overflow-hidden rounded-xl border border-dashed border-[#470d20]/20 bg-[#f8f4ed] sm:w-48">
                  {imagePreview && !imagePreviewFailed ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={imagePreview}
                      src={imagePreview}
                      alt="Category cover preview"
                      className="h-full w-full object-cover"
                      onError={() => setImagePreviewFailed(true)}
                      onLoad={() => setImagePreviewFailed(false)}
                    />
                  ) : (
                    <div className="px-3 text-center text-[#9b806b]">
                      {imagePreviewFailed ? (
                        <ImageIcon size={25} className="mx-auto" />
                      ) : (
                        <ImagePlus size={25} className="mx-auto" />
                      )}

                      <p className="mt-2 font-mono text-[9px] tracking-wider">
                        {imagePreviewFailed
                          ? "IMAGE UNAVAILABLE"
                          : "NO COVER IMAGE"}
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex flex-col items-start gap-3">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(event) =>
                      handleImageChange(event.target.files?.[0] ?? null)
                    }
                    className="block max-w-full text-xs text-[#350817]/65 file:mr-3 file:rounded-lg file:border-0 file:bg-[#470d20] file:px-4 file:py-2.5 file:text-xs file:text-[#f1e8d8] hover:file:bg-[#64152f]"
                  />

                  <p className="text-[10px] text-[#350817]/45">
                    JPG, PNG or WebP · Maximum 5 MB
                  </p>

                  {imagePreview && (
                    <button
                      type="button"
                      onClick={() => {
                        setImage(null);
                        setImagePreview(null);
                        setImagePreviewFailed(false);
                        setRemoveImage(true);

                        if (fileInputRef.current) {
                          fileInputRef.current.value = "";
                        }
                      }}
                      className="text-xs text-red-700 underline underline-offset-4"
                    >
                      Remove cover image
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-[#470d20]/10 pt-6 sm:flex-row sm:justify-end">
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  disabled={saving}
                  className="rounded-xl border border-[#470d20]/20 px-5 py-3 text-xs text-[#470d20] transition hover:bg-[#470d20]/5 disabled:opacity-50"
                >
                  CANCEL EDITING
                </button>
              )}

              <button
                type="submit"
                disabled={saving}
                className="flex items-center justify-center gap-2 rounded-xl bg-[#470d20] px-6 py-3 text-xs font-medium tracking-wide text-[#f1e8d8] transition hover:bg-[#64152f] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? (
                  <LoaderCircle size={15} className="animate-spin" />
                ) : editingId ? (
                  <Save size={15} />
                ) : (
                  <Plus size={15} />
                )}

                {saving
                  ? "SAVING..."
                  : editingId
                    ? "SAVE CHANGES"
                    : "CREATE CATEGORY"}
              </button>
            </div>
          </form>
        </section>

        <section>
          <div className="mb-5 flex items-end justify-between">
            <div>
              <p className="font-mono text-[9px] tracking-[0.2em] text-[#9b806b]">
                YOUR STORE COLLECTIONS
              </p>

              <h2 className="mt-2 font-serif text-3xl">All categories</h2>
            </div>

            <p className="font-mono text-[9px] text-[#350817]/45">
              {categories.length} TOTAL
            </p>
          </div>

          {loading ? (
            <div className="flex items-center justify-center rounded-2xl border border-[#470d20]/10 bg-white/60 py-16">
              <LoaderCircle size={22} className="animate-spin text-[#64152f]" />
            </div>
          ) : categories.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#470d20]/20 bg-white/50 px-6 py-16 text-center">
              <Layers3 size={28} className="mx-auto text-[#9b806b]" />

              <h3 className="mt-4 font-serif text-2xl">No categories yet</h3>

              <p className="mt-2 text-sm text-[#350817]/55">
                Create your first store collection above.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {[...categories]
                .sort((a, b) => a.sort_order - b.sort_order)
                .map((category, index, ordered) => (
                  <article
                    key={category.id}
                    className="flex flex-col gap-4 rounded-2xl border border-[#470d20]/10 bg-white/75 p-4 shadow-sm sm:flex-row sm:items-center sm:p-5"
                  >
                    <div className="flex h-20 w-full shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#f1e8d8] sm:w-28">
                      {category.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={category.image_url}
                          alt={category.name}
                          className="h-full w-full object-cover"
                          onError={(event) => {
                            event.currentTarget.style.display = "none";
                          }}
                        />
                      ) : (
                        <ImageIcon size={24} className="text-[#9b806b]" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-serif text-2xl">{category.name}</h3>

                        <span
                          className={`rounded-full px-2.5 py-1 font-mono text-[8px] tracking-wider ${
                            category.is_active
                              ? "bg-[#470d20]/10 text-[#470d20]"
                              : "bg-[#b9a58a]/20 text-[#806b58]"
                          }`}
                        >
                          {category.is_active ? "ACTIVE" : "INACTIVE"}
                        </span>
                      </div>

                      <p className="mt-1 break-all font-mono text-[10px] text-[#9b806b]">
                        /categories/{category.slug}
                      </p>

                      {category.description && (
                        <p className="mt-2 line-clamp-2 text-xs text-[#350817]/55">
                          {category.description}
                        </p>
                      )}

                      <p className="mt-2 font-mono text-[9px] text-[#350817]/40">
                        DISPLAY ORDER: {category.sort_order}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                      <div className="flex rounded-lg border border-[#470d20]/10">
                        <button
                          type="button"
                          title="Move up"
                          aria-label={`Move ${category.name} up`}
                          disabled={index === 0}
                          onClick={() => moveCategory(category, -1)}
                          className="p-2.5 text-[#470d20] transition hover:bg-[#470d20]/5 disabled:opacity-25"
                        >
                          <ArrowUp size={15} />
                        </button>

                        <button
                          type="button"
                          title="Move down"
                          aria-label={`Move ${category.name} down`}
                          disabled={index === ordered.length - 1}
                          onClick={() => moveCategory(category, 1)}
                          className="border-l border-[#470d20]/10 p-2.5 text-[#470d20] transition hover:bg-[#470d20]/5 disabled:opacity-25"
                        >
                          <ArrowDown size={15} />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleActive(category)}
                        className="rounded-lg border border-[#470d20]/15 px-3 py-2.5 text-[10px] text-[#470d20] transition hover:bg-[#470d20]/5"
                      >
                        {category.is_active ? "DEACTIVATE" : "ACTIVATE"}
                      </button>

                      <button
                        type="button"
                        onClick={() => startEdit(category)}
                        aria-label={`Edit ${category.name}`}
                        className="rounded-lg border border-[#470d20]/15 p-2.5 text-[#470d20] transition hover:bg-[#470d20]/5"
                      >
                        <Pencil size={15} />
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteCategory(category)}
                        disabled={deletingId === category.id}
                        aria-label={`Delete ${category.name}`}
                        className="rounded-lg border border-red-200 p-2.5 text-red-700 transition hover:bg-red-50 disabled:opacity-50"
                      >
                        {deletingId === category.id ? (
                          <LoaderCircle size={15} className="animate-spin" />
                        ) : (
                          <Trash2 size={15} />
                        )}
                      </button>
                    </div>
                  </article>
                ))}
            </div>
          )}
        </section>

        <div className="mt-12 border-t border-[#470d20]/10 pt-5">
          <Link
            href="/admin"
            className="inline-flex items-center gap-2 text-xs text-[#64152f] transition hover:text-[#350817]"
          >
            <ArrowLeft size={14} />
            Back to dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
