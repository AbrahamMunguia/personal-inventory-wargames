"use client";

import { useRef } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { env } from "@/config/env";
import { validateImageFile } from "@/lib/images/validate-image";
import { useEvidenceImageUrl, useUploadEvidenceImage } from "@/lib/query/hooks";
import type { ModelInstance } from "@/lib/domain/types";

export function ImageUpload({ instance }: { instance: ModelInstance }) {
  const t = useTranslations("ImageUpload");
  const inputRef = useRef<HTMLInputElement>(null);
  const uploadImage = useUploadEvidenceImage();
  const imageUrl = useEvidenceImageUrl(instance.evidenceImage?.blobKey);

  if (instance.state !== "finished") {
    return <p className="text-sm text-muted-foreground">{t("finishedOnly")}</p>;
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const validation = validateImageFile(file);
    if (!validation.ok) {
      toast.error(
        validation.reason === "invalid-type"
          ? t("invalidType")
          : t("tooLarge", { maxSizeMb: env.maxImageSizeMb }),
      );
      return;
    }

    uploadImage.mutate(
      { id: instance.id, file },
      { onError: (error) => toast.error(error.message) },
    );
  }

  const inputId = `evidence-image-${instance.id}`;

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={inputId}>{t("label")}</Label>
      {imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageUrl}
          alt=""
          className="max-h-64 w-fit rounded-md border object-contain"
        />
      )}
      <input
        ref={inputRef}
        type="file"
        accept={env.allowedImageMimeTypes.join(",")}
        onChange={handleFileChange}
        className="sr-only"
        id={inputId}
      />
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={uploadImage.isPending}
          onClick={() => inputRef.current?.click()}
        >
          {instance.evidenceImage ? t("replaceButton") : t("uploadButton")}
        </Button>
        <span className="text-xs text-muted-foreground">
          {t("help", { maxSizeMb: env.maxImageSizeMb })}
        </span>
      </div>
    </div>
  );
}
