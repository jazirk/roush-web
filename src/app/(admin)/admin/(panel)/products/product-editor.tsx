import { adminLookups } from "@/lib/admin-data";
import { site } from "@/lib/site";
import { ProductForm, type ProductFormValues } from "@/components/admin/forms";
import { saveProduct } from "../../actions";

export const emptyProduct: ProductFormValues = {
  nameEn: "",
  nameAr: "",
  slug: "",
  brandId: null,
  categoryId: null,
  descriptionEn: "",
  descriptionAr: "",
  price: "",
  salePrice: "",
  priceOnEnquiry: false,
  colorOptions: [],
  storage: "",
  images: [],
  badgeEn: "",
  badgeAr: "",
  featured: false,
  status: "active",
  seoTitle: "",
  seoDescription: "",
  stock: {},
};

export async function ProductEditor({ initial }: { initial: ProductFormValues }) {
  const { brands, categories, branches } = await adminLookups();
  return (
    <ProductForm
      action={saveProduct}
      initial={initial}
      siteUrl={site.url}
      brands={brands.map((b) => ({ id: b.id, label: b.name }))}
      categories={categories.map((c) => ({ id: c.id, label: c.nameEn, slug: c.slug }))}
      branches={branches.filter((b) => b.active).map((b) => ({ id: b.id, label: `${b.nameEn} (${b.emirateEn})` }))}
    />
  );
}
