"use client";

import { useEffect, useRef } from "react";

export function PayuAutoSubmitForm({
  action,
  params,
}: {
  action: string;
  params: Record<string, string>;
}) {
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    formRef.current?.submit();
  }, []);

  return (
    <form ref={formRef} method="POST" action={action} className="text-center py-16">
      {Object.entries(params).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <p className="text-sm text-muted mb-4">Redirecting to PayU…</p>
      <button type="submit" className="bg-primary text-white px-6 py-3 rounded-lg font-semibold">
        Continue to PayU
      </button>
    </form>
  );
}
