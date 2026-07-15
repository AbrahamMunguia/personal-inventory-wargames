"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  modelRepository,
  type CreateInstanceInput,
  type DefinitionFilter,
  type InstanceFilter,
} from "@/lib/db/repository";
import type { ModelDefinitionInput } from "@/lib/domain/schemas";
import type { ModelState } from "@/lib/domain/types";
import { getAiAnalysisProvider } from "@/lib/ai/get-provider";
import { runAiAnalysis } from "@/lib/ai/provider";

const definitionsKey = (filter?: DefinitionFilter) =>
  ["modelDefinitions", filter ?? null] as const;
const definitionKey = (id: string) => ["modelDefinitions", "one", id] as const;
const instancesKey = (filter?: InstanceFilter) =>
  ["modelInstances", filter ?? null] as const;
const instanceKey = (id: string) => ["modelInstances", "one", id] as const;

function useInvalidateAll() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ["modelDefinitions"] });
    queryClient.invalidateQueries({ queryKey: ["modelInstances"] });
  };
}

export function useModelDefinitions(filter?: DefinitionFilter) {
  return useQuery({
    queryKey: definitionsKey(filter),
    queryFn: () => modelRepository.listDefinitions(filter),
  });
}

export function useModelDefinition(id: string | undefined) {
  return useQuery({
    queryKey: definitionKey(id ?? ""),
    queryFn: () => modelRepository.getDefinition(id as string),
    enabled: Boolean(id),
  });
}

export function useCreateModelDefinition() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: (input: ModelDefinitionInput) =>
      modelRepository.createDefinition(input),
    onSuccess: invalidate,
  });
}

export function useUpdateModelDefinition() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: ModelDefinitionInput }) =>
      modelRepository.updateDefinition(id, input),
    onSuccess: invalidate,
  });
}

export function useDeleteModelDefinition() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: (id: string) => modelRepository.deleteDefinition(id),
    onSuccess: invalidate,
  });
}

export function useModelInstances(filter?: InstanceFilter) {
  return useQuery({
    queryKey: instancesKey(filter),
    queryFn: () => modelRepository.listInstances(filter),
  });
}

export function useModelInstance(id: string | undefined) {
  return useQuery({
    queryKey: instanceKey(id ?? ""),
    queryFn: () => modelRepository.getInstance(id as string),
    enabled: Boolean(id),
  });
}

export function useCreateModelInstance() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: (input: CreateInstanceInput) =>
      modelRepository.createInstance(input),
    onSuccess: invalidate,
  });
}

export function useUpdateInstanceState() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: ({ id, state }: { id: string; state: ModelState }) =>
      modelRepository.updateInstanceState(id, state),
    onSuccess: invalidate,
  });
}

export function useUpdateInstanceDescription() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: ({ id, description }: { id: string; description: string }) =>
      modelRepository.updateInstanceDescription(id, description),
    onSuccess: invalidate,
  });
}

export function useUploadEvidenceImage() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: ({ id, file }: { id: string; file: File }) =>
      modelRepository.uploadEvidenceImage(id, file),
    onSuccess: invalidate,
  });
}

/** Loads a stored evidence image as an object URL and revokes it on cleanup/change. */
export function useEvidenceImageUrl(blobKey: string | undefined) {
  const [fetched, setFetched] = useState<{ blobKey: string; url: string } | undefined>(
    undefined,
  );

  useEffect(() => {
    if (!blobKey) return;
    let cancelled = false;
    let objectUrl: string | undefined;

    modelRepository.getEvidenceImageBlob(blobKey).then((blob) => {
      if (cancelled || !blob) return;
      objectUrl = URL.createObjectURL(blob);
      setFetched({ blobKey, url: objectUrl });
    });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [blobKey]);

  return blobKey && fetched?.blobKey === blobKey ? fetched.url : undefined;
}

export function useGenerateAiAnalysis() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: async (instanceId: string) => {
      const target = await modelRepository.getInstance(instanceId);
      if (!target) throw new Error(`Model instance "${instanceId}" was not found.`);

      const targetDefinition = await modelRepository.getDefinition(
        target.modelDefinitionId,
      );
      if (!targetDefinition) {
        throw new Error(
          `Model definition "${target.modelDefinitionId}" was not found.`,
        );
      }

      const finished = await modelRepository.listInstances({
        state: "finished",
      });
      const priorFinishedInstances = finished
        .filter((instance) => instance.id !== instanceId)
        .sort((a, b) => (b.finishedAt ?? "").localeCompare(a.finishedAt ?? ""));

      const analysis = await runAiAnalysis(getAiAnalysisProvider(), {
        target,
        targetDefinition,
        priorFinishedInstances,
      });

      return modelRepository.saveAiAnalysis(instanceId, analysis);
    },
    onSuccess: invalidate,
  });
}
