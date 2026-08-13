import { useEffect, useState } from "react";

import { api, ApiError, type ApiMe } from "../lib/api";

export function useApiMe() {
  const [data, setData] = useState<ApiMe | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void api
      .getMe()
      .then((profile) => {
        if (active) setData(profile);
      })
      .catch((reason) => {
        if (active) {
          setError(
            reason instanceof ApiError || reason instanceof Error
              ? reason.message
              : "Unable to load profile.",
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  return { data, error };
}
