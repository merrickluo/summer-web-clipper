import { buildNote, createNote, findClipperPort } from "../joplin";
import type { JoplinSettings } from "../joplin";
import { Doc } from "../readbility";

interface Clip {
  doc: Doc;
  summary?: string;
}

const exportToJoplin = async ({ doc, summary }: Clip, options: JoplinSettings) => {
  const { token, notebookId } = options;

  if (!token) {
    throw new Error(
      "Joplin is not connected. Open the settings and connect to Joplin.",
    );
  }

  if (!notebookId) {
    throw new Error("Choose a Joplin notebook in the settings.");
  }

  const port = await findClipperPort(options.port);

  return createNote(
    port,
    token,
    buildNote({ doc, summary }, { notebookId, template: options.template }),
  );
};

export default {
  id: "joplin",
  export: exportToJoplin,
};
