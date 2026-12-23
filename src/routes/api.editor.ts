import { createFileRoute } from "@tanstack/react-router";
import { handleEditor } from "@/lib/editor.server";

export const Route = createFileRoute("/api/editor")({
  server: {
    handlers: { POST: ({ request }) => handleEditor(request) },
  },
});
