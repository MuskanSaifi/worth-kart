"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { notify } from "@/lib/notify";

export function WarehousePickupForm(props: {
  pickupAddress: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  shiprocketPickupCode?: string | null;
}) {
  const [pickupAddress, setPickupAddress] = useState(props.pickupAddress || "");
  const [city, setCity] = useState(props.city || "");
  const [stateName, setStateName] = useState(props.state || "");
  const [pincode, setPincode] = useState(props.pincode || "");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/seller/warehouse", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pickupAddress, city, state: stateName, pincode }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify.error(data.error || "Could not save warehouse");
        return;
      }
      notify.success("Warehouse saved. Next shipment will pickup from this address.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mt-3 space-y-2">
      <textarea
        value={pickupAddress}
        onChange={(e) => setPickupAddress(e.target.value)}
        rows={3}
        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
        placeholder="Shop / house number, street, landmark"
      />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <input
          value={city}
          onChange={(e) => setCity(e.target.value)}
          className="px-3 py-2 border border-gray-200 rounded-lg text-sm"
          placeholder="City"
        />
        <input
          value={stateName}
          onChange={(e) => setStateName(e.target.value)}
          className="px-3 py-2 border border-gray-200 rounded-lg text-sm"
          placeholder="State"
        />
        <input
          value={pincode}
          onChange={(e) => setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))}
          className="px-3 py-2 border border-gray-200 rounded-lg text-sm"
          placeholder="Pincode"
          inputMode="numeric"
        />
      </div>
      {props.shiprocketPickupCode ? (
        <p className="text-xs text-green-700">Shiprocket warehouse: {props.shiprocketPickupCode}</p>
      ) : (
        <p className="text-xs text-gray-500">
          Courier picks up from this address when you pack the first order.
        </p>
      )}
      <button
        type="button"
        onClick={() => void save()}
        disabled={saving}
        className="text-sm bg-[#5c59e8] text-white px-4 py-2 rounded-lg font-medium disabled:opacity-60 inline-flex items-center gap-2"
      >
        {saving ? <Loader2 size={14} className="animate-spin" /> : null}
        Save warehouse
      </button>
    </div>
  );
}
