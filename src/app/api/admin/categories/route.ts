import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

const BUCKET = "product-images";
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

type CategoryPayload = {
  name: string;
  slug: string;
  description: string | null;
  sort_order: number;
  is_active: boolean;
};

async function authorizeAdmin() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      error: NextResponse.json(
        { error: "You must be signed in to access this resource." },
        { status: 401 },
      ),
    };
  }

  const { data: admin, error: adminError } = await supabase
    .from("admin_users")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (adminError || !admin) {
    return {
      error: NextResponse.json(
        { error: "Administrator access required." },
        { status: 403 },
      ),
    };
  }

  return { user };
}

function normalizeSlug(value: string) {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function getExtension(file: File) {
  const extensions: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
  };

  return extensions[file.type] ?? null;
}

async function uploadCategoryImage(
  admin: ReturnType<typeof createAdminClient>,
  file: File,
) {
  const extension = getExtension(file);

  if (!extension) {
    throw new Error("Only JPG, PNG and WebP images are allowed.");
  }

  if (file.size > MAX_IMAGE_SIZE) {
    throw new Error("Category images must be 5 MB or smaller.");
  }

  const path = `category-covers/${crypto.randomUUID()}.${extension}`;

  const { error } = await admin.storage.from(BUCKET).upload(path, file, {
    contentType: file.type,
    cacheControl: "3600",
    upsert: false,
  });

  if (error) {
    throw new Error(`Image upload failed: ${error.message}`);
  }

  const { data } = admin.storage.from(BUCKET).getPublicUrl(path);

  return data.publicUrl;
}

function getStoragePath(imageUrl: string | null) {
  if (!imageUrl) return null;

  const marker = `/${BUCKET}/`;
  const index = imageUrl.indexOf(marker);

  if (index === -1) return null;

  return imageUrl.slice(index + marker.length).split("?")[0];
}

async function removeCategoryImage(
  admin: ReturnType<typeof createAdminClient>,
  imageUrl: string | null,
) {
  const path = getStoragePath(imageUrl);

  if (!path || !path.startsWith("category-covers/")) return;

  const { error } = await admin.storage.from(BUCKET).remove([path]);

  if (error) {
    console.error("Unable to remove category image:", error.message);
  }
}

function readPayload(formData: FormData): {
  payload: CategoryPayload;
  image: File | null;
  removeImage: boolean;
} {
  const name = String(formData.get("name") ?? "").trim();
  const slugInput = String(formData.get("slug") ?? "").trim();
  const slug = normalizeSlug(slugInput || name);
  const descriptionInput = String(formData.get("description") ?? "").trim();
  const sortOrderInput = String(formData.get("sort_order") ?? "0");
  const sortOrder = Number(sortOrderInput);
  const isActive = String(formData.get("is_active") ?? "true") === "true";

  const imageValue = formData.get("image");
  const image =
    imageValue instanceof File && imageValue.size > 0 ? imageValue : null;

  const removeImage =
    String(formData.get("remove_image") ?? "false") === "true";

  if (!name || name.length > 100) {
    throw new Error(
      "Category name is required and must be 100 characters or fewer.",
    );
  }

  if (!slug || slug.length > 120) {
    throw new Error("Please provide a valid category slug.");
  }

  if (!Number.isInteger(sortOrder) || sortOrder < 0) {
    throw new Error("Display order must be a whole number of 0 or greater.");
  }

  if (descriptionInput.length > 500) {
    throw new Error("Description must be 500 characters or fewer.");
  }

  return {
    payload: {
      name,
      slug,
      description: descriptionInput || null,
      sort_order: sortOrder,
      is_active: isActive,
    },
    image,
    removeImage,
  };
}

export async function GET() {
  const authorization = await authorizeAdmin();

  if ("error" in authorization) return authorization.error;

  const admin = createAdminClient();

  const { data, error } = await admin
    .from("categories")
    .select("id, name, slug, description, image_url, sort_order, is_active")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ categories: data ?? [] });
}

