"use client";

import { ImagePlus, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { uploadCoverImage } from "@/app/spisebordet/upload";
import { parseHttpUrl } from "@/lib/http-url";

const ACCEPT = "image/jpeg,image/png,image/webp,image/gif";

export default function CoverUpload({
  name = "cover_image_url",
  defaultValue = "",
  required = false,
  hint,
}: {
  name?: string;
  defaultValue?: string;
  required?: boolean;
  hint?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const urlRef = useRef(defaultValue);
  const [url, setUrl] = useState(defaultValue);
  const [preview, setPreview] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  function setCover(next: string) {
    urlRef.current = next;
    setUrl(next);
  }

  useEffect(() => {
    const form = inputRef.current?.form;
    if (!form) return;

    function restore() {
      requestAnimationFrame(() => {
        if (inputRef.current) inputRef.current.value = urlRef.current;
        setUrl(urlRef.current);
      });
    }

    function onImport() {
      const next = inputRef.current?.value ?? "";
      urlRef.current = next;
      setUrl(next);
      setPreview(null);
      setMessage(null);
    }

    form.addEventListener("reset", restore);
    form.addEventListener("jsonimport", onImport);
    return () => {
      form.removeEventListener("reset", restore);
      form.removeEventListener("jsonimport", onImport);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  async function send(file: File) {
    if (busy) return;
    if (!ACCEPT.split(",").includes(file.type)) {
      setMessage("Billedet skal være JPEG, PNG, WebP eller GIF");
      return;
    }

    const local = URL.createObjectURL(file);
    setPreview(local);
    setMessage(null);
    setBusy(true);
    try {
      const data = new FormData();
      data.set("file", file);
      const result = await uploadCoverImage(data);
      if (!result.ok) {
        throw new Error(result.error);
      }
      setCover(result.url);
      setPreview(null);
      URL.revokeObjectURL(local);
    } catch (error) {
      setCover("");
      setPreview(null);
      URL.revokeObjectURL(local);
      setMessage(error instanceof Error ? error.message : "Upload fejlede");
    } finally {
      setBusy(false);
    }
  }

  function onFiles(files: FileList | null) {
    const file = files?.[0];
    if (file) void send(file);
  }

  const shown = preview || (parseHttpUrl(url) ? url : null);

  return (
    <div>
      <span className="mb-1.5 block text-sm font-medium">
        Cover-billede{required ? " *" : ""}
      </span>
      <input ref={inputRef} type="hidden" name={name} value={url} readOnly />
      <input
        ref={fileRef}
        type="file"
        accept={ACCEPT}
        className="sr-only"
        onChange={(event) => {
          onFiles(event.target.files);
          event.target.value = "";
        }}
      />
      <div
        className={`relative overflow-hidden rounded-2xl border-2 border-dashed ${
          dragging ? "border-black" : "border-black/20"
        }`}
        onDragEnter={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(event) => {
          event.preventDefault();
          if (!event.currentTarget.contains(event.relatedTarget as Node)) setDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          onFiles(event.dataTransfer.files);
        }}
      >
        {shown ? (
          <img src={shown} alt="" className="max-h-72 w-full object-cover" />
        ) : (
          <button
            type="button"
            className="flex w-full cursor-pointer flex-col items-center gap-2 px-4 py-10 text-sm"
            onClick={() => fileRef.current?.click()}
          >
            <ImagePlus className="size-6" aria-hidden />
            Træk et billede hertil, eller klik for at vælge
          </button>
        )}
        {shown ? (
          <div className="absolute top-3 right-3 flex gap-2">
            <button
              type="button"
              className="inline-flex size-10 items-center justify-center rounded-xl bg-white hover:bg-black/5"
              aria-label="Skift billede"
              disabled={busy}
              onClick={() => fileRef.current?.click()}
            >
              <ImagePlus className="size-4" aria-hidden />
            </button>
            <button
              type="button"
              className="inline-flex size-10 items-center justify-center rounded-xl bg-white hover:bg-black/5"
              aria-label="Fjern billede"
              disabled={busy}
              onClick={() => {
                setCover("");
                setPreview(null);
                setMessage(null);
              }}
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>
        ) : null}
        {busy ? (
          <p className="absolute inset-x-0 bottom-0 bg-white/90 px-4 py-3 text-center text-sm">
            Uploader…
          </p>
        ) : null}
      </div>
      {hint ? <span className="mt-1.5 block text-sm">{hint}</span> : null}
      {message ? <p className="mt-1.5 text-sm">{message}</p> : null}
    </div>
  );
}
