import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import { renderWithIntl } from "@/test/render-with-intl";
import { ImageUpload } from "./image-upload";
import type { ModelInstance } from "@/lib/domain/types";

const mutate = vi.fn();

vi.mock("@/lib/query/hooks", () => ({
  useUploadEvidenceImage: () => ({ mutate, isPending: false }),
  useEvidenceImageUrl: () => undefined,
}));

vi.mock("sonner", () => ({
  toast: { error: vi.fn() },
}));

const baseInstance: ModelInstance = {
  id: "inst-1",
  modelDefinitionId: "def-1",
  state: "finished",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

function fileInput() {
  return document.getElementById("evidence-image-inst-1") as HTMLInputElement;
}

beforeEach(() => {
  mutate.mockClear();
});

describe("ImageUpload", () => {
  it("shows a finished-only message for a non-finished instance", () => {
    renderWithIntl(<ImageUpload instance={{ ...baseInstance, state: "painting" }} />);
    expect(
      screen.getByText("Mark this build finished to upload a photo."),
    ).toBeInTheDocument();
  });

  it("uploads a valid PNG", async () => {
    const { toast } = await import("sonner");
    renderWithIntl(<ImageUpload instance={baseInstance} />);

    const file = new File([new Uint8Array(10)], "photo.png", { type: "image/png" });
    fireEvent.change(fileInput(), { target: { files: [file] } });

    expect(mutate).toHaveBeenCalledWith(
      { id: "inst-1", file },
      expect.objectContaining({ onError: expect.any(Function) }),
    );
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("rejects a disallowed file type without uploading", async () => {
    const { toast } = await import("sonner");
    renderWithIntl(<ImageUpload instance={baseInstance} />);

    const file = new File([new Uint8Array(10)], "photo.gif", { type: "image/gif" });
    fireEvent.change(fileInput(), { target: { files: [file] } });

    expect(mutate).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledWith("Only PNG and JPG images are allowed.");
  });
});
