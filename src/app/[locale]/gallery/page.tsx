import { useTranslations } from "next-intl";
import { GalleryGrid } from "@/components/gallery/gallery-grid";

export default function GalleryPage() {
  const t = useTranslations("Gallery");
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
      <GalleryGrid />
    </div>
  );
}
