import { SettingsFormProps } from "@src/components/types";
import { requestHostPermissions } from "@lib/browser";
import {
  DEFAULT_NOTE_TEMPLATE,
  findClipperPort,
  JoplinNotebook,
  listNotebooks,
  requestAuthToken,
  waitForAuth,
} from "@lib/joplin";
import { useEffect, useState } from "react";

const JOPLIN_ORIGINS = ["http://127.0.0.1/*", "http://localhost/*"];

const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : String(error);

const JoplinSettings = ({ settings, dispatch }: SettingsFormProps) => {
  const { exporters: { joplin = {} } = {} } = settings;
  const [port, setPort] = useState(joplin.port ? String(joplin.port) : "");
  const [notebooks, setNotebooks] = useState<JoplinNotebook[]>([]);
  const [status, setStatus] = useState("");
  const [connecting, setConnecting] = useState(false);

  const update = (payload: Record<string, unknown>) =>
    dispatch({ type: "exporters/joplin/update", payload });

  useEffect(() => {
    if (!joplin.token) {
      return;
    }

    let cancelled = false;

    const load = async () => {
      try {
        const found = await findClipperPort(joplin.port);
        const items = await listNotebooks(found, joplin.token as string);

        if (!cancelled) {
          setNotebooks(items);
        }
      } catch (error) {
        if (!cancelled) {
          setStatus(messageOf(error));
        }
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [joplin.token, joplin.port]);

  const connect = async () => {
    setConnecting(true);
    setStatus("Looking for Joplin…");

    try {
      const allowed = await requestHostPermissions(JOPLIN_ORIGINS);

      if (!allowed) {
        setStatus("Permission to reach Joplin was denied.");
        return;
      }

      const parsedPort = Number.parseInt(port, 10);
      const configuredPort =
        Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : undefined;
      const found = await findClipperPort(configuredPort);

      const authToken = await requestAuthToken(found);
      setStatus("Approve the connection request in Joplin.");
      const token = await waitForAuth(found, authToken);

      update({ port: found, token });
      setPort(String(found));
      setStatus("Connected to Joplin.");
      setNotebooks(await listNotebooks(found, token));
    } catch (error) {
      setStatus(messageOf(error));
    } finally {
      setConnecting(false);
    }
  };

  return (
    <fieldset className="fieldset mt-2">
      <legend className="fieldset-legend text-muted">Joplin</legend>

      <div className="flex items-end gap-2 mt-4">
        <label className="floating-label flex-1">
          <span>API port</span>
          <input
            id="joplin-port"
            type="text"
            inputMode="numeric"
            placeholder="Auto (41184–41194)"
            value={port}
            onChange={(event) => setPort(event.currentTarget.value)}
            onBlur={() => {
              const value = Number.parseInt(port, 10);
              update({ port: Number.isFinite(value) ? value : undefined });
            }}
            className="input w-full"
          />
        </label>
        <button
          id="joplin-connect"
          type="button"
          className="btn btn-primary"
          onClick={connect}
          disabled={connecting}
        >
          {connecting ? "Connecting…" : joplin.token ? "Reconnect" : "Connect"}
        </button>
      </div>

      <p role="status" aria-live="polite" className="text-sm text-muted mt-2">
        {status || (joplin.token ? "Connected" : "Not connected")}
      </p>

      <label className="floating-label mt-4">
        <span>Notebook</span>
        <select
          id="joplin-notebook"
          className="select w-full"
          defaultValue={joplin.notebookId || ""}
          onChange={(event) =>
            update({ notebookId: event.currentTarget.value })
          }
          disabled={!joplin.token}
        >
          <option value="">Select notebook</option>
          {notebooks.map(({ id, title }) => (
            <option key={id} value={id}>
              {title}
            </option>
          ))}
        </select>
      </label>

      <label className="floating-label mt-4">
        <span>Note template</span>
        <textarea
          id="joplin-template"
          rows={4}
          className="textarea w-full"
          placeholder={DEFAULT_NOTE_TEMPLATE}
          defaultValue={joplin.template || ""}
          onChange={(event) =>
            update({ template: event.currentTarget.value })
          }
        ></textarea>
      </label>
      <p className="text-sm text-muted mt-2">
        <span>Supported variables: </span>
        <code className="font-mono">
          {"{url} {title} {text} {summary}"}
        </code>
      </p>
      <p className="text-sm text-muted mt-2">
        The note body uses Markdown. Connect from the Joplin desktop app with
        the Web Clipper service enabled.
      </p>
    </fieldset>
  );
};

export default JoplinSettings;
