"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft } from "lucide-react";
import { Header } from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { inventoryService, pharmacyService } from "@/services";
import { getErrorMessage } from "@/services/api-client";
import type { Medicine } from "@/types";

const schema = z.object({
  medicine_name: z.string().min(1, "Medicine name is required"),
  generic_name: z.string().optional(),
  brand_name: z.string().optional(),
  manufacturer: z.string().optional(),
  strength: z.string().optional(),
  batch_number: z.string().min(1, "Batch number is required"),
  manufacturing_date: z.string().optional(),
  expiry_date: z.string().min(1, "Expiry date is required"),
  quantity: z.coerce.number().min(0),
  mrp: z.coerce.number().min(0),
  gst: z.coerce.number().min(0).default(0),
  category: z.string().optional(),
  prescription_required: z.boolean().default(false),
  storage_instructions: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export default function AddMedicinePage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<Medicine[]>([]);
  const [notFound, setNotFound] = useState(false);
  const [selectedMedicineId, setSelectedMedicineId] = useState<string | undefined>();
  const [error, setError] = useState("");

  const { register, handleSubmit, setValue, watch, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { quantity: 0, mrp: 0, gst: 12, prescription_required: false },
  });

  const medicineName = watch("medicine_name");

  const searchMedicines = useCallback(async (q: string) => {
    setQuery(q);
    setValue("medicine_name", q);
    setNotFound(false);
    setSelectedMedicineId(undefined);
    if (q.length < 2) {
      setSuggestions([]);
      return;
    }
    const results = await pharmacyService.searchMedicines(q);
    setSuggestions(results);
    setNotFound(results.length === 0);
  }, [setValue]);

  const selectMedicine = (med: Medicine) => {
    setValue("medicine_name", med.name);
    setValue("generic_name", med.generic_name ?? "");
    setValue("brand_name", med.brand_name ?? "");
    setValue("manufacturer", med.manufacturer ?? "");
    setValue("strength", med.strength ?? "");
    setValue("category", med.category ?? "");
    setValue("prescription_required", med.prescription_required);
    setValue("storage_instructions", med.storage_instructions ?? "");
    setSelectedMedicineId(med.id);
    setSuggestions([]);
    setNotFound(false);
  };

  const createMutation = useMutation({
    mutationFn: inventoryService.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      router.push("/inventory");
    },
  });

  const onSubmit = async (data: FormData) => {
    setError("");
    try {
      await createMutation.mutateAsync({
        ...data,
        medicine_id: selectedMedicineId,
      });
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div>
      <Header
        title="Add Medicine"
        description="Search existing medicines or create a new entry manually"
        actions={
          <Button variant="outline" asChild>
            <Link href="/inventory"><ArrowLeft className="mr-2 h-4 w-4" /> Back</Link>
          </Button>
        }
      />

      <Card>
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2">
            <div className="relative space-y-2 sm:col-span-2">
              <Label>Medicine Name *</Label>
              <Input
                value={medicineName}
                onChange={(e) => searchMedicines(e.target.value)}
                placeholder="Start typing to search..."
              />
              {suggestions.length > 0 && (
                <div className="absolute z-10 mt-1 w-full rounded-md border bg-white shadow-lg">
                  {suggestions.map((med) => (
                    <button
                      key={med.id}
                      type="button"
                      className="block w-full px-4 py-2 text-left text-sm hover:bg-muted"
                      onClick={() => selectMedicine(med)}
                    >
                      <span className="font-medium">{med.name}</span>
                      {med.generic_name && <span className="ml-2 text-muted-foreground">({med.generic_name})</span>}
                    </button>
                  ))}
                </div>
              )}
              {notFound && query.length >= 2 && (
                <p className="text-sm text-amber-600">Medicine not found. You can create it manually below.</p>
              )}
              {errors.medicine_name && <p className="text-sm text-destructive">{errors.medicine_name.message}</p>}
            </div>

            <div className="space-y-2">
              <Label>Generic Name</Label>
              <Input {...register("generic_name")} />
            </div>
            <div className="space-y-2">
              <Label>Brand Name</Label>
              <Input {...register("brand_name")} />
            </div>
            <div className="space-y-2">
              <Label>Manufacturer</Label>
              <Input {...register("manufacturer")} />
            </div>
            <div className="space-y-2">
              <Label>Strength</Label>
              <Input {...register("strength")} />
            </div>
            <div className="space-y-2">
              <Label>Batch Number *</Label>
              <Input {...register("batch_number")} />
              {errors.batch_number && <p className="text-sm text-destructive">{errors.batch_number.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Category</Label>
              <Input {...register("category")} />
            </div>
            <div className="space-y-2">
              <Label>Manufacturing Date</Label>
              <Input type="date" {...register("manufacturing_date")} />
            </div>
            <div className="space-y-2">
              <Label>Expiry Date *</Label>
              <Input type="date" {...register("expiry_date")} />
              {errors.expiry_date && <p className="text-sm text-destructive">{errors.expiry_date.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Quantity</Label>
              <Input type="number" {...register("quantity")} />
            </div>
            <div className="space-y-2">
              <Label>MRP (₹)</Label>
              <Input type="number" step="0.01" {...register("mrp")} />
            </div>
            <div className="space-y-2">
              <Label>GST (%)</Label>
              <Input type="number" step="0.01" {...register("gst")} />
            </div>
            <div className="flex items-center gap-2 sm:col-span-2">
              <Checkbox
                id="prescription"
                checked={watch("prescription_required")}
                onCheckedChange={(v) => setValue("prescription_required", !!v)}
              />
              <Label htmlFor="prescription">Prescription Required</Label>
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label>Storage Instructions</Label>
              <Textarea {...register("storage_instructions")} />
            </div>

            {error && <p className="text-sm text-destructive sm:col-span-2">{error}</p>}

            <div className="sm:col-span-2">
              <Button type="submit" disabled={isSubmitting || createMutation.isPending}>
                {createMutation.isPending ? "Saving..." : "Add to Inventory"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
