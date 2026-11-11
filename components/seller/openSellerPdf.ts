"use client";

/** Fetch a seller PDF with the current login (cookies), then open it. */
export async function openSellerPdf(path: string) {
  const res = await fetch(path, { credentials: "include" });
  if (!res.ok) {
    let message = `Download failed (${res.status})`;
    try {
      const data = (await res.json()) as { error?: string };
      if (data.error) message = data.error;
    } catch {
      /* ignore */
    }
    throw new Error(message);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const opened = window.open(url, "_blank", "noopener");
  if (!opened) {
    const a = document.createElement("a");
    a.href = url;
    a.download = path.split("/").pop() || "worthkart.pdf";
    a.click();
  }
}
