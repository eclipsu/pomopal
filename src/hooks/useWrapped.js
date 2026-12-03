"use client";

import { useQuery } from "@tanstack/react-query";
import axiosClient from "@/utils/axios";
import { useUser } from "@/hooks/useUser";

/** Years with a generated Wrapped for the signed-in user, newest first. */
export function useWrappedYears(options = {}) {
  const { user } = useUser();
  return useQuery({
    queryKey: ["wrapped", "years", user?.id],
    queryFn: async () => (await axiosClient.get("/wrapped")).data?.years ?? [],
    enabled: (options.enabled ?? true) && !!user,
    staleTime: 10 * 60 * 1000,
  });
}

/** The precomputed payload; the pipeline writes it, the API only serves it. */
export function useWrapped(year, options = {}) {
  const { user } = useUser();
  return useQuery({
    queryKey: ["wrapped", year, user?.id],
    queryFn: async () => (await axiosClient.get(`/wrapped/${year}`)).data,
    enabled: (options.enabled ?? true) && !!user && !!year,
    staleTime: 60 * 60 * 1000,
    retry: (count, err) => err?.response?.status !== 404 && count < 2,
  });
}
