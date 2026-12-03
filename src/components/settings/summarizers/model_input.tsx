import { SyntheticEvent, useEffect, useMemo, useState } from "react";
import { sendMessage } from "@lib/browser";
import { FormField } from "@components/settings/settings_layout";
import { ModelProviderId } from "@lib/models/catalog";
import {
  CachedModelList,
  loadCachedModels,
  modelCacheKey,
} from "@lib/models/remote";

export const mergeModelOptions = (
  cached: string[] | undefined,
  builtin: string[],
): string[] => {
  const seen = new Set<string>();
  const merged: string[] = [];

  for (const model of [...(cached ?? []), ...builtin]) {
    if (model && !seen.has(model)) {
      seen.add(model);
      merged.push(model);
    }
  }

  return merged;
};

interface ModelInputProps {
  provider: ModelProviderId;
  listId: string;
  defaultValue?: string;
  builtinModels: string[];
  apikey?: string;
  baseurl?: string;
  onChange: (value: string) => void;
}

export const ModelInput = ({
  provider,
  listId,
  defaultValue,
  builtinModels,
  apikey,
  baseurl,
  onChange,
}: ModelInputProps) => {
  const cacheKey = modelCacheKey(provider, baseurl);
  const [cachedModels, setCachedModels] = useState<string[] | undefined>();
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string>("");
  const [error, setError] = useState<string>("");

  useEffect(() => {
    let active = true;
    setCachedModels(undefined);
    setStatus("");
    setError("");

    loadCachedModels(cacheKey)
      .then((entry) => {
        if (active && entry) {
          setCachedModels(entry.models);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [cacheKey]);

  const options = useMemo(
    () => mergeModelOptions(cachedModels, builtinModels),
    [cachedModels, builtinModels],
  );

  const handleChange = (event: SyntheticEvent<HTMLInputElement>) => {
    onChange(event.currentTarget.value);
  };

  const handleRefresh = async () => {
    setLoading(true);
    setError("");
    setStatus("");

    try {
      const result = (await sendMessage({
        action: "fetch_models",
        payload: { provider, apikey, baseurl },
      })) as CachedModelList;
      setCachedModels(result.models);
      setStatus(`Loaded ${result.models.length} models`);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };

  const inputId = `${provider}-model`;

  return (
    <FormField label="Model" htmlFor={inputId}>
      <div className="flex gap-2 items-center">
        <input
          id={inputId}
          type="text"
          defaultValue={defaultValue}
          onChange={handleChange}
          className="input flex-1 min-w-0"
          list={listId}
          autoComplete="off"
        />
        <datalist id={listId}>
          {options.map((model) => (
            <option key={model} value={model} />
          ))}
        </datalist>
        <button
          type="button"
          className="btn btn-outline shrink-0"
          onClick={handleRefresh}
          disabled={loading}
        >
          {loading ? "Refreshing…" : "Refresh"}
        </button>
      </div>
      {status && (
        <p role="status" className="text-xs text-muted">
          {status}
        </p>
      )}
      {error && (
        <p role="alert" className="text-xs text-error">
          {error}
        </p>
      )}
    </FormField>
  );
};