export async function POST(request: NextRequest) {
  const authorization = await authorizeAdmin();

  if ("error" in authorization) return authorization.error;

  const admin = createAdminClient();

  try {
    const formData = await request.formData();
    const { payload, image } = readPayload(formData);

    const imageUrl = image ? await uploadCategoryImage(admin, image) : null;

    const { data, error } = await admin
      .from("categories")
      .insert({
        ...payload,
        image_url: imageUrl,
      })
      .select("id, name, slug, description, image_url, sort_order, is_active")
      .single();

    if (error) {
      if (imageUrl) await removeCategoryImage(admin, imageUrl);

      return NextResponse.json(
        {
          error:
            error.code === "23505"
              ? "A category with this name or slug already exists."
              : error.message,
        },
        { status: error.code === "23505" ? 409 : 500 },
      );
    }

    return NextResponse.json({ category: data }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Unable to create category.",
      },
      { status: 400 },
    );
  }
}

export async function PATCH(request: NextRequest) {
  const authorization = await authorizeAdmin();

  if ("error" in authorization) return authorization.error;

  const admin = createAdminClient();

  try {
    // Read the request body exactly once.
    const formData = await request.formData();

    const id = String(formData.get("id") ?? "").trim();

    if (!id) {
      return NextResponse.json(
        { error: "Category ID is required." },
        { status: 400 },
      );
    }

    // Reuse the already-read FormData.
    const { payload, image, removeImage } = readPayload(formData);

    const { data: existing, error: existingError } = await admin
      .from("categories")
      .select("id, image_url")
      .eq("id", id)
      .maybeSingle();

    if (existingError) {
      return NextResponse.json(
        { error: existingError.message },
        { status: 500 },
      );
    }

    if (!existing) {
      return NextResponse.json(
        { error: "Category not found." },
        { status: 404 },
      );
    }

    let imageUrl = existing.image_url;

    if (image) {
      imageUrl = await uploadCategoryImage(admin, image);
    } else if (removeImage) {
      imageUrl = null;
    }

    const { data, error } = await admin
      .from("categories")
      .update({
        ...payload,
        image_url: imageUrl,
      })
      .eq("id", id)
      .select("id, name, slug, description, image_url, sort_order, is_active")
      .single();

    if (error) {
      if (image && imageUrl !== existing.image_url) {
        await removeCategoryImage(admin, imageUrl);
      }

      return NextResponse.json(
        {
          error:
            error.code === "23505"
              ? "A category with this name or slug already exists."
              : error.message,
        },
        { status: error.code === "23505" ? 409 : 500 },
      );
    }

    if (existing.image_url && existing.image_url !== imageUrl) {
      await removeCategoryImage(admin, existing.image_url);
    }

    return NextResponse.json({ category: data });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Unable to update category.",
      },
      { status: 400 },
    );
  }
}

export async function DELETE(request: NextRequest) {
  const authorization = await authorizeAdmin();

  if ("error" in authorization) return authorization.error;

  const admin = createAdminClient();

  try {
    const body = await request.json();
    const id = String(body.id ?? "").trim();

    if (!id) {
      return NextResponse.json(
        { error: "Category ID is required." },
        { status: 400 },
      );
    }

    const { data: existing, error: existingError } = await admin
      .from("categories")
      .select("id, image_url")
      .eq("id", id)
      .maybeSingle();

    if (existingError) {
      return NextResponse.json(
        { error: existingError.message },
        { status: 500 },
      );
    }

    if (!existing) {
      return NextResponse.json(
        { error: "Category not found." },
        { status: 404 },
      );
    }

    const { error } = await admin.from("categories").delete().eq("id", id);

    if (error) {
      return NextResponse.json(
        {
          error:
            error.code === "23503"
              ? "This category is assigned to existing products. Reassign those products before deleting the category."
              : error.message,
        },
        { status: error.code === "23503" ? 409 : 500 },
      );
    }

    await removeCategoryImage(admin, existing.image_url);

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Unable to delete category.",
      },
      { status: 400 },
    );
  }
}
