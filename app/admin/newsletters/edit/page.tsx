"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AdminShell } from "../../AdminShell";
import { supabase } from "@/lib/supabase/client";
import type { Newsletter } from "@/lib/supabase/types";

type Bucket = "images" | "downloads";
type Replacement = { path: string; bucket: Bucket };

function plainText(html: string) {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
function sources(html: string) {
  return [
    ...new Set(
      [...html.matchAll(/(?:src|href)=["']([^"']+)["']/gi)]
        .map((match) => match[1])
        .filter((source) =>
          /(?:canva-cdn\.email|gcs:\/\/(?:images|downloads)\/|\.(?:png|jpe?g|gif|webp)(?:[?#]|$))/i.test(
            source,
          ),
        ),
    ),
  ];
}
function storageRef(path: string, bucket: Bucket) {
  return path.trim()
    ? `gcs://${bucket}/${path.trim().replace(/^\/+/, "")}`
    : "";
}
function applyReplacements(
  html: string,
  replacements: Record<string, Replacement>,
) {
  const replaced = Object.entries(replacements).reduce(
    (result, [source, replacement]) =>
      replacement.path
        ? result
            .split(source)
            .join(storageRef(replacement.path, replacement.bucket))
        : result,
    html,
  );
  return replaced.replace(
    /gcs:\/\/(images|downloads)\/([^\s"'<>]+)/gi,
    (_, bucket: Bucket, path: string) => storageRef(path, bucket),
  );
}

function EditContent() {
  const params = useSearchParams();
  const [newsletter, setNewsletter] = useState<Newsletter | null>(null);
  const [subject, setSubject] = useState("");
  const [preview, setPreview] = useState("");
  const [html, setHtml] = useState("");
  const [replacements, setReplacements] = useState<Record<string, Replacement>>(
    {},
  );
  const [message, setMessage] = useState("");

  useEffect(() => {
    const id = params.get("id");
    if (!id) return;
    supabase
      ?.from("newsletters")
      .select("*")
      .eq("id", id)
      .maybeSingle()
      .then(({ data }) => {
        const row = data as Newsletter | null;
        setNewsletter(row);
        setSubject(row?.subject ?? "");
        setPreview(row?.preview_text ?? "");
        setHtml(
          row?.body_html_source ?? row?.body_html ?? row?.body_markdown ?? "",
        );
        setReplacements(row?.image_replacements ?? {});
      });
  }, [params]);

  async function save() {
    if (!newsletter) return;
    setMessage("Saving...");
    const finalHtml = applyReplacements(html, replacements);
    const { error } = await supabase!
      .from("newsletters")
      .update({
        title: subject.trim(),
        subject: subject.trim(),
        content_html: finalHtml,
        preview_text: preview.trim() || null,
        body_html_source: html,
        body_html: finalHtml,
        body_markdown: plainText(finalHtml),
        image_urls: [],
        image_replacements: replacements,
      })
      .eq("id", newsletter.id);
    setMessage(error?.message ?? "Newsletter updated.");
  }

  const imageSources = sources(html);
  const previewHtml = applyReplacements(html, replacements);
  return (
    <AdminShell>
      <div className="mb-8">
        <Link
          href={`/admin/newsletters/preview?id=${newsletter?.id ?? ""}`}
          className="text-sm text-blue-600 hover:underline"
        >
          ← Back to preview
        </Link>
        <h1 className="mt-4 text-4xl font-light">Edit newsletter</h1>
        <p className="mt-2 text-purple-600">
          Edit the HTML and the same bucket paths used when creating the
          newsletter.
        </p>
      </div>
      {!newsletter ? (
        <div className="rounded-2xl bg-white p-8 text-purple-600">
          Loading newsletter...
        </div>
      ) : (
        <div className="space-y-5">
          <div className="rounded-2xl border border-pink-100 bg-white p-6">
            <label className="block text-sm font-medium">
              Subject
              <input
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
                className="mt-2 w-full rounded-xl border border-purple-100 px-4 py-3 outline-none focus:border-purple-400"
              />
            </label>
            <label className="mt-5 block text-sm font-medium">
              Inbox preview text
              <input
                value={preview}
                onChange={(event) => setPreview(event.target.value)}
                className="mt-2 w-full rounded-xl border border-purple-100 px-4 py-3 outline-none focus:border-purple-400"
              />
            </label>
          </div>
          <div className="grid gap-6 xl:grid-cols-2">
            <label className="block rounded-2xl border border-pink-100 bg-white p-6 text-sm font-medium">
              Email HTML
              <textarea
                rows={24}
                value={html}
                onChange={(event) => setHtml(event.target.value)}
                className="mt-3 w-full rounded-xl border border-purple-100 px-4 py-3 font-mono text-xs leading-5 outline-none focus:border-purple-400"
              />
            </label>
            <div className="rounded-2xl border border-pink-100 bg-white p-6">
              <p className="text-sm font-medium">Preview</p>
              <iframe
                title="Newsletter preview"
                srcDoc={
                  previewHtml ||
                  '<p style="padding:24px">Nothing to preview.</p>'
                }
                sandbox=""
                className="mt-3 h-[680px] w-full rounded-xl border border-purple-100"
              />
            </div>
          </div>
          {imageSources.length > 0 && (
            <div className="rounded-2xl border border-pink-100 bg-white p-6">
              <h2 className="text-sm font-medium">Image replacements</h2>
              <p className="mt-1 text-xs text-purple-500">
                Upload files to Google Storage first, then enter paths like{" "}
                <code>gcs://images/photo.png</code> for images or{" "}
                <code>gcs://downloads/file.png</code> for downloads.
              </p>
              <p className="mt-1 text-xs text-purple-400">
                Paths stay logical and bucket names remain hidden from the
                stored HTML.
              </p>
              <div className="mt-4 space-y-4">
                {imageSources.map((source) => {
                  const replacement = replacements[source] ?? {
                    path: "",
                    bucket: "images" as Bucket,
                  };
                  return (
                    <div
                      key={source}
                      className="rounded-xl border border-purple-100 p-3"
                    >
                      <p
                        className="truncate text-xs text-purple-500"
                        title={source}
                      >
                        Source: {source}
                      </p>
                      <div className="mt-2 flex gap-2">
                        <select
                          value={replacement.bucket}
                          onChange={(event) =>
                            setReplacements((current) => ({
                              ...current,
                              [source]: {
                                ...replacement,
                                bucket: event.target.value as Bucket,
                              },
                            }))
                          }
                          className="rounded-xl border border-purple-100 bg-white px-3 py-3 text-sm"
                        >
                          <option value="images">Newsletter image</option>
                          <option value="downloads">Exclusive download</option>
                        </select>
                        <input
                          value={replacement.path}
                          onChange={(event) =>
                            setReplacements((current) => ({
                              ...current,
                              [source]: {
                                ...replacement,
                                path: event.target.value,
                              },
                            }))
                          }
                          placeholder="folder/file.png"
                          className="min-w-0 flex-1 rounded-xl border border-purple-100 px-3 py-3 text-sm outline-none focus:border-purple-400"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={save}
              className="rounded-xl bg-purple-500 px-6 py-3 text-sm font-medium text-white hover:bg-purple-600"
            >
              Save changes
            </button>
            <p className="text-sm text-purple-600" aria-live="polite">
              {message}
            </p>
          </div>
        </div>
      )}
    </AdminShell>
  );
}

export default function EditNewsletterPage() {
  return (
    <Suspense
      fallback={
        <AdminShell>
          <div className="p-8 text-purple-600">Loading newsletter...</div>
        </AdminShell>
      }
    >
      <EditContent />
    </Suspense>
  );
}
